import{d as Mn,e as F,f as Le,g as Tn,h as Re,i as Pn}from"./stacks-chunk-4WVWC3QY.js";import{b as Ln,c as Rn}from"./stacks-chunk-GRTLQAQV.js";import{A as ne,C as un,D as hn,E as pn,F as mn,G as fn,J as bn,f as tn,g as nn,h as X,i as sn,j as rn,k as an,l as Q,m as q,o as N,p as ee,q as C,s as on,t as dn,u as cn,v as U,w as ln,x as te,y as ke,z as _}from"./stacks-chunk-LGA7WEHN.js";import{pa as Xt,qa as Qt,ra as $e}from"./stacks-chunk-NJGXSZP5.js";import{a as en}from"./stacks-chunk-DKMX4Y7P.js";import{a as Yt}from"./stacks-chunk-TNHXDG5O.js";import{C as we,D as Vt,E as ye,F as xe}from"./stacks-chunk-7GJNBNM4.js";import{fb as Wt,gb as Bt,rb as ve,sb as jt}from"./stacks-chunk-FKEUOCQ2.js";import{B as Te,C as Pe,D as yn,E as xn,I as $n,K as kn,M as Sn,r as Se,s as Me,t as gn,u as vn,v as wn}from"./stacks-chunk-NJD44TIR.js";import{d as Zt,i as Jt}from"./stacks-chunk-IUN5SNLI.js";import{A as Ft,B as Kt,a as qt,b as Nt,p as zt,r as Ut,u as _t,v as ge}from"./stacks-chunk-SYYCU4VT.js";import{a as At,b as Ht}from"./stacks-chunk-6QNG7EHJ.js";import{e as Ot}from"./stacks-chunk-HDY6TCEX.js";import{h as dt,j as vt,z as wt}from"./stacks-chunk-5RI23C2Q.js";import{c as yt,e as xt}from"./stacks-chunk-G3F7JPCL.js";import{A as I,D as ut,E as z,F as ht,H as pt,I as me,d as pe,ea as fe,fa as mt,g as ct,i as J,ja as ft,k as Y,ka as bt,na as gt,z as lt}from"./stacks-chunk-G46U322V.js";import{X as G,Y as le,aa as Z}from"./stacks-chunk-WNM26MCM.js";import{b as $t,e as kt,f as be,g as St}from"./stacks-chunk-CPKA4TEP.js";import{e as Tt,f as Pt,h as Lt}from"./stacks-chunk-ANEK557I.js";import{Aa as Et,Ba as It,b as Mt,ra as Rt,sa as Ct,ta as Dt}from"./stacks-chunk-P56GHUDK.js";import{k as Gt}from"./stacks-chunk-KPPJMDYV.js";import{D as ue,J as he,j as nt}from"./stacks-chunk-NT7H7GQF.js";import{a as st}from"./stacks-chunk-XEWDFLBY.js";import{i as j,k as oe,l as rt,m as V,n as de,o as at,p as ce,q as ot}from"./stacks-chunk-BWVA56JR.js";import{b as R,c as x}from"./stacks-chunk-UK2AYF3U.js";import{i as it}from"./stacks-chunk-LIAAFI5G.js";import{Ag as O,Ig as We,Kg as Be,bg as Ke,kh as E,oh as je,qh as Ve,rh as Ge,sh as Ze,th as Je,uh as Ye,vh as Xe}from"./stacks-chunk-3L7W6FJA.js";import{Ea as Qe,Ha as et,dc as tt,ec as ae,l as Fe}from"./stacks-chunk-GFPXFCFC.js";import{b as B,f as l,g as L,i as b,l as _e}from"./stacks-chunk-LCNNL3CX.js";import{a as p}from"./stacks-chunk-DQGJDYAS.js";var Vn=["spring","popIn","fade","none"],Gn=["sectorWedge","auroraWash","radiantBloom","ripplePulse","wakeWave","none"];function K(i,r,e){let t=fe(r).find(n=>n.key===e);return t===void 0?void 0:mt(i,r,t)}function W(i,r,e,t){let n=fe(r).find(o=>o.key===e),s=K(i,r,e),a=typeof s=="number"&&Number.isFinite(s)?s:typeof n?.default=="number"?n.default:t;return Math.min(n?.max??1/0,Math.max(n?.min??-1/0,a))}function ie(i,r){return K(i,"quickAction",r)===!0}function Zn(i){return typeof i=="string"&&/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(i)?i:"#FFFFFF"}function se(i){let r=K(i,"quickAction","entranceStyle"),e=K(i,"quickAction","beamStyle");return{glass:ie(i,"showIconBubble"),neon:ie(i,"showNeonOutline"),labels:ie(i,"showContextLabel"),finger:ie(i,"showFingerShadow"),entrance:Vn.includes(r)?r:"none",dim:W(i,"quickAction","backgroundDim",1),beam:Gn.includes(e)?e:"none",beamColor:Zn(K(i,"quickAction","beamColor")),beamIntensity:W(i,"quickAction","beamIntensity",.5),glow:W(i,"quickAction","glowIntensity",.5)}}function Jn(i){return{glow:W(i,"pageSwitcher","glowIntensity",.5),scale:W(i,"pageSwitcher","selectedScale",1.2)}}var De="ms:play",Yn=1500;function Xn(i){let r=i.uiState.get(De);i.uiState.set(De,{menu:C(i),count:(r?.count??0)+1,at:Date.now()}),i.requestUpdate()}function Qn(i){let r=i.uiState.get(De);return r===void 0||r.menu!==C(i)||Date.now()-r.at>Yn?"":r.count%2===1?"ms-play-a":"ms-play-b"}function En(i,r){let e=lt(i,r),t=pt(i,r),n=new Set(me(i,r));return ut().map(s=>{let a=e.filter(f=>f.position===s),o=a.find(f=>f.isVisible!==!1),d=o===void 0?t.find(f=>f.position===s&&f.isVisible!==!1):void 0,m=o??(d===void 0?a[0]:void 0);return{position:s,own:a,main:m,second:a.find(f=>f!==m),shared:d,free:n.has(s)}})}function ei(i,r){let e=n=>n!==void 0&&n.isVisible!==!1;if(r!==void 0&&e(r)){let n=I(r),s=i.find(a=>a.main!==void 0&&N(I(a.main),n));if(s!==void 0)return{position:s.position,slot:r}}let t=i.flatMap(n=>{let s=e(n.main)?n.main:n.shared;return s===void 0?[]:[{position:n.position,slot:s}]});return t.find(n=>n.position==="topCenter")??t[0]}var u=i=>Math.round(i*100)/100;function Ie(i,r){let e=sn(i,r);return{...e,px:e.x*i.width,py:e.y*i.height}}function Ce(i,r,e,t){return In(i,r,Ie(i.screen,e),t)}function In(i,r,e,t){let{width:n,height:s}=i.screen,a=i.scale,o=[`left:${e.x*100}%`,`top:${e.y*100}%`];if(t!==void 0&&o.push(`--c:${t}`),o.push(`--fx:${u((n/2-e.px)*a)}px`,`--fy:${u((s/2-e.py)*a)}px`),r.finger){let d=e.px-n/2,m=e.py-s/2,f=Math.hypot(d,m);f>1&&o.push(`--sx:${u(d/f*5*a)}px`,`--sy:${u(m/f*5*a)}px`)}return o.join(";")}function Ee(i,r){return Math.round(r*i.scale)}function ti(i,r,e,t,n){let s=Ie(i.screen,e),a=(r.glass?28:25)*(s.y>.5?-1:1),o=(s.py+a)/i.screen.height;return l`<span class="ms-name" aria-hidden="true" style=${`left:${s.x*100}%;top:${u(o*1e4)/100}%;--c:${t}`}>${n}</span>`}function ni(i){let{width:r,height:e}=i,t=r*.08,n=r*.045,s=e*.18,a=(r-t*2-n)/2,o=(e-s-t-n*2)/3,d=[0,1,2,3,4,5].map(m=>{let f=t+m%2*(a+n),k=s+Math.floor(m/2)*(o+n);return L`<rect class=${`ms-tile t${m%4}`} x=${u(f)} y=${u(k)} width=${u(a)} height=${u(o)} rx=${u(r*.06)}></rect>`});return l`<svg class="ms-page" viewBox=${`0 0 ${r} ${e}`} preserveAspectRatio="none" aria-hidden="true">
    <rect class="ms-tile ms-title" x=${u(t)} y=${u(e*.075)} width=${u(r*.4)} height=${u(e*.045)} rx=${u(e*.0225)}></rect>
    ${d}
  </svg>`}function A(i,r,e){return L`<filter id=${i} filterUnits="userSpaceOnUse" x="0" y="0" width=${e.width} height=${e.height}>
    <feGaussianBlur stdDeviation=${r}></feGaussianBlur></filter>`}function Cn(i,r,e,t){return L`<radialGradient id=${i}>
    <stop offset="0" stop-color=${r} stop-opacity=${u(e)}></stop>
    <stop offset="0.5" stop-color=${r} stop-opacity=${u(t)}></stop>
    <stop offset="1" stop-color=${r} stop-opacity="0"></stop></radialGradient>`}function ii(i,r,e){if(i.beam==="none")return b;let t=i.beamColor,n=i.beamIntensity,s=r.width/2,a=r.height/2,o=e.x-s,d=e.y-a,m=Math.hypot(o,d),f=Math.atan2(d,o),k=(c,v)=>`${u(s+Math.cos(f+c)*v)},${u(a+Math.sin(f+c)*v)}`,$=u(e.x),g=u(e.y),w;switch(i.beam){case"sectorWedge":{let c=Math.PI/4;w=L`${A("ms-b8",8,r)}${A("ms-b3",3,r)}
        <polygon points=${`${s},${a} ${k(-c/2,m*1.2)} ${k(c/2,m*1.2)}`} fill=${t} fill-opacity=${u(.2*n)} filter="url(#ms-b8)"></polygon>
        <polygon points=${`${s},${a} ${k(-c*.3,m)} ${k(c*.3,m)}`} fill=${t} fill-opacity=${u(.5*n)} filter="url(#ms-b3)"></polygon>`;break}case"auroraWash":w=L`${A("ms-b7",7,r)}${A("ms-b10",10,r)}${Cn("ms-wash",t,.35*n,.18*n)}
        <circle cx=${u((s+e.x)/2)} cy=${u((a+e.y)/2)} r="140" fill="url(#ms-wash)" filter="url(#ms-b7)"></circle>
        <circle cx=${$} cy=${g} r="40" fill=${t} fill-opacity=${u(.25*n)} filter="url(#ms-b10)"></circle>`;break;case"radiantBloom":w=L`${A("ms-b4",4,r)}${A("ms-b5",5,r)}${Cn("ms-bloom",t,.4*n,.15*n)}
        <circle cx=${$} cy=${g} r="80" fill="url(#ms-bloom)" filter="url(#ms-b4)"></circle>
        <circle cx=${$} cy=${g} r="25" fill=${t} fill-opacity=${u(.3*n)} filter="url(#ms-b5)"></circle>`;break;case"ripplePulse":w=L`${A("ms-b6",6,r)}
        <circle cx=${$} cy=${g} r="30" fill=${t} fill-opacity=${u(.15*n)} filter="url(#ms-b6)"></circle>
        ${[.15,.55].map(c=>L`<circle cx=${$} cy=${g} r=${u((30+c*100)/2)} fill="none" stroke=${t}
          stroke-opacity=${u((1-c)*.45*n)} stroke-width=${u(2-c*1.2)}></circle>`)}`;break;case"wakeWave":w=L`${A("ms-b4",4,r)}
        <linearGradient id="ms-wake" gradientUnits="userSpaceOnUse" x1=${s} y1=${a} x2=${$} y2=${g}>
          <stop offset="0" stop-color=${t} stop-opacity="0"></stop><stop offset="1" stop-color=${t} stop-opacity=${u(.5*n)}></stop></linearGradient>
        <line x1=${s} y1=${a} x2=${$} y2=${g} stroke="url(#ms-wake)" stroke-width="1.5" stroke-linecap="round"></line>
        ${[.35,.6,.85].map(c=>{let v=1-c;return L`<circle cx=${u(s+o*c)} cy=${u(a+d*c)} r=${u((20+v*50)/2)} fill="none" stroke=${t}
            stroke-opacity=${u((1-v)*.5*n)} stroke-width=${u(Math.max(1.5-v*1.2,.3))}></circle>`})}
        <circle cx=${$} cy=${g} r="18" fill=${t} fill-opacity=${u(.25*n)} filter="url(#ms-b4)"></circle>`;break}return L`<g class="ms-beam">${w}</g>`}function si(i,r){let e=[`ms-enter-${r.entrance}`,r.entrance==="none"?"":Qn(i),r.glass?"ms-glass":"",r.neon?"ms-neon":"",r.finger?"ms-finger":""].filter(n=>n!=="").join(" "),t=[`--ms-veil:${u(r.dim*.85)}`,`--ms-blur:${u(2+r.dim*4)}px`,`--ms-g-r:${u(15*r.glow)}px`,`--ms-g-a:${Math.round(60*r.glow)}%`].join(";");return{classes:e,style:t}}function Ae(i,r,e,t,n={}){let{width:s,height:a}=i.screen,o=i.scale,d=Math.min(s,a),m=si(i,e),f=[`width:${Math.round(s*o)}px;height:${Math.round(a*o)}px;--me-s:${o}`,m.style,n.style??""].filter($=>$!=="").join(";"),k=l`<div class=${`me-screen ms-screen ${m.classes} ${n.classes??""}`.trim()} role="group" aria-label=${r} style=${f}>
    <div class="ms-backdrop" aria-hidden="true">${ni(i.screen)}</div>
    <div class="ms-veil" aria-hidden="true"></div>
    <svg class="me-screen-bg" viewBox=${`0 0 ${s} ${a}`} aria-hidden="true">
      ${n.beamTo===void 0?b:ii(e,i.screen,n.beamTo)}
      <circle cx=${s/2} cy=${a/2} r=${d*X} class="me-track"></circle>
      ${e.finger?L`<radialGradient id="ms-finger-g"><stop offset="0" class="ms-finger-in"></stop><stop offset="1" class="ms-finger-out"></stop></radialGradient>
        <circle cx=${s/2} cy=${a/2} r=${u(d*.13)} fill="url(#ms-finger-g)" class="ms-finger-spot"></circle>`:b}
      <circle cx=${s/2} cy=${a/2} r=${d*.05} class="me-center"></circle>
    </svg>
    ${t}
  </div>`;return Ft(i.phone,{width:s,height:a},o,k,r,i.icons)}function ri(i,r,e,t){let n=se(i.document),s=En(i.document,r),a=ei(s,e),o=a===void 0?void 0:I(a.slot),d=e===void 0?void 0:I(e),m=(c,v=X)=>ht(c,v),f=c=>o!==void 0&&N(I(c),o),k=(c,v,P,y,M)=>{let T=q(c),D=I(c),S=d!==void 0&&N(D,d),H=c.isVisible===!1,Ue=`${z(v)}: ${J(Y(c))}${H?", hidden":""}`,Bn=["me-dot",y,S?"on":"",H?"off":"",f(c)&&y===""?"ms-active":""].filter(jn=>jn!=="").join(" ");return l`<button type="button" class=${Bn} style=${Ce(i,n,P,T.color)}
      title=${Ue} aria-label=${Ue} aria-pressed=${S?"true":"false"} @click=${()=>ke(i,r,D)}>
      ${Q(i,T.icon,Ee(i,y===""?15:11),T.color)}${M>1?l`<span class="me-count" aria-hidden="true">${M}</span>`:b}</button>`},$=s.map(c=>{let v=m(c.position);if(v===void 0)return b;let P=b,y;if(c.main!==void 0)P=k(c.main,c.position,v,"",c.own.length),c.main.isVisible!==!1&&(y=c.main);else if(c.shared!==void 0){let S=q(c.shared),H=`${z(c.position)}: ${J(Y(c.shared))}, from All`;P=l`<span class=${`me-dot inh${f(c.shared)?" ms-active":""}`} style=${Ce(i,n,v,S.color)} title=${H}>
        ${Q(i,S.icon,Ee(i,13),S.color)}</span>`,y=c.shared}else if(c.free){let S=z(c.position);P=l`<button type="button" class="me-dot free" style=${Ce(i,n,v)} ?disabled=${i.busy}
        title=${`Add a slot at ${S}`} aria-label=${`Add a slot at ${S}`}
        @click=${()=>ne(i,r,c.position)}>${E("plus")}</button>`}let M=c.second===void 0?void 0:m(c.position,.2),T=c.second===void 0||M===void 0?b:k(c.second,c.position,M,"two",0),D=n.labels&&y!==void 0?ti(i,n,v,q(y).color,ee(i,y)):b;return l`${P}${T}${D}`}),g=a===void 0?void 0:m(a.position),w=Ie(i.screen,g??{x:.5,y:.5-X});return Ae(i,`${t} on the watch`,n,$,{beamTo:{x:w.px,y:w.py}})}function An(i){let r=e=>Math.min(1.18,Math.max(.82,e));return{w:r(i.width/198),h:r(i.height/242)}}function Dn(i,r,e){let{width:t,height:n}=i,s=An(i),a=34*s.w,o=t-34*s.w,d=52*s.h,m=n-30*s.h,f=(d+m)/2,k=t/2,$=18*s.w,g=8*s.h,w=[{x:k,y:d-14*s.h},{x:a+$,y:d+g},{x:a,y:f},{x:a+$,y:m-g},{x:k,y:m+8*s.h},{x:o-$,y:m-g},{x:o,y:f},{x:o-$,y:d+g}];if(e<=1)return w[0];let c=[0];for(let y=1;y<=w.length;y++){let M=w[y-1],T=w[y%w.length];c.push(c[y-1]+Math.hypot(T.x-M.x,T.y-M.y))}let v=c[w.length],P=r*v/e%v;for(let y=0;y<w.length;y++){let M=c[y],T=c[y+1];if(P>=M&&P<=T){let D=T>M?(P-M)/(T-M):0,S=w[y],H=w[(y+1)%w.length];return{x:S.x+(H.x-S.x)*D,y:S.y+(H.y-S.y)*D}}}return w[0]}function ai(i){return[...i].slice(0,4).join("").trim()}function oi(i){let r=se(i.document),e=Jn(i.document),t=i.switcherPages,n=dn(i),s=Math.max(0,n===void 0?0:t.findIndex(g=>N(g.id,n.id))),{width:a,height:o}=i.screen,d=g=>({x:g.x/a,y:g.y/o,px:g.x,py:g.y}),m=t.length===0?l`<p class="me-screen-note">No pages in the switcher yet.</p>`:t.map((g,w)=>{let c=d(Dn(i.screen,w,t.length)),v=w===s,P=w===0&&!v,y=Math.round((v?.7:P?.4:.15)*e.glow*100),M=[In(i,r,c,g.color),`--ms-ga:${y}%`,`--ms-gr:${v?45:30}`,`--ms-k:${v?e.scale:1}`].join(";"),T=["ms-sw",v?"ms-active":"",P?"ms-current":""].filter(S=>S!=="").join(" "),D=g.text===void 0?Q(i,g.icon,Ee(i,r.glass?18:v?16:14),v&&!r.glass?"white":g.color):l`<span class="ms-sw-text">${ai(g.text)}</span>`;return l`<span class=${T} style=${M} title=${g.name} aria-hidden="true">
        <i class="ms-sw-glow"></i><i class="ms-sw-disc"></i>${D}</span>`}),f=t[s],k=f===void 0?b:l`<span class="ms-sw-name" style=${`top:${u(8*An(i.screen).h/o*1e4)/100}%`}>${f.name}</span>`,$=t.length===0?void 0:Dn(i.screen,s,t.length);return Ae(i,"Page switcher on the watch",r,l`${m}${k}`,{beamTo:$,classes:"ms-switcher"})}function di(i){if(C(i)==="switcher")return oi(i);let r=U(i);return r===void 0?Ae(i,"Entity quick menu on the watch",se(i.document),l`<p class="me-screen-note">Add an entity to edit its menu.</p>`):ri(i,r,te(i,r),ln(i,r))}var ci={topLeft:"left",leftCenter:"left",bottomLeft:"left",topRight:"right",rightCenter:"right",bottomRight:"right",topCenter:"top",bottomCenter:"bottom"};function li(i,r,e,t){let n=I(e),s=t!==void 0&&N(n,I(t)),a=e.isVisible===!1,o=ee(i,e),d=`${J(Y(e))}${a?", hidden":""}`;return l`<button type="button" class=${`ms-label${s?" on":""}${a?" off":""}`} data-slot=${n}
    style=${`--k:${q(e).color}`} aria-pressed=${s?"true":"false"}
    @click=${()=>ke(i,r,n)}>
    <span class="ms-k" aria-hidden="true"></span><span class="ms-t"><b>${o}</b><small>${d}</small></span></button>`}function ui(i,r,e,t){let n=z(e.position),s=e.own.map(a=>li(i,r,a,t));return e.shared!==void 0&&s.push(l`<span class="ms-label ms-inh" style=${`--k:${q(e.shared).color}`}>
      <span class="ms-k" aria-hidden="true"></span><span class="ms-t"><b>${ee(i,e.shared)}</b><small>From the All menu</small></span></span>`),s.length===0&&e.free&&s.push(l`<button type="button" class="ms-label ms-add" ?disabled=${i.busy} aria-label=${`Add a slot at ${n}`}
      @click=${()=>ne(i,r,e.position)}>${E("plus")}<span class="ms-t"><b>Add a slot</b></span></button>`),l`<div class=${`ms-place ms-at-${e.position} ms-${ci[e.position]??"top"}`} data-place=${e.position}
    role="group" aria-label=${n}>${s}</div>`}function Hn(i){let r=di(i),e=C(i)==="switcher"?void 0:U(i);if(e===void 0)return l`<div class="me-stage-body">${r}</div>`;let t=te(i,e);return l`<div class="me-stage-body ms-body"><div class="ms-around">
    <div class="ms-watch">${r}</div>
    ${En(i.document,e).map(n=>ui(i,e,n,t))}
  </div></div>`}var hi=l`<svg class="ui-icon ms-play-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"></path></svg>`;function On(i){let r=C(i),e=se(i.document),t=b;if(r!=="switcher"){let s=U(i),a=s===void 0?[]:me(i.document,s),o=s===void 0?"Add an entity first, in the menu's settings.":a.length===0?"Every place around the ring is taken.":"Add a slot at the first free place";t=l`<button class="tb ms-add-slot" aria-label="Add slot" ?disabled=${i.busy||s===void 0||a.length===0}
      title=${o} @click=${()=>{s!==void 0&&ne(i,s)}}>${E("plus")}<span class="word keep">Add</span></button>`}let n=e.entrance==="none"?b:l`<button class="tb ms-play" title="Play the menu's opening as the watch shows it" @click=${()=>Xn(i)}>${hi}<span class="word">Play opening</span></button>`;return t===b&&n===b?l``:l`${t}${n}<span class="tb-sep" aria-hidden="true"></span>`}function qn(i){if(C(i)!=="entity")return b;let r=U(i);return r===void 0||te(i,r)===void 0?b:l`<span class="ms-foot"><button type="button" class="ms-change" title="Pick the type or the entity in the menu's settings"
    @click=${()=>_(i)}>Change the type or entity</button></span>`}var pi={anywhere:{gesture:"hold",get open(){return Fe("Touch and hold a tile, slide to the middle and turn the Digital Crown. Or hold an empty spot. Then slide to a slot and lift your finger.","Touch and hold a tile, slide to the middle and turn the crown. Or hold an empty spot. Then slide to a slot and lift your finger.")},use:"Shortcuts you want everywhere, like Assist, a status page or another page."},entity:{gesture:"tile",open:"Touch and hold a tile, slide to the middle, then to a slot, and lift your finger.",use:"Quick controls for that kind of tile, like brightness for a light. Each type has its own menu."},switcher:{gesture:"hold",open:"Open the Anywhere menu and slide to its Pages slot. Then slide to a page and lift your finger.",use:"Jumping straight to any page. It needs a Pages slot in the Anywhere menu. Pick a page in the Pages card to set how it shows here."}};function Nn(i){let r=pi[C(i)];return Ln({art:r.gesture,label:"How it opens",how:r.open,use:r.use})}var zn=B`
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
`;function He(i){if(i.length===0)return"";let r=i.map(t=>bt(t));return`Another save also changed ${r.length===1?r[0]:`${r.slice(0,-1).join(", ")} and ${r[r.length-1]}`}. ${r.length===1?"Your version replaced it.":"Your versions replaced them."}`}function Un(i){if(i.ok){if(i.alreadySaved===!0)return{kind:"ok",text:"Nothing left to save. The same changes were already saved somewhere else."};let e=i.replaced??[];return e.length>0?{kind:"warn",text:`Saved. ${He(e)}`}:i.merged?{kind:"ok",text:"Saved. Changes made somewhere else were merged in."}:void 0}let r=(i.message??"").trim();switch(i.code){case"conflict":return{kind:"warn",text:"Not saved. The menus kept changing somewhere else while saving. Your edits are kept, so try Save again in a moment."};case"no_record":return{kind:"warn",text:"Not saved. Home Assistant no longer holds menus for this watch. Your edits are kept, so save again."};case"invalid":{let e=i.problems??[];return e.length>0?{kind:"err",text:`Not saved. Something in the menus is not right: ${e.join(" ")}`}:{kind:"err",text:`Not saved. Home Assistant refused the menus${r===""?".":`: ${r}`}`}}case"not_for_iphone":return{kind:"err",text:`Not saved. ${tt()}`};case"busy":return{kind:"warn",text:"Already saving these menus. Wait a moment for that save to finish."};case"unavailable":return{kind:"warn",text:"Not saved. Home Assistant could not store the menus just now. Your edits are kept, so try again in a moment."};default:return{kind:"err",text:`Not saved${r===""?".":`: ${r}`}`}}}Gt({dirty:Re,drop:Pn});typeof window<"u"&&window.addEventListener("beforeunload",i=>{Re()&&(i.preventDefault(),i.returnValue="")});var Kn=typeof navigator<"u"&&/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent),Oe=Kn?"\u2318":"Ctrl+",qe={min:200,max:720,middleMin:320},Ne={left:280,right:320},ze="wrist-assistant-panel.menus.columns.v1",mi="button, a, input, select, textarea, label, [role=toolbar], .me-dot, .me-page",fi=24,_n=820,bi=600;function gi(i){return i==="entity"?"entity":"anywhere"}function vi(i){return ae(i).message}function wi(i){return ae(i).code}function yi(i){return i instanceof HTMLElement?Pt(i.tagName,i instanceof HTMLInputElement?i.type:void 0,i.isContentEditable):!1}function xi(){let i=document.activeElement;for(;i?.shadowRoot?.activeElement;)i=i.shadowRoot.activeElement;return i===null||i===document.body||i===document.documentElement}function $i(i){return j(i)?oe(i).filter(r=>!ce(r)&&ct(V(r))).map(r=>({id:V(r),name:de(r)})):[]}var Fn=["#8FA8C4","#9CB6A6","#C8AE8E","#A5B7CF","#D8A3A0","#A8BED5","#CCD8E6","#D8A3A0"];function re(i){return typeof i=="string"&&i.trim()!==""?i:void 0}var ki="#8E8E93";function Wn(i){if(!j(i))return[];let r=0;return oe(i).filter(e=>!at(e)&&!ce(e)).map(e=>{let t=e.hideFromSwitcher===!0,n=de(e),s=re(e.switcherIcon)??re(rt(e)[0]?.icon)??(ot(e)?"bolt.fill":"square.grid.2x2.fill"),a=t?ki:Fn[r++%Fn.length],o=re(e.switcherColor)??a,d=e.switcherDisplayMode==="icon"?void 0:re(e.switcherText)??n;return{id:V(e),name:n,icon:s,color:o,...d===void 0?{}:{text:d},hidden:t}})}function xs(i){return Wn(i).filter(r=>!r.hidden).map(({hidden:r,...e})=>e)}var h=class extends _e{constructor(){super();this.owners=[];this.narrow=!1;this.iconsTick=0;this.haMenu=!1;this.barActions=b;this.phones=!1;this.libraryItem=void 0;this.previewSettled=!1;this.menuDeleteAsk=!1;this.httpLibrarySeq=0;this.voiceSeq=0;this.loading=!1;this.topMenuOpen=!1;this.lib=new wt(this,()=>this.hass,()=>this.linkDevices.map(e=>e.ownerId));this.zoom=rn();this.stageFit=new en(this,".me-stage-body",()=>this.stageScale);this.columns={...Ne};this.hostWidth=0;this.hostHeight=0;this.ownListAsked=!1;this.topHeight=0;this.symbols=new Mt(()=>this.requestUpdate());this.uiState=new Map;this.scrubSeq=0;this.reloadPending=!1;this.loadSeq=0;this.catalogSeq=0;this.statusPagesSeq=0;this.pagesSeq=0;this.behaviorSeq=0;this.subscribeSeq=0;this.previewKind="watch";this.onReconnect=()=>{let e=this.recordKey;this.isConnected&&e!==void 0&&this.load(e,!0);let t=this.watchId;!this.isConnected||t===void 0||(this.loadCatalog(t),this.loadHttpLibrary(),this.loadStatusPages(t),this.loadPages(t),this.loadBehavior(t),this.loadVoice(t),this.lib.store?.refresh())};this.onScrubStart=e=>{e.stopPropagation(),this.endScrub(),this.draft?.endCoalesce(),this.scrubKey=`scrub:${++this.scrubSeq}`,window.addEventListener("pointerup",this.onScrubPointerUp,!0),window.addEventListener("pointercancel",this.onScrubPointerUp,!0)};this.onScrubEnd=e=>{e.stopPropagation(),this.endScrub()};this.onScrubPointerUp=()=>{this.endScrub()};this.onKeyDown=e=>{if(e.defaultPrevented)return;let t=e.composedPath();if(!t.includes(this)&&!xi()||this.renderRoot.querySelector("dialog[open]"))return;let n=e.metaKey||e.ctrlKey,s=e.key.toLowerCase();if(n&&!e.altKey&&s==="s"){e.preventDefault(),this.save();return}if(e.key==="Escape"&&this.topMenuOpen){e.preventDefault(),this.topMenuOpen=!1,this.updateComplete.then(()=>this.renderRoot.querySelector(".wa-bar .tb-more")?.focus());return}if(!yi(t[0])){if(n&&!e.altKey&&s==="z"){e.preventDefault(),e.shiftKey?this.redo():this.undo();return}if(e.ctrlKey&&!e.metaKey&&!e.altKey&&s==="y"){e.preventDefault(),this.redo();return}if(e.key==="Escape"&&!n&&!e.altKey){let a=this.viewHost();a!==void 0&&_(a)&&e.preventDefault()}}};this.onStageClick=e=>{let t=e.composedPath(),n=t.indexOf(e.currentTarget);if((n<0?t:t.slice(0,n)).some(o=>typeof o.matches=="function"&&o.matches(mi)))return;let a=this.viewHost();a!==void 0&&_(a)};this.onWindowPointerDown=e=>{if(!this.topMenuOpen)return;e.composedPath().some(n=>n instanceof HTMLElement&&n.classList.contains("pe-top-menu"))||(this.topMenuOpen=!1)};this.addEventListener(Et,this.onScrubStart),this.addEventListener(It,this.onScrubEnd),this.addEventListener("focusout",()=>{this.draft?.endCoalesce()})}get watches(){return Qe(this.owners.length>0?this.owners:this.ownList??[],this.phones)}get device(){return this.previewKind}get draft(){let e=this.recordKey,t=this.record;if(e===void 0||t===void 0||t.revision<=0)return;let n=F(e);if(n!==void 0)return n;let s=pe(t.document);return s===void 0?void 0:Le(e,s,t.revision).draft}get recordKey(){return this.libraryItem===void 0?void 0:Se(this.libraryItem)}get libraryUnit(){let e=this.libraryItem,t=this.lib.library;return e===void 0||t===void 0?void 0:Z(t,e.id)?.unit}get pagesDocument(){let e=this.pagesRecord;return e!==void 0&&e.revision>0?e.document:void 0}get pages(){return $i(this.pagesDocument)}get saving(){let e=this.recordKey;return e===void 0?!1:F(e)?.saving??!1}get dirty(){return this.draft?.dirty??!1}get holdReload(){return this.saving||this.scrubKey!==void 0}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.columns=kt(ze,Ne,qe),this.watchSize(),this.listenForReconnect(),this.openedItem!==void 0&&(this.openPreview(this.watchId),this.openItem(!0))}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.observedTop=void 0,this.stopListeningForReconnect(),this.reloadPending=!1,this.endScrub(),this.endSubscription(),this.loadSeq++,this.catalogSeq++,this.statusPagesSeq++,this.httpLibrarySeq++,this.pagesSeq++,this.behaviorSeq++,this.voiceSeq++,this.flushRename()}willUpdate(e){this.hass&&(e.has("hass")&&this.listenForReconnect(),this.owners.length===0&&!this.ownListAsked&&(this.ownListAsked=!0,Ke(this.hass).then(t=>{this.ownList=t.owners},()=>{this.ownList=[]})),this.libraryItem!==void 0&&this.followLibraryItem(this.libraryItem)),this.followSave()}updated(){this.observeTop()}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(e=>{for(let t of e){if(t.target!==this){this.measureTop(t.target);continue}let n=t.contentRect;Math.abs(n.width-this.hostWidth)>=1&&(this.hostWidth=n.width),Math.abs(n.height-this.hostHeight)>=1&&(this.hostHeight=n.height)}}),this.sizeObserver.observe(this),this.observeTop())}observeTop(){let e=this.sizeObserver;if(e===void 0)return;let t=this.renderRoot?.querySelector(".pe-top")??void 0;t!==this.observedTop&&(this.observedTop!==void 0&&e.unobserve(this.observedTop),this.observedTop=t,t!==void 0&&e.observe(t))}measureTop(e){let t=e.offsetHeight;t!==this.topHeight&&(this.topHeight=t,this.style.setProperty("--pe-top-h",`${t}px`))}listenForReconnect(){let e=this.hass?.connection;e!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof e?.addEventListener!="function")&&(e.addEventListener("ready",this.onReconnect),this.readyConnection=e))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}followSave(){let e=this.recordKey;if(e===void 0)return;let t=F(e)?.saveDone;if(t===void 0||t===this.followedSave)return;this.followedSave=t;let n=()=>this.saveEnded(e);t.then(n,n)}saveEnded(e){this.requestUpdate(),this.isConnected&&(e===this.recordKey?(this.reloadPending=!1,this.load(e,!0)):this.flushPending())}followLibraryItem(e){let t=Pe(this.lib.library,e);(!Me(e,this.openedItem)||!this.previewSettled)&&(this.previewKind=yn(this.watches,e,t),this.previewSettled=t!==void 0);let n=Te(this.watches,this.previewKind,[e.from,...t??[]]);(n!==this.watchId||n===void 0&&this.openedItem===void 0)&&this.openPreview(n),Me(e,this.openedItem)||(this.openedItem=e,this.openItem());let s=Se(e),a=this.libraryUnit;a!==void 0&&this.shownUnitFor!==s&&(this.shownUnitFor=s,on({uiState:this.uiState,requestUpdate:()=>this.requestUpdate()},a));let o=wn(this.lib.library,e),d=this.record?.revision;o!==void 0&&d!==void 0&&o>d&&o!==this.followedRevision&&(this.followedRevision=o,this.load(s,!0))}pickPreview(e){this.previewKind=e,this.openPreview(Te(this.watches,e,[this.libraryItem?.from,...Pe(this.lib.library,this.libraryItem)??[]]))}openPreview(e){this.watchId=e,this.catalog=void 0,this.catalogSeq++,this.statusPages=void 0,this.statusPagesSeq++,this.pagesRecord=void 0,this.pagesSeq++,this.behavior=void 0,this.behaviorSeq++,this.voiceDocument=void 0,this.voiceSeq++,e===void 0?this.endSubscription():this.startSubscription(e),this.loadContext(e)}openItem(e=!1){let t=this.recordKey;t!==void 0&&(e||(this.reloadPending=!1,this.note=void 0,this.flushRename(),this.libNote=void 0,this.menuDeleteAsk=!1,this.endScrub(),this.uiState.clear(),this.shownUnitFor=void 0,this.followedRevision=void 0),this.load(t,e))}loadContext(e){this.loadHttpLibrary(),e!==void 0&&(this.loadCatalog(e),this.loadStatusPages(e),this.loadPages(e),this.loadBehavior(e),this.loadVoice(e))}async loadVoice(e){let t=this.hass;if(!t)return;let n=++this.voiceSeq;try{let s=await O(t,e,"voice");if(n!==this.voiceSeq||e!==this.watchId)return;this.voiceDocument=Xt(s)}catch{if(n!==this.voiceSeq||e!==this.watchId)return;this.voiceDocument=void 0}}voiceContext(){let e=this.voiceDocument;return{phrases:e===void 0?void 0:$e(e),defaults:Qt(e,this.catalog)}}async loadCatalog(e){let t=this.hass;if(!t)return;let n=++this.catalogSeq;try{let s=await O(t,e,"catalog");if(n!==this.catalogSeq||e!==this.watchId)return;this.catalog=Wt(s)}catch(s){if(n!==this.catalogSeq||e!==this.watchId)return;ve(s)&&(this.catalog=void 0)}}async loadHttpLibrary(){let e=this.hass;if(!e)return;let t=++this.httpLibrarySeq;try{let n=await Be(e);if(t!==this.httpLibrarySeq)return;this.httpLibrary=Rt(n)}catch(n){if(t!==this.httpLibrarySeq)return;Ct(n)&&(this.httpLibrary=void 0)}}async loadStatusPages(e){let t=this.hass;if(!t)return;let n=++this.statusPagesSeq;try{let s=await O(t,e,"status_pages");if(n!==this.statusPagesSeq||e!==this.watchId)return;this.statusPages=Bt(s)}catch(s){if(n!==this.statusPagesSeq||e!==this.watchId)return;ve(s)&&(this.statusPages=void 0)}}async loadPages(e){let t=this.hass;if(!t)return;let n=++this.pagesSeq;try{let s=await O(t,e,"pages");if(n!==this.pagesSeq||e!==this.watchId)return;this.pagesRecord={revision:s.revision,document:s.document}}catch{}}async loadBehavior(e){let t=this.hass;if(!t)return;let n=++this.behaviorSeq;try{let s=await O(t,e,"behavior");if(n!==this.behaviorSeq||e!==this.watchId)return;this.behavior=s.revision>0&&j(s.document)?s.document:void 0}catch{if(n!==this.behaviorSeq||e!==this.watchId)return;this.behavior=void 0}}async load(e,t=!1){let n=this.hass,s=this.libraryItem;if(!n||s===void 0)return;if(t&&this.holdReload){this.reloadPending=!0;return}let a=++this.loadSeq;t||(this.record=void 0,this.loading=!0,this.loadError=void 0);try{let o=await gn(n,s);if(a!==this.loadSeq)return;if(t&&this.holdReload){this.reloadPending=!0;return}this.show(e,o),this.loadError=void 0}catch(o){if(a!==this.loadSeq)return;t||(this.loadError=dt(o))}this.loading=!1}flushPending(){let e=this.recordKey;!this.reloadPending||this.holdReload||e===void 0||(this.reloadPending=!1,this.load(e,!0))}show(e,t){this.record=t;let n=t.revision>0?pe(t.document):void 0;if(n===void 0)return;let s=Le(e,n,t.revision);s.replaced.length>0?this.note={kind:"warn",text:He(s.replaced)}:s.mergedIntoEdits&&(this.note={kind:"warn",text:"The menus changed somewhere else. Your edits are kept."}),this.requestUpdate()}startSubscription(e){let t=this.hass;if(this.endSubscription(),!t)return;let n=++this.subscribeSeq;We(t,e,s=>{n===this.subscribeSeq&&(s.kind==="catalog"?jt(s,this.catalog)&&this.loadCatalog(e):s.kind==="status_pages"?this.loadStatusPages(e):s.kind==="pages"?this.loadPages(e):s.kind==="behavior"?this.loadBehavior(e):s.kind==="voice"&&this.loadVoice(e))}).then(s=>{n===this.subscribeSeq?this.unsubscribe=s:s().catch(()=>{})},()=>{})}endSubscription(){this.subscribeSeq++;let e=this.unsubscribe;this.unsubscribe=void 0,e?.().catch(()=>{})}edit(e,t){let n=this.draft;if(!n||this.saving)return!1;let s=n.apply(e(n.document),this.scrubKey??t);return this.requestUpdate(),s}endScrub(){window.removeEventListener("pointerup",this.onScrubPointerUp,!0),window.removeEventListener("pointercancel",this.onScrubPointerUp,!0),this.scrubKey!==void 0&&(this.scrubKey=void 0,this.draft?.endCoalesce(),this.flushPending())}memoIcons(){let e=this.icons??Tt,t=this.iconMemo;if(t!==void 0&&t.provider===e&&t.tick===this.iconsTick)return t.icons;let n=Lt(e);return this.iconMemo={provider:e,tick:this.iconsTick,icons:n},n}targets(){return{pages:this.pages,statusPages:this.statusPages??this.catalog?.statusPages??[],httpActions:Dt(this.catalog,this.httpLibrary)?.httpActions??[],phrases:this.voiceDocument===void 0?void 0:$e(this.voiceDocument)}}screen(){let e=this.phoneLayout();if(e!==void 0)return Ut(e);let t=this.watches.find(n=>n.owner_watch_id===this.watchId);return(he(t?.screen_size)??ue).screen}phoneLayout(){if(this.device!=="iphone")return;let e=this.watches.find(t=>t.owner_watch_id===this.watchId);return zt(qt(e?.screen_size,e?.platform))}viewHost(){let e=this.draft,t=this.hass;if(e===void 0||t===void 0)return;let n=this,s=Wn(this.pagesDocument);return{hass:t,icons:this.memoIcons(),symbols:this.symbols,uiState:this.uiState,screen:this.screen(),scale:this.phoneLayout()===void 0?this.stageScale:this.stageScale*ge,...this.phoneLayout()===void 0?{}:{phone:this.phoneLayout()},switcherPages:s.filter(a=>!a.hidden).map(({hidden:a,...o})=>o),switcherRows:s,menuFoot:a=>a==="switcher"?b:this.libraryHead(a),menuBadge:a=>this.menuBadge(a),...this.libraryUnit===void 0?{}:{sections:nn(this.libraryUnit)},get document(){return e.document},get targets(){return n.targets()},get catalogKnown(){return n.catalog!==void 0},get httpLibrary(){return n.httpLibrary===void 0?void 0:n.httpLibrary.revision>0?"held":"empty"},get statusPagesKnown(){return n.statusPages!==void 0},get voice(){return n.voiceContext()},get device(){return n.device},get busy(){return n.saving},edit:(a,o)=>this.draft===e&&this.edit(a,o),endCoalesce:()=>e.endCoalesce(),requestUpdate:()=>this.requestUpdate()}}undo(){this.draft?.undo()&&this.requestUpdate()}redo(){this.draft?.redo()&&this.requestUpdate()}discard(){this.saving||(this.draft?.discard()??!1)&&(this.note={kind:"ok",text:"Edits discarded. Undo brings them back."},this.requestUpdate())}async save(){let e=this.hass,t=this.recordKey;this.endScrub();let n=this.draft;if(!e||t===void 0||!n||this.saving||!n.dirty)return;this.note=void 0;let s=await this.saveMenus(e,t,n);t===this.recordKey&&(this.note=s)}async saveMenus(e,t,n){let s=this.libraryItem;if(s===void 0)return;let a=Mn(n,{prepare:ft,...vn(e,this.lib.store,s)});this.followedSave=n.saveDone,this.requestUpdate();let o=await a.catch(d=>({ok:!1,revision:n.revision,merged:!1,code:wi(d)??"unknown",message:vi(d)}));return this.saveEnded(t),Un(o)}get linkDevices(){return st(this.owners.length>0?this.owners:this.ownList??[],this.phones)}libraryMenuOf(e){let t=this.lib.library,n=this.libraryItem;if(n===void 0||t===void 0)return;let s=Z(t,n.id);return s?.unit===gi(e)?s:void 0}menuBadge(e){if(e==="switcher")return;let t=this.libraryMenuOf(e);return t===void 0||t.name===le[t.unit]?void 0:t.name}typeMenuName(e,t){this.naming={menuId:e,value:t},this.renameTimer!==void 0&&clearTimeout(this.renameTimer),this.renameTimer=setTimeout(()=>this.flushRename(),bi)}flushRename(){this.renameTimer!==void 0&&clearTimeout(this.renameTimer),this.renameTimer=void 0;let e=this.naming;if(e===void 0||e.sent===!0)return;let t=this.lib.store,n=this.lib.library,s=e.value.trim(),a=n===void 0?void 0:n.index.menus.get(e.menuId.toUpperCase());if(t===void 0||s===""||a===void 0||a.name===s){this.naming=void 0;return}let o={menuId:e.menuId,value:s,sent:!0};this.naming=o,t.renameMenu(e.menuId,s).then(()=>{this.naming===o&&(this.naming=void 0)})}cancelRename(){this.renameTimer!==void 0&&clearTimeout(this.renameTimer),this.renameTimer=void 0,this.naming=void 0}menuTickLocked(e){if(F(e)?.dirty??!1)return Yt(this.linkDevices.find(t=>G(t.ownerId,e))?.name??"that device")}libraryHead(e){let t=this.libraryMenuOf(e),n=this.lib.store;if(t===void 0||n===void 0||this.recordKey===void 0)return b;let s=le[t.unit],a=this.naming!==void 0&&G(this.naming.menuId,t.id)?this.naming:void 0,o=n.noteFor("menus",t.id);return l`<div class="me-lib" role="group" aria-label=${s} @click=${d=>d.stopPropagation()}>
      <label class="me-lib-name"><span class="me-lib-h">Name</span>
        <input type="text" class="me-lib-input" aria-label=${`${s} name`} placeholder=${s} maxlength="80"
          .value=${nt(a?.value??t.name)}
          @input=${d=>this.typeMenuName(t.id,d.target.value)}
          @keydown=${d=>{d.key==="Enter"?(d.preventDefault(),this.flushRename()):d.key==="Escape"&&(d.preventDefault(),d.stopPropagation(),this.cancelRename())}}
          @blur=${()=>this.flushRename()} />
      </label>
      ${this.renderLibraryDelete(t)}
      ${o===void 0?b:l`<p class="me-lib-note err" role="alert">${o}</p>`}
      ${this.libNote===void 0?b:l`<p class="me-lib-note ${this.libNote.kind}" role="status">${this.libNote.text}</p>`}
    </div>`}menuTicks(e,t=!1){let n=this.lib.store,s=this.hass?.user?.is_admin;return Zt({library:this.lib.library,kind:"menus",itemId:e.id,...this.libraryItem?.from===void 0?{}:{viewing:this.libraryItem.from},devices:this.linkDevices,colorOf:a=>this.colorOf(a),pending:n.pending,...s===void 0?{}:{admin:s},...t?{hint:!1}:{},locked:a=>this.menuTickLocked(a),under:yt(this.hass,this.owners.length>0?this.owners:this.ownList??[],this.lib.library,"menus")},(a,o)=>{let d=this.linkDevices.find(m=>G(m.ownerId,a))?.name??"The device";if(!o){n.unpickMenu(a,e.unit,e.id,{device:d});return}xt(this.owners.length>0?this.owners:this.ownList??[],this.lib.library,a,"menus")&&n.pickMenu(a,e.unit,e.id,{device:d})})}renderStageDevices(){let e=this.libraryItem,t=this.lib.library,n=e===void 0||t===void 0?void 0:Z(t,e.id);return n===void 0||this.lib.store===void 0||this.draft===void 0?b:kn("menus",n.owners.length,this.menuTicks(n,!0),this.lib.store?.savedStamp("menus",n.id))}renderLibraryDelete(e){return e.owners.length>0?l`<p class="me-lib-hint">A save changes it on every device that uses it. To delete it, pick another menu for each of them first.</p>`:this.menuDeleteAsk?l`<div class="me-lib-copy me-lib-del-ask" role="alertdialog" aria-label=${`Delete ${e.name}?`}>
      <span class="me-lib-hint"><b>Delete ${e.name}?</b> It is on no device yet. ${vt}</span>
      <button type="button" class="pe-btn pe-danger" @click=${()=>this.deleteLibraryMenu(e)}>Really delete</button>
      <button type="button" class="pe-btn" @click=${()=>{this.menuDeleteAsk=!1}}>Cancel</button>
    </div>`:l`<button type="button" class="pe-btn pe-danger me-lib-del" ?disabled=${this.saving}
        title=${`Delete ${e.name}. It is on no device yet.`} @click=${()=>{this.menuDeleteAsk=!0}}>Delete</button>`}deleteLibraryMenu(e){let t=this.lib.store,n=this.recordKey;t===void 0||n===void 0||this.libraryItem===void 0||(this.menuDeleteAsk=!1,t.deleteItemLater("menus",e.id,`Deleted ${e.name}.`,async()=>{Tn(n)}),this.onBack?.())}render(){return l`
      <div class="pe-top">
        ${this.renderTopBar(this.draft)}
        ${this.note?l`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:b}
      </div>
      ${this.renderBody(this.watches)}
    `}get stacked(){return this.narrow||this.hostWidth>0&&this.hostWidth<=_n}renderTopBar(e){let t=e!==void 0,n=t&&this.dirty;return l`<div class="wa-bar ${this.stacked?"stacked":""}" role="toolbar" aria-label="Menu in the library">
      ${this.haMenu?l`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
        @click=${()=>this.onHaMenu?.()}>${E("menu")}</button>`:b}
      <button class="tb-btn tb-back" title=${this.backLabel===void 0?"Back to the Menus tab":`Back to ${this.backLabel}`} @click=${()=>this.onBack?.()}>${E("left")}<span>${this.backLabel??"Menus"}</span></button>
      ${$n()}
      <span class="spacer"></span>
      ${this.renderTopMenu(t?e:void 0)}
      ${t?l`<button class="primary save ${n?"dirty":""}" ?disabled=${!n||this.saving}
          title=${n?`Save (${Oe}S). A save reaches every device that uses this menu.`:`Nothing to save (${Oe}S)`}
          @click=${()=>{this.save()}}>${this.saving?"Saving\u2026":"Save"}</button>`:b}
      ${this.barActions}
    </div>`}renderTopMenu(e){if(e===void 0)return b;let t=this.topMenuOpen,n=s=>()=>{this.topMenuOpen=!1,s()};return l`<span class="side-menu pe-top-menu">
      <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${t?"true":"false"} aria-label="More actions" title="More"
        @click=${()=>{this.topMenuOpen=!t}}>···</button>
      ${t?l`<div class="pop-menu side-pop" role="menu" aria-label="More actions">
        <button class="row" role="menuitem" ?disabled=${!this.dirty||this.saving}
          title="Go back to the copy Home Assistant holds. Undo brings the edits back."
          @click=${n(()=>this.discard())}>Discard edits</button>
      </div>`:b}
    </span>`}colorOf(e){return Ht(At(this.owners.length>0?this.owners:this.ownList??[]),e)}fittedColumns(){return this.hostWidth>0&&this.hostWidth<=_n?this.columns:$t(this.hostWidth-fi,this.columns,qe)}renderGutter(e){return l`<div class="gutter ${e}" role="separator" aria-orientation="vertical"
      aria-label=${e==="left"?"Resize the menus and slots column":"Resize the settings column"}
      title="Drag to resize. Double-click to reset."
      @pointerdown=${t=>{let n=this.fittedColumns();St(t,{side:e,base:e==="left"?n.left:n.right,limits:qe,onWidth:s=>{this.columns={...this.columns,[e]:s}},onEnd:()=>be(ze,this.columns)})}}
      @dblclick=${()=>{this.columns={...this.columns,[e]:Ne[e]},be(ze,this.columns)}}></div>`}get stageScale(){return this.zoom??this.stageFit.fit(we(this.narrow||this.stacked))}setZoom(e){this.zoom=e,an(e)}renderStage(e,t){let n=t.find(k=>k.owner_watch_id===this.watchId),s=he(n?.screen_size),a=s??ue,o=e.phone===void 0?a.label:e.phone.model.label,d=[...pn(e),o],m=this.draft,f=cn(C(e));return l`<div class="card canvas-card lit me-canvas" aria-label="Menu">
      <div class="cv-head">
        <span class="cv-title" title=${f}>${f}</span>
        ${n!==void 0?l`<span class="cv-part cv-where"><span class="cv-slash" aria-hidden="true">/</span>
          <span class="cv-watch">${et(n,t)}</span></span>`:b}
        <span class="cv-part cv-what"><span class="cv-slash" aria-hidden="true">/</span>
          <span class="cv-shape" title=${e.phone!==void 0?_t(e.phone.model):s===void 0?`${a.label}, this watch's size is not known`:d.join(" \xB7 ")}><span class="fam">${d.join(" \xB7 ")}</span></span></span>
        <span class="cv-acts">
          <button class="cv-act icon undo" ?disabled=${!m?.canUndo} title=${`Undo (${Oe}Z)`} aria-label="Undo"
            @click=${()=>this.undo()}>${E("undo")}</button>
          <button class="cv-act icon undo" ?disabled=${!m?.canRedo} title=${Kn?"Redo (\u21E7\u2318Z)":"Redo (Ctrl+Y)"} aria-label="Redo"
            @click=${()=>this.redo()}>${E("redo")}</button>
        </span>
      </div>
      ${this.renderStageDevices()}
      <div class="stage-area me-stage-area" @click=${this.onStageClick}>
        ${this.renderStageTools(e)}
        ${Nn(e)}
        ${Hn(e)}
        <div class="under"><span class="tail">${mn(e)}</span>${qn(e)}</div>
      </div>
    </div>`}renderStageTools(e){let t=e.phone!==void 0,n=this.stageScale,s=this.stageFit.fit(we(this.narrow||this.stacked)),a=o=>Vt(t?o*ge:o);return l`<div class="stage-tools" role="toolbar" aria-label="Stage tools">
      ${On(e)}
      ${xn(this.previewKind,o=>this.pickPreview(o))}<span class="tb-sep" aria-hidden="true"></span>
      <span class="tb-zoom" role="group" aria-label="Zoom">
        <button class="tb icon me-zoom-out" ?disabled=${n<=xe(n)} aria-label="Zoom out" title="Zoom out"
          @click=${()=>this.setZoom(xe(n))}>−</button>
        <button class="tb pct" aria-label=${`Zoom ${a(n)}. Back to fit`}
          title=${`The ${t?Nt(e.phone.model)?"phone":"iPhone":"watch"} at ${a(n)} of its own points. Click to fit it again (${a(s)}).`}
          @click=${()=>this.setZoom(void 0)}>${a(n)}</button>
        <button class="tb icon me-zoom-in" ?disabled=${n>=ye(n)} aria-label="Zoom in" title="Zoom in"
          @click=${()=>this.setZoom(ye(n))}>+</button>
      </span>
    </div>`}renderBody(e){if(this.loading)return l`<div class="pe-empty">Loading…</div>`;if(this.loadError===void 0&&this.libraryUnit===void 0){let d=this.lib.readState==="failed"?this.lib.store?.readError:void 0;return l`<div class="pe-empty">${d??"Loading\u2026"}</div>`}if(this.loadError!==void 0){let d=this.recordKey;return l`<div class="pe-empty">
        <span>Could not read this menu: ${this.loadError}</span>
        ${d===void 0?b:l`<button class="pe-btn" @click=${()=>{this.load(d)}}>Try again</button>`}
      </div>`}if(this.record===void 0)return l`<div class="pe-empty">Loading…</div>`;if(this.draft===void 0)return l`<div class="pe-empty"><b>${gt}</b></div>`;let s=this.viewHost();if(s===void 0)return l`<div class="pe-empty">Loading…</div>`;let a=this.fittedColumns(),o=this.hostHeight>0?`--pe-view-h:${this.hostHeight}px;`:"";return l`<div class="layout pe-layout ${this.stacked?"cols-1":"cols-3"}" style=${`--wa-left:${a.left}px;--wa-right:${a.right}px;${o}`}>
      <div class="column left">
        ${un(s)}
        ${hn(s)}
      </div>
      ${this.renderGutter("left")}
      <div class="column canvas">
        ${this.renderStage(s,e)}
      </div>
      ${this.renderGutter("right")}
      <div class="column inspector card">
        ${fn(s)}
      </div>
    </div>`}static{this.styles=[it,je,Ve,Ge,Ze,Je,Ye,Xe,Ot,Kt,B`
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

    /* The bar's buttons with a glyph and words (the way back) on one line,
       as the panel's own bar draws them. */
    .wa-bar button.tb-btn:has(> svg.ui-icon) { display: inline-flex; align-items: center; gap: 6px; padding: 0 11px 0 9px; }
    .wa-bar button.tb-btn svg.ui-icon { width: 14px; height: 14px; }
    /* Stacked, the way back stays first on the first line, not under it. */
    .wa-bar.stacked > button.tb-btn.tb-back { order: 0; }
    .wa-bar button.tb-btn:disabled, .wa-bar button.primary.save:disabled { opacity: .45; cursor: default; }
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

    /* The complication editor's three columns (editor-chrome.ts), laid out
       as the page editor lays them: one screen tall, the editor never
       scrolls as a whole, and each list, the stage and the inspector scroll
       in their own box, so every card stays on screen. The side widths come
       in as custom properties already fitted to the measured host width
       (fitColumnWidths). */
    .layout.pe-layout { padding: 0; align-items: stretch; }
    .layout.pe-layout.cols-3 { flex: 1 1 0; min-height: 0; overflow: hidden; }
    .pe-layout > .column.left { display: flex; flex-direction: column; gap: 8px; scrollbar-gutter: auto; }
    .pe-layout.cols-3 > .column.left { overflow: hidden; }
    .pe-layout.cols-3 > .column.left > .card { display: flex; flex-direction: column; min-height: 120px; }
    .pe-layout.cols-3 > .column.left > .card:first-child { flex: 0 1 auto; max-height: 50%; }
    .pe-layout.cols-3 > .column.left > .card:last-child { flex: 1 1 0; }
    .pe-layout.cols-3 > .column.left > .card > :not(.layers) { flex: none; }
    .pe-layout.cols-3 > .column.left > .card > .layers { flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
    .pe-layout.cols-3 > .column.inspector { overflow-y: auto; overscroll-behavior: contain; }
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
    /* The shown menu's name: read, not typed. */
    .cv-head .cv-title { flex: 0 1 auto; min-width: 0; font-size: 14px; font-weight: 600; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    /* The preview device's name in the head: a fact. */
    .cv-head .cv-watch { min-width: 0; font-size: 12.5px; font-weight: 500; color: var(--wa-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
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
      display: flex; flex-direction: column; gap: 4px; align-self: center; max-width: 460px; text-align: center;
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

    /* The foot of the menu's row in the Menus card: the menu's name and
       Delete (libraryHead). */
    .me-lib { display: flex; flex-direction: column; gap: 8px; padding: 0; font-weight: 400; }
    .me-lib-name { max-width: 420px; }
    .me-lib-name { display: flex; flex-direction: column; gap: 4px; }
    .me-lib-h { font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
    .me-lib-input {
      min-height: 32px; padding: 0 10px; border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-sm, 8px);
      background: var(--wa-input, var(--wa-field)); color: var(--wa-ink); font: inherit; font-size: 13.5px; font-weight: 600;
    }
    .me-lib-input:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .me-lib-copy { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
    .me-lib-hint { font-size: 11.5px; line-height: 1.4; color: var(--wa-muted); }
    .me-lib-note { margin: 0; font-size: 12px; line-height: 1.35; color: var(--wa-muted); }
    .me-lib-note.err { color: var(--wa-need); }
    .me-lib-note.ok { color: var(--wa-ink); }
  `,bn,zn,tn,Rn,Jt,Sn]}};p([R({attribute:!1})],h.prototype,"hass",2),p([R({attribute:!1})],h.prototype,"owners",2),p([R({type:Boolean,reflect:!0})],h.prototype,"narrow",2),p([R({attribute:!1})],h.prototype,"icons",2),p([R({attribute:!1})],h.prototype,"iconsTick",2),p([R({attribute:!1})],h.prototype,"haMenu",2),p([R({attribute:!1})],h.prototype,"onHaMenu",2),p([R({attribute:!1})],h.prototype,"onBack",2),p([R({attribute:!1})],h.prototype,"backLabel",2),p([R({attribute:!1})],h.prototype,"barActions",2),p([R({attribute:!1})],h.prototype,"phones",2),p([R({attribute:!1})],h.prototype,"libraryItem",2),p([x()],h.prototype,"watchId",2),p([x()],h.prototype,"menuDeleteAsk",2),p([x()],h.prototype,"record",2),p([x()],h.prototype,"catalog",2),p([x()],h.prototype,"statusPages",2),p([x()],h.prototype,"httpLibrary",2),p([x()],h.prototype,"pagesRecord",2),p([x()],h.prototype,"behavior",2),p([x()],h.prototype,"voiceDocument",2),p([x()],h.prototype,"loading",2),p([x()],h.prototype,"loadError",2),p([x()],h.prototype,"note",2),p([x()],h.prototype,"ownList",2),p([x()],h.prototype,"topMenuOpen",2),p([x()],h.prototype,"naming",2),p([x()],h.prototype,"libNote",2),p([x()],h.prototype,"zoom",2),p([x()],h.prototype,"columns",2),p([x()],h.prototype,"hostWidth",2),p([x()],h.prototype,"hostHeight",2),p([x()],h.prototype,"previewKind",2);customElements.get("wa-menu-editor")||customElements.define("wa-menu-editor",h);export{di as a,zn as b,ze as c,bi as d,gi as e,$i as f,Fn as g,ki as h,Wn as i,xs as j,h as k};
