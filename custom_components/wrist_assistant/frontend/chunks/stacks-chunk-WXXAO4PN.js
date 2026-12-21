import{a as Mn,b as Tn,c as Ln,d as Le,e as Pn,f as Rn,g as Cn}from"./stacks-chunk-2MABT4ZG.js";import{d as tn,e as F,f as $e,g as nn,h as ke,i as sn}from"./stacks-chunk-CIHYMD7D.js";import{A as ne,B as vn,C as wn,D as yn,E as xn,F as $n,G as kn,J as Sn,a as Se,b as rn,e as dn,f as cn,g as ln,h as X,i as un,j as pn,k as hn,l as Q,m as q,o as U,p as ee,q as E,s as mn,t as fn,u as bn,v as K,w as gn,x as te,y as Te,z as B}from"./stacks-chunk-QGEZL5RR.js";import{qa as an,ra as on,sa as Me}from"./stacks-chunk-3BUGOG4N.js";import{a as en}from"./stacks-chunk-SMWCHV4F.js";import{a as Un,e as zn,f as _n,g as Fn,h as Kn,i as Bn,j as Wn,k as Vn,m as jn}from"./stacks-chunk-YR2QLNAT.js";import{a as At}from"./stacks-chunk-NARTSI5Z.js";import{C as we,D as Qt,E as ye,F as xe}from"./stacks-chunk-HDTDQ6SI.js";import{b as Tt,e as Lt,f as be,g as Pt}from"./stacks-chunk-CPKA4TEP.js";import{e as Ft,f as Kt,h as Bt}from"./stacks-chunk-PAVYM5RA.js";import{c as Ut,d as zt,o as ge,p as _t}from"./stacks-chunk-ZCE53QOK.js";import{A as Yt,B as Xt,a as Vt,b as jt,p as Gt,r as Jt,u as Zt,v as ve}from"./stacks-chunk-3YWBX2UO.js";import{a as Nt,b as qt}from"./stacks-chunk-HDH5UNMH.js";import{e as Wt}from"./stacks-chunk-EUZSRURY.js";import{Aa as It,Ba as Ot,h as Rt,ra as Ct,sa as Et,ta as Dt}from"./stacks-chunk-QK4WOQWM.js";import{B as Ce,C as Ee,D as Hn,E as An,J as Nn,K as qn,r as Pe,s as Re,t as Dn,u as In,v as On}from"./stacks-chunk-KS2LOGQY.js";import{i as Ht}from"./stacks-chunk-ET6J5UEN.js";import{Ia as Gn,_a as Jn,e as En}from"./stacks-chunk-EA5WETS4.js";import{f as it,g as st}from"./stacks-chunk-V3ODSJLM.js";import{c as St,e as Mt}from"./stacks-chunk-A7YSBDHV.js";import{t as ue,z as pe}from"./stacks-chunk-IEEPNGCW.js";import{a as ut,h as pt,j as $t,z as kt}from"./stacks-chunk-DZUQNVYY.js";import{b as R,c as x}from"./stacks-chunk-UK2AYF3U.js";import{d as je,f as Ge,g as Je,h as Ze,i as Ye,j as Xe,k as Qe}from"./stacks-chunk-JEJ2K3EF.js";import{s as rt}from"./stacks-chunk-S63FUCRY.js";import{Ag as A,Ig as We,Kg as Ve,bg as Be,jh as C}from"./stacks-chunk-LF3QJ5AK.js";import{X as N,Y as z,aa as le,ba as lt}from"./stacks-chunk-5DLJCGJR.js";import{a as at}from"./stacks-chunk-LNDR7G3B.js";import{A as I,D as ft,E as _,F as bt,H as gt,I as me,d as he,ea as fe,fa as vt,g as ht,i as Z,ja as wt,k as Y,ka as yt,na as xt,z as mt}from"./stacks-chunk-BRJQBL5A.js";import{Ea as et,Ha as tt,dc as nt,ec as ae,l as Ke,rc as G,tc as oe,uc as ot,vc as J,wc as de,xc as dt,yc as ce,zc as ct}from"./stacks-chunk-YNUNTQDU.js";import{b as j,f as d,g as P,i as m,l as Fe}from"./stacks-chunk-LCNNL3CX.js";import{a as b}from"./stacks-chunk-DQGJDYAS.js";var pi=["spring","popIn","fade","none"],hi=["sectorWedge","auroraWash","radiantBloom","ripplePulse","wakeWave","none"];function W(i,r,e){let t=fe(r).find(n=>n.key===e);return t===void 0?void 0:vt(i,r,t)}function V(i,r,e,t){let n=fe(r).find(o=>o.key===e),s=W(i,r,e),a=typeof s=="number"&&Number.isFinite(s)?s:typeof n?.default=="number"?n.default:t;return Math.min(n?.max??1/0,Math.max(n?.min??-1/0,a))}function ie(i,r){return W(i,"quickAction",r)===!0}function mi(i){return typeof i=="string"&&/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(i)?i:"#FFFFFF"}function se(i){let r=W(i,"quickAction","entranceStyle"),e=W(i,"quickAction","beamStyle");return{glass:ie(i,"showIconBubble"),neon:ie(i,"showNeonOutline"),labels:ie(i,"showContextLabel"),finger:ie(i,"showFingerShadow"),entrance:pi.includes(r)?r:"none",dim:V(i,"quickAction","backgroundDim",1),beam:hi.includes(e)?e:"none",beamColor:mi(W(i,"quickAction","beamColor")),beamIntensity:V(i,"quickAction","beamIntensity",.5),glow:V(i,"quickAction","glowIntensity",.5)}}function fi(i){return{glow:V(i,"pageSwitcher","glowIntensity",.5),scale:V(i,"pageSwitcher","selectedScale",1.2)}}var Ie="ms:play",bi=1500;function gi(i){let r=i.uiState.get(Ie);i.uiState.set(Ie,{menu:E(i),count:(r?.count??0)+1,at:Date.now()}),i.requestUpdate()}function vi(i){let r=i.uiState.get(Ie);return r===void 0||r.menu!==E(i)||Date.now()-r.at>bi?"":r.count%2===1?"ms-play-a":"ms-play-b"}function Xn(i,r){let e=mt(i,r),t=gt(i,r),n=new Set(me(i,r));return ft().map(s=>{let a=e.filter(h=>h.position===s),o=a.find(h=>h.isVisible!==!1),l=o===void 0?t.find(h=>h.position===s&&h.isVisible!==!1):void 0,p=o??(l===void 0?a[0]:void 0);return{position:s,own:a,main:p,second:a.find(h=>h!==p),shared:l,free:n.has(s)}})}function wi(i,r){let e=n=>n!==void 0&&n.isVisible!==!1;if(r!==void 0&&e(r)){let n=I(r),s=i.find(a=>a.main!==void 0&&U(I(a.main),n));if(s!==void 0)return{position:s.position,slot:r}}let t=i.flatMap(n=>{let s=e(n.main)?n.main:n.shared;return s===void 0?[]:[{position:n.position,slot:s}]});return t.find(n=>n.position==="topCenter")??t[0]}var u=i=>Math.round(i*100)/100;function He(i,r){let e=un(i,r);return{...e,px:e.x*i.width,py:e.y*i.height}}function De(i,r,e,t){return Qn(i,r,He(i.screen,e),t)}function Qn(i,r,e,t){let{width:n,height:s}=i.screen,a=i.scale,o=[`left:${e.x*100}%`,`top:${e.y*100}%`];if(t!==void 0&&o.push(`--c:${t}`),o.push(`--fx:${u((n/2-e.px)*a)}px`,`--fy:${u((s/2-e.py)*a)}px`),r.finger){let l=e.px-n/2,p=e.py-s/2,h=Math.hypot(l,p);h>1&&o.push(`--sx:${u(l/h*5*a)}px`,`--sy:${u(p/h*5*a)}px`)}return o.join(";")}function Oe(i,r){return Math.round(r*i.scale)}function yi(i,r,e,t,n){let s=He(i.screen,e),a=(r.glass?28:25)*(s.y>.5?-1:1),o=(s.py+a)/i.screen.height;return d`<span class="ms-name" aria-hidden="true" style=${`left:${s.x*100}%;top:${u(o*1e4)/100}%;--c:${t}`}>${n}</span>`}function xi(i){let{width:r,height:e}=i,t=r*.08,n=r*.045,s=e*.18,a=(r-t*2-n)/2,o=(e-s-t-n*2)/3,l=[0,1,2,3,4,5].map(p=>{let h=t+p%2*(a+n),$=s+Math.floor(p/2)*(o+n);return P`<rect class=${`ms-tile t${p%4}`} x=${u(h)} y=${u($)} width=${u(a)} height=${u(o)} rx=${u(r*.06)}></rect>`});return d`<svg class="ms-page" viewBox=${`0 0 ${r} ${e}`} preserveAspectRatio="none" aria-hidden="true">
    <rect class="ms-tile ms-title" x=${u(t)} y=${u(e*.075)} width=${u(r*.4)} height=${u(e*.045)} rx=${u(e*.0225)}></rect>
    ${l}
  </svg>`}function O(i,r,e){return P`<filter id=${i} filterUnits="userSpaceOnUse" x="0" y="0" width=${e.width} height=${e.height}>
    <feGaussianBlur stdDeviation=${r}></feGaussianBlur></filter>`}function Zn(i,r,e,t){return P`<radialGradient id=${i}>
    <stop offset="0" stop-color=${r} stop-opacity=${u(e)}></stop>
    <stop offset="0.5" stop-color=${r} stop-opacity=${u(t)}></stop>
    <stop offset="1" stop-color=${r} stop-opacity="0"></stop></radialGradient>`}function $i(i,r,e){if(i.beam==="none")return m;let t=i.beamColor,n=i.beamIntensity,s=r.width/2,a=r.height/2,o=e.x-s,l=e.y-a,p=Math.hypot(o,l),h=Math.atan2(l,o),$=(c,v)=>`${u(s+Math.cos(h+c)*v)},${u(a+Math.sin(h+c)*v)}`,k=u(e.x),g=u(e.y),w;switch(i.beam){case"sectorWedge":{let c=Math.PI/4;w=P`${O("ms-b8",8,r)}${O("ms-b3",3,r)}
        <polygon points=${`${s},${a} ${$(-c/2,p*1.2)} ${$(c/2,p*1.2)}`} fill=${t} fill-opacity=${u(.2*n)} filter="url(#ms-b8)"></polygon>
        <polygon points=${`${s},${a} ${$(-c*.3,p)} ${$(c*.3,p)}`} fill=${t} fill-opacity=${u(.5*n)} filter="url(#ms-b3)"></polygon>`;break}case"auroraWash":w=P`${O("ms-b7",7,r)}${O("ms-b10",10,r)}${Zn("ms-wash",t,.35*n,.18*n)}
        <circle cx=${u((s+e.x)/2)} cy=${u((a+e.y)/2)} r="140" fill="url(#ms-wash)" filter="url(#ms-b7)"></circle>
        <circle cx=${k} cy=${g} r="40" fill=${t} fill-opacity=${u(.25*n)} filter="url(#ms-b10)"></circle>`;break;case"radiantBloom":w=P`${O("ms-b4",4,r)}${O("ms-b5",5,r)}${Zn("ms-bloom",t,.4*n,.15*n)}
        <circle cx=${k} cy=${g} r="80" fill="url(#ms-bloom)" filter="url(#ms-b4)"></circle>
        <circle cx=${k} cy=${g} r="25" fill=${t} fill-opacity=${u(.3*n)} filter="url(#ms-b5)"></circle>`;break;case"ripplePulse":w=P`${O("ms-b6",6,r)}
        <circle cx=${k} cy=${g} r="30" fill=${t} fill-opacity=${u(.15*n)} filter="url(#ms-b6)"></circle>
        ${[.15,.55].map(c=>P`<circle cx=${k} cy=${g} r=${u((30+c*100)/2)} fill="none" stroke=${t}
          stroke-opacity=${u((1-c)*.45*n)} stroke-width=${u(2-c*1.2)}></circle>`)}`;break;case"wakeWave":w=P`${O("ms-b4",4,r)}
        <linearGradient id="ms-wake" gradientUnits="userSpaceOnUse" x1=${s} y1=${a} x2=${k} y2=${g}>
          <stop offset="0" stop-color=${t} stop-opacity="0"></stop><stop offset="1" stop-color=${t} stop-opacity=${u(.5*n)}></stop></linearGradient>
        <line x1=${s} y1=${a} x2=${k} y2=${g} stroke="url(#ms-wake)" stroke-width="1.5" stroke-linecap="round"></line>
        ${[.35,.6,.85].map(c=>{let v=1-c;return P`<circle cx=${u(s+o*c)} cy=${u(a+l*c)} r=${u((20+v*50)/2)} fill="none" stroke=${t}
            stroke-opacity=${u((1-v)*.5*n)} stroke-width=${u(Math.max(1.5-v*1.2,.3))}></circle>`})}
        <circle cx=${k} cy=${g} r="18" fill=${t} fill-opacity=${u(.25*n)} filter="url(#ms-b4)"></circle>`;break}return P`<g class="ms-beam">${w}</g>`}function ki(i,r){let e=[`ms-enter-${r.entrance}`,r.entrance==="none"?"":vi(i),r.glass?"ms-glass":"",r.neon?"ms-neon":"",r.finger?"ms-finger":""].filter(n=>n!=="").join(" "),t=[`--ms-veil:${u(r.dim*.85)}`,`--ms-blur:${u(2+r.dim*4)}px`,`--ms-g-r:${u(15*r.glow)}px`,`--ms-g-a:${Math.round(60*r.glow)}%`].join(";");return{classes:e,style:t}}function Ae(i,r,e,t,n={}){let{width:s,height:a}=i.screen,o=i.scale,l=Math.min(s,a),p=ki(i,e),h=[`width:${Math.round(s*o)}px;height:${Math.round(a*o)}px;--me-s:${o}`,p.style,n.style??""].filter(k=>k!=="").join(";"),$=d`<div class=${`me-screen ms-screen ${p.classes} ${n.classes??""}`.trim()} role="group" aria-label=${r} style=${h}>
    <div class="ms-backdrop" aria-hidden="true">${xi(i.screen)}</div>
    <div class="ms-veil" aria-hidden="true"></div>
    <svg class="me-screen-bg" viewBox=${`0 0 ${s} ${a}`} aria-hidden="true">
      ${n.beamTo===void 0?m:$i(e,i.screen,n.beamTo)}
      <circle cx=${s/2} cy=${a/2} r=${l*X} class="me-track"></circle>
      ${e.finger?P`<radialGradient id="ms-finger-g"><stop offset="0" class="ms-finger-in"></stop><stop offset="1" class="ms-finger-out"></stop></radialGradient>
        <circle cx=${s/2} cy=${a/2} r=${u(l*.13)} fill="url(#ms-finger-g)" class="ms-finger-spot"></circle>`:m}
      <circle cx=${s/2} cy=${a/2} r=${l*.05} class="me-center"></circle>
    </svg>
    ${t}
  </div>`;return Yt(i.phone,{width:s,height:a},o,$,r,i.icons)}function Si(i,r,e,t){let n=se(i.document),s=Xn(i.document,r),a=wi(s,e),o=a===void 0?void 0:I(a.slot),l=e===void 0?void 0:I(e),p=(c,v=X)=>bt(c,v),h=c=>o!==void 0&&U(I(c),o),$=(c,v,L,y,M)=>{let T=q(c),D=I(c),S=l!==void 0&&U(D,l),H=c.isVisible===!1,_e=`${_(v)}: ${Z(Y(c))}${H?", hidden":""}`,li=["me-dot",y,S?"on":"",H?"off":"",h(c)&&y===""?"ms-active":""].filter(ui=>ui!=="").join(" ");return d`<button type="button" class=${li} style=${De(i,n,L,T.color)}
      title=${_e} aria-label=${_e} aria-pressed=${S?"true":"false"} @click=${()=>Te(i,r,D)}>
      ${Q(i,T.icon,Oe(i,y===""?15:11),T.color)}${M>1?d`<span class="me-count" aria-hidden="true">${M}</span>`:m}</button>`},k=s.map(c=>{let v=p(c.position);if(v===void 0)return m;let L=m,y;if(c.main!==void 0)L=$(c.main,c.position,v,"",c.own.length),c.main.isVisible!==!1&&(y=c.main);else if(c.shared!==void 0){let S=q(c.shared),H=`${_(c.position)}: ${Z(Y(c.shared))}, from All`;L=d`<span class=${`me-dot inh${h(c.shared)?" ms-active":""}`} style=${De(i,n,v,S.color)} title=${H}>
        ${Q(i,S.icon,Oe(i,13),S.color)}</span>`,y=c.shared}else if(c.free){let S=_(c.position);L=d`<button type="button" class="me-dot free" style=${De(i,n,v)} ?disabled=${i.busy}
        title=${`Add a slot at ${S}`} aria-label=${`Add a slot at ${S}`}
        @click=${()=>ne(i,r,c.position)}>${C("plus")}</button>`}let M=c.second===void 0?void 0:p(c.position,.2),T=c.second===void 0||M===void 0?m:$(c.second,c.position,M,"two",0),D=n.labels&&y!==void 0?yi(i,n,v,q(y).color,ee(i,y)):m;return d`${L}${T}${D}`}),g=a===void 0?void 0:p(a.position),w=He(i.screen,g??{x:.5,y:.5-X});return Ae(i,`${t} on the watch`,n,k,{beamTo:{x:w.px,y:w.py}})}function ei(i){let r=e=>Math.min(1.18,Math.max(.82,e));return{w:r(i.width/198),h:r(i.height/242)}}function Yn(i,r,e){let{width:t,height:n}=i,s=ei(i),a=34*s.w,o=t-34*s.w,l=52*s.h,p=n-30*s.h,h=(l+p)/2,$=t/2,k=18*s.w,g=8*s.h,w=[{x:$,y:l-14*s.h},{x:a+k,y:l+g},{x:a,y:h},{x:a+k,y:p-g},{x:$,y:p+8*s.h},{x:o-k,y:p-g},{x:o,y:h},{x:o-k,y:l+g}];if(e<=1)return w[0];let c=[0];for(let y=1;y<=w.length;y++){let M=w[y-1],T=w[y%w.length];c.push(c[y-1]+Math.hypot(T.x-M.x,T.y-M.y))}let v=c[w.length],L=r*v/e%v;for(let y=0;y<w.length;y++){let M=c[y],T=c[y+1];if(L>=M&&L<=T){let D=T>M?(L-M)/(T-M):0,S=w[y],H=w[(y+1)%w.length];return{x:S.x+(H.x-S.x)*D,y:S.y+(H.y-S.y)*D}}}return w[0]}function Mi(i){return[...i].slice(0,4).join("").trim()}function Ti(i){let r=se(i.document),e=fi(i.document),t=i.switcherPages,n=fn(i),s=Math.max(0,n===void 0?0:t.findIndex(g=>U(g.id,n.id))),{width:a,height:o}=i.screen,l=g=>({x:g.x/a,y:g.y/o,px:g.x,py:g.y}),p=t.length===0?d`<p class="me-screen-note">No pages in the switcher yet.</p>`:t.map((g,w)=>{let c=l(Yn(i.screen,w,t.length)),v=w===s,L=w===0&&!v,y=Math.round((v?.7:L?.4:.15)*e.glow*100),M=[Qn(i,r,c,g.color),`--ms-ga:${y}%`,`--ms-gr:${v?45:30}`,`--ms-k:${v?e.scale:1}`].join(";"),T=["ms-sw",v?"ms-active":"",L?"ms-current":""].filter(S=>S!=="").join(" "),D=g.text===void 0?Q(i,g.icon,Oe(i,r.glass?18:v?16:14),v&&!r.glass?"white":g.color):d`<span class="ms-sw-text">${Mi(g.text)}</span>`;return d`<span class=${T} style=${M} title=${g.name} aria-hidden="true">
        <i class="ms-sw-glow"></i><i class="ms-sw-disc"></i>${D}</span>`}),h=t[s],$=h===void 0?m:d`<span class="ms-sw-name" style=${`top:${u(8*ei(i.screen).h/o*1e4)/100}%`}>${h.name}</span>`,k=t.length===0?void 0:Yn(i.screen,s,t.length);return Ae(i,"Page switcher on the watch",r,d`${p}${$}`,{beamTo:k,classes:"ms-switcher"})}function Li(i){if(E(i)==="switcher")return Ti(i);let r=K(i);return r===void 0?Ae(i,"Entity quick menu on the watch",se(i.document),d`<p class="me-screen-note">Add an entity to edit its menu.</p>`):Si(i,r,te(i,r),gn(i,r))}var Pi={topLeft:"left",leftCenter:"left",bottomLeft:"left",topRight:"right",rightCenter:"right",bottomRight:"right",topCenter:"top",bottomCenter:"bottom"};function Ri(i,r,e,t){let n=I(e),s=t!==void 0&&U(n,I(t)),a=e.isVisible===!1,o=ee(i,e),l=`${Z(Y(e))}${a?", hidden":""}`;return d`<button type="button" class=${`ms-label${s?" on":""}${a?" off":""}`} data-slot=${n}
    style=${`--k:${q(e).color}`} aria-pressed=${s?"true":"false"}
    @click=${()=>Te(i,r,n)}>
    <span class="ms-k" aria-hidden="true"></span><span class="ms-t"><b>${o}</b><small>${l}</small></span></button>`}function Ci(i,r,e,t){let n=_(e.position),s=e.own.map(a=>Ri(i,r,a,t));return e.shared!==void 0&&s.push(d`<span class="ms-label ms-inh" style=${`--k:${q(e.shared).color}`}>
      <span class="ms-k" aria-hidden="true"></span><span class="ms-t"><b>${ee(i,e.shared)}</b><small>From the All menu</small></span></span>`),s.length===0&&e.free&&s.push(d`<button type="button" class="ms-label ms-add" ?disabled=${i.busy} aria-label=${`Add a slot at ${n}`}
      @click=${()=>ne(i,r,e.position)}>${C("plus")}<span class="ms-t"><b>Add a slot</b></span></button>`),d`<div class=${`ms-place ms-at-${e.position} ms-${Pi[e.position]??"top"}`} data-place=${e.position}
    role="group" aria-label=${n}>${s}</div>`}function ti(i){let r=Li(i),e=E(i)==="switcher"?void 0:K(i);if(e===void 0)return d`<div class="me-stage-body">${r}</div>`;let t=te(i,e);return d`<div class="me-stage-body ms-body"><div class="ms-around">
    <div class="ms-watch">${r}</div>
    ${Xn(i.document,e).map(n=>Ci(i,e,n,t))}
  </div></div>`}var Ei=d`<svg class="ui-icon ms-play-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"></path></svg>`;function ni(i){let r=E(i),e=se(i.document),t=m;if(r!=="switcher"){let s=K(i),a=s===void 0?[]:me(i.document,s),o=s===void 0?"Add an entity first, in the menu's settings.":a.length===0?"Every place around the ring is taken.":"Add a slot at the first free place";t=d`<button class="tb ms-add-slot" aria-label="Add slot" ?disabled=${i.busy||s===void 0||a.length===0}
      title=${o} @click=${()=>{s!==void 0&&ne(i,s)}}>${C("plus")}<span class="word keep">Add</span></button>`}let n=e.entrance==="none"?m:d`<button class="tb ms-play" title="Play the menu's opening as the watch shows it" @click=${()=>gi(i)}>${Ei}<span class="word">Play opening</span></button>`;return t===m&&n===m?d``:d`${t}${n}<span class="tb-sep" aria-hidden="true"></span>`}function ii(i){if(E(i)!=="entity")return m;let r=K(i);return r===void 0||te(i,r)===void 0?m:d`<span class="ms-foot"><button type="button" class="ms-change" title="Pick the type or the entity in the menu's settings"
    @click=${()=>B(i)}>Change the type or entity</button></span>`}var Di={anywhere:{gesture:"hold",get open(){return Ke("Touch and hold a tile, slide to the middle and turn the Digital Crown. Or hold an empty spot. Then slide to a slot and lift your finger.","Touch and hold a tile, slide to the middle and turn the crown. Or hold an empty spot. Then slide to a slot and lift your finger.")},use:"Shortcuts you want everywhere, like Assist, a status page or another page."},entity:{gesture:"tile",open:"Touch and hold a tile, slide to the middle, then to a slot, and lift your finger.",use:"Quick controls for that kind of tile, like brightness for a light. Each type has its own menu."},switcher:{gesture:"hold",open:"Open the Anywhere menu and slide to its Pages slot. Then slide to a page and lift your finger.",use:"Jumping straight to any page. It needs a Pages slot in the Anywhere menu. Pick a page in the Pages card to set how it shows here."}};function si(i,r={}){let e=Di[E(i)];return d`<p class="ms-how" title=${`Good for: ${e.use}`}>
    <span class="ms-how-open">${e.open}</span>
    ${r.use===!0?d`<span class="ms-how-use">Good for: ${e.use}</span>`:m}
  </p>`}var ri=j`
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
`;function Ne(i){if(i.length===0)return"";let r=i.map(t=>yt(t));return`Another save also changed ${r.length===1?r[0]:`${r.slice(0,-1).join(", ")} and ${r[r.length-1]}`}. ${r.length===1?"Your version replaced it.":"Your versions replaced them."}`}function ai(i){if(i.ok){if(i.alreadySaved===!0)return{kind:"ok",text:"Nothing left to save. The same changes were already saved somewhere else."};let e=i.replaced??[];return e.length>0?{kind:"warn",text:`Saved. ${Ne(e)}`}:i.merged?{kind:"ok",text:"Saved. Changes made somewhere else were merged in."}:void 0}let r=(i.message??"").trim();switch(i.code){case"conflict":return{kind:"warn",text:"Not saved. The menus kept changing somewhere else while saving. Your edits are kept, so try Save again in a moment."};case"no_record":return{kind:"warn",text:"Not saved. Home Assistant no longer holds menus for this watch. Your edits are kept, so save again."};case"invalid":{let e=i.problems??[];return e.length>0?{kind:"err",text:`Not saved. Something in the menus is not right: ${e.join(" ")}`}:{kind:"err",text:`Not saved. Home Assistant refused the menus${r===""?".":`: ${r}`}`}}case"not_for_iphone":return{kind:"err",text:`Not saved. ${nt()}`};case"busy":return{kind:"warn",text:"Already saving these menus. Wait a moment for that save to finish."};case"unavailable":return{kind:"warn",text:"Not saved. Home Assistant could not store the menus just now. Your edits are kept, so try again in a moment."};default:return{kind:"err",text:`Not saved${r===""?".":`: ${r}`}`}}}En({dirty:ke,drop:sn});typeof window<"u"&&window.addEventListener("beforeunload",i=>{ke()&&(i.preventDefault(),i.returnValue="")});var qe={min:200,max:720,middleMin:320},Ue={left:250,right:380},ze="wrist-assistant-panel.menus.columns.v1",Ii="button, a, input, select, textarea, label, [role=toolbar], .me-dot, .me-page",Oi=24,oi=820,Hi="A save reaches every device that uses this menu.",Ai="To delete it, pick another menu for each device that uses it first.",Ni=600;function Ks(i){return i==="entity"?"entity":"anywhere"}function qi(i){return ae(i).message}function Ui(i){return ae(i).code}function zi(i){return i instanceof HTMLElement?Kt(i.tagName,i instanceof HTMLInputElement?i.type:void 0,i.isContentEditable):!1}function _i(){let i=document.activeElement;for(;i?.shadowRoot?.activeElement;)i=i.shadowRoot.activeElement;return i===null||i===document.body||i===document.documentElement}function Fi(i){return G(i)?oe(i).filter(r=>!ce(r)&&ht(J(r))).map(r=>({id:J(r),name:de(r)})):[]}var di=["#8FA8C4","#9CB6A6","#C8AE8E","#A5B7CF","#D8A3A0","#A8BED5","#CCD8E6","#D8A3A0"];function re(i){return typeof i=="string"&&i.trim()!==""?i:void 0}var Ki="#8E8E93";function ci(i){if(!G(i))return[];let r=0;return oe(i).filter(e=>!dt(e)&&!ce(e)).map(e=>{let t=e.hideFromSwitcher===!0,n=de(e),s=re(e.switcherIcon)??re(ot(e)[0]?.icon)??(ct(e)?"bolt.fill":"square.grid.2x2.fill"),a=t?Ki:di[r++%di.length],o=re(e.switcherColor)??a,l=e.switcherDisplayMode==="icon"?void 0:re(e.switcherText)??n;return{id:J(e),name:n,icon:s,color:o,...l===void 0?{}:{text:l},hidden:t}})}function Bs(i){return ci(i).filter(r=>!r.hidden).map(({hidden:r,...e})=>e)}var f=class extends Fe{constructor(){super();this.owners=[];this.narrow=!1;this.iconsTick=0;this.haMenu=!1;this.barActions=m;this.phones=!1;this.libraryItem=void 0;this.previewSettled=!1;this.menuDeleteAsk=!1;this.httpLibrarySeq=0;this.voiceSeq=0;this.loading=!1;this.topMenuOpen=!1;this.hints=Bn();this.lib=new kt(this,()=>this.hass,()=>this.linkDevices.map(e=>e.ownerId));this.zoom=pn();this.stageFit=new en(this,".me-stage-body",()=>this.stageScale);this.columns={...Ue};this.hostWidth=0;this.hostHeight=0;this.ownListAsked=!1;this.topHeight=0;this.symbols=new Rt(()=>this.requestUpdate());this.uiState=new Map;this.scrubSeq=0;this.reloadPending=!1;this.loadSeq=0;this.catalogSeq=0;this.statusPagesSeq=0;this.pagesSeq=0;this.behaviorSeq=0;this.subscribeSeq=0;this.previewKind="watch";this.onReconnect=()=>{let e=this.recordKey;this.isConnected&&e!==void 0&&this.load(e,!0);let t=this.watchId;!this.isConnected||t===void 0||(this.loadCatalog(t),this.loadHttpLibrary(),this.loadStatusPages(t),this.loadPages(t),this.loadBehavior(t),this.loadVoice(t),this.lib.store?.refresh())};this.onScrubStart=e=>{e.stopPropagation(),this.endScrub(),this.draft?.endCoalesce(),this.scrubKey=`scrub:${++this.scrubSeq}`,window.addEventListener("pointerup",this.onScrubPointerUp,!0),window.addEventListener("pointercancel",this.onScrubPointerUp,!0)};this.onScrubEnd=e=>{e.stopPropagation(),this.endScrub()};this.onScrubPointerUp=()=>{this.endScrub()};this.onKeyDown=e=>{if(e.defaultPrevented)return;let t=e.composedPath();if(!t.includes(this)&&!_i()||this.renderRoot.querySelector("dialog[open]"))return;let n=e.metaKey||e.ctrlKey,s=e.key.toLowerCase();if(n&&!e.altKey&&s==="s"){e.preventDefault(),this.save();return}if(e.key==="Escape"&&this.topMenuOpen){e.preventDefault(),this.topMenuOpen=!1,this.updateComplete.then(()=>this.renderRoot.querySelector(".wa-bar .tb-more")?.focus());return}if(e.key==="Escape"&&this.barMenu!==void 0){e.preventDefault(),this.barMenu=void 0;return}if(!zi(t[0])){if(n&&!e.altKey&&s==="z"){e.preventDefault(),e.shiftKey?this.redo():this.undo();return}if(e.ctrlKey&&!e.metaKey&&!e.altKey&&s==="y"){e.preventDefault(),this.redo();return}if(e.key==="Escape"&&!n&&!e.altKey){let a=this.viewHost();a!==void 0&&B(a)&&e.preventDefault()}}};this.onStageClick=e=>{let t=e.composedPath(),n=t.indexOf(e.currentTarget);if((n<0?t:t.slice(0,n)).some(o=>typeof o.matches=="function"&&o.matches(Ii)))return;let a=this.viewHost();a!==void 0&&B(a)};this.onWindowPointerDown=e=>{if(!this.topMenuOpen&&this.barMenu===void 0)return;let t=e.composedPath(),n=s=>t.some(a=>a instanceof HTMLElement&&a.classList.contains(s));this.topMenuOpen&&!n("pe-top-menu")&&(this.topMenuOpen=!1),this.barMenu!==void 0&&!n("me-bar-pop-w")&&(this.barMenu=void 0)};this.addEventListener(It,this.onScrubStart),this.addEventListener(Ot,this.onScrubEnd),this.addEventListener("focusout",()=>{this.draft?.endCoalesce()})}get watches(){return et(this.owners.length>0?this.owners:this.ownList??[],this.phones)}get device(){return this.previewKind}get draft(){let e=this.recordKey,t=this.record;if(e===void 0||t===void 0||t.revision<=0)return;let n=F(e);if(n!==void 0)return n;let s=he(t.document);return s===void 0?void 0:$e(e,s,t.revision).draft}get recordKey(){return this.libraryItem===void 0?void 0:Pe(this.libraryItem)}get libraryUnit(){let e=this.libraryItem,t=this.lib.library;return e===void 0||t===void 0?void 0:le(t,e.id)?.unit}get pagesDocument(){let e=this.pagesRecord;return e!==void 0&&e.revision>0?e.document:void 0}get pages(){return Fi(this.pagesDocument)}get saving(){let e=this.recordKey;return e===void 0?!1:F(e)?.saving??!1}get dirty(){return this.draft?.dirty??!1}get holdReload(){return this.saving||this.scrubKey!==void 0}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.columns=Lt(ze,Ue,qe),this.watchSize(),this.listenForReconnect(),this.openedItem!==void 0&&(this.openPreview(this.watchId),this.openItem(!0))}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.observedTop=void 0,this.stopListeningForReconnect(),this.reloadPending=!1,this.endScrub(),this.endSubscription(),this.loadSeq++,this.catalogSeq++,this.statusPagesSeq++,this.httpLibrarySeq++,this.pagesSeq++,this.behaviorSeq++,this.voiceSeq++,this.flushRename()}willUpdate(e){this.hass&&(e.has("hass")&&this.listenForReconnect(),this.owners.length===0&&!this.ownListAsked&&(this.ownListAsked=!0,Be(this.hass).then(t=>{this.ownList=t.owners},()=>{this.ownList=[]})),this.libraryItem!==void 0&&this.followLibraryItem(this.libraryItem)),this.followSave()}updated(){this.observeTop(),it(this.renderRoot.querySelector(".pe-layout > .column.inspector"),this.uiState,()=>this.requestUpdate())}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(e=>{for(let t of e){if(t.target!==this){this.measureTop(t.target);continue}let n=t.contentRect;Math.abs(n.width-this.hostWidth)>=1&&(this.hostWidth=n.width),Math.abs(n.height-this.hostHeight)>=1&&(this.hostHeight=n.height)}}),this.sizeObserver.observe(this),this.observeTop())}observeTop(){let e=this.sizeObserver;if(e===void 0)return;let t=this.renderRoot?.querySelector(".pe-top")??void 0;t!==this.observedTop&&(this.observedTop!==void 0&&e.unobserve(this.observedTop),this.observedTop=t,t!==void 0&&e.observe(t))}measureTop(e){let t=e.offsetHeight;t!==this.topHeight&&(this.topHeight=t,this.style.setProperty("--pe-top-h",`${t}px`))}listenForReconnect(){let e=this.hass?.connection;e!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof e?.addEventListener!="function")&&(e.addEventListener("ready",this.onReconnect),this.readyConnection=e))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}followSave(){let e=this.recordKey;if(e===void 0)return;let t=F(e)?.saveDone;if(t===void 0||t===this.followedSave)return;this.followedSave=t;let n=()=>this.saveEnded(e);t.then(n,n)}saveEnded(e){this.requestUpdate(),this.isConnected&&(e===this.recordKey?(this.reloadPending=!1,this.load(e,!0)):this.flushPending())}followLibraryItem(e){let t=Ee(this.lib.library,e);(!Re(e,this.openedItem)||!this.previewSettled)&&(this.previewKind=Hn(this.watches,e,t),this.previewSettled=t!==void 0);let n=Ce(this.watches,this.previewKind,[e.from,...t??[]]);(n!==this.watchId||n===void 0&&this.openedItem===void 0)&&this.openPreview(n),Re(e,this.openedItem)||(this.openedItem=e,this.openItem());let s=Pe(e),a=this.libraryUnit;a!==void 0&&this.shownUnitFor!==s&&(this.shownUnitFor=s,mn({uiState:this.uiState,requestUpdate:()=>this.requestUpdate()},a));let o=On(this.lib.library,e),l=this.record?.revision;o!==void 0&&l!==void 0&&o>l&&o!==this.followedRevision&&(this.followedRevision=o,this.load(s,!0))}pickPreview(e){this.previewKind=e,this.openPreview(Ce(this.watches,e,[this.libraryItem?.from,...Ee(this.lib.library,this.libraryItem)??[]]))}openPreview(e){this.watchId=e,this.catalog=void 0,this.catalogSeq++,this.statusPages=void 0,this.statusPagesSeq++,this.pagesRecord=void 0,this.pagesSeq++,this.behavior=void 0,this.behaviorSeq++,this.voiceDocument=void 0,this.voiceSeq++,e===void 0?this.endSubscription():this.startSubscription(e),this.loadContext(e)}openItem(e=!1){let t=this.recordKey;t!==void 0&&(e||(this.reloadPending=!1,this.note=void 0,this.flushRename(),this.libNote=void 0,this.menuDeleteAsk=!1,this.endScrub(),this.uiState.clear(),this.shownUnitFor=void 0,this.followedRevision=void 0),this.load(t,e))}loadContext(e){this.loadHttpLibrary(),e!==void 0&&(this.loadCatalog(e),this.loadStatusPages(e),this.loadPages(e),this.loadBehavior(e),this.loadVoice(e))}async loadVoice(e){let t=this.hass;if(!t)return;let n=++this.voiceSeq;try{let s=await A(t,e,"voice");if(n!==this.voiceSeq||e!==this.watchId)return;this.voiceDocument=an(s)}catch{if(n!==this.voiceSeq||e!==this.watchId)return;this.voiceDocument=void 0}}voiceContext(){let e=this.voiceDocument;return{phrases:e===void 0?void 0:Me(e),defaults:on(e,this.catalog)}}async loadCatalog(e){let t=this.hass;if(!t)return;let n=++this.catalogSeq;try{let s=await A(t,e,"catalog");if(n!==this.catalogSeq||e!==this.watchId)return;this.catalog=Ut(s)}catch(s){if(n!==this.catalogSeq||e!==this.watchId)return;ge(s)&&(this.catalog=void 0)}}async loadHttpLibrary(){let e=this.hass;if(!e)return;let t=++this.httpLibrarySeq;try{let n=await Ve(e);if(t!==this.httpLibrarySeq)return;this.httpLibrary=Ct(n)}catch(n){if(t!==this.httpLibrarySeq)return;Et(n)&&(this.httpLibrary=void 0)}}async loadStatusPages(e){let t=this.hass;if(!t)return;let n=++this.statusPagesSeq;try{let s=await A(t,e,"status_pages");if(n!==this.statusPagesSeq||e!==this.watchId)return;this.statusPages=zt(s)}catch(s){if(n!==this.statusPagesSeq||e!==this.watchId)return;ge(s)&&(this.statusPages=void 0)}}async loadPages(e){let t=this.hass;if(!t)return;let n=++this.pagesSeq;try{let s=await A(t,e,"pages");if(n!==this.pagesSeq||e!==this.watchId)return;this.pagesRecord={revision:s.revision,document:s.document}}catch{}}async loadBehavior(e){let t=this.hass;if(!t)return;let n=++this.behaviorSeq;try{let s=await A(t,e,"behavior");if(n!==this.behaviorSeq||e!==this.watchId)return;this.behavior=s.revision>0&&G(s.document)?s.document:void 0}catch{if(n!==this.behaviorSeq||e!==this.watchId)return;this.behavior=void 0}}async load(e,t=!1){let n=this.hass,s=this.libraryItem;if(!n||s===void 0)return;if(t&&this.holdReload){this.reloadPending=!0;return}let a=++this.loadSeq;t||(this.record=void 0,this.loading=!0,this.loadError=void 0);try{let o=await Dn(n,s);if(a!==this.loadSeq)return;if(t&&this.holdReload){this.reloadPending=!0;return}this.show(e,o),this.loadError=void 0}catch(o){if(a!==this.loadSeq)return;t||(this.loadError=pt(o))}this.loading=!1}flushPending(){let e=this.recordKey;!this.reloadPending||this.holdReload||e===void 0||(this.reloadPending=!1,this.load(e,!0))}show(e,t){this.record=t;let n=t.revision>0?he(t.document):void 0;if(n===void 0)return;let s=$e(e,n,t.revision);s.replaced.length>0?this.note={kind:"warn",text:Ne(s.replaced)}:s.mergedIntoEdits&&(this.note={kind:"warn",text:"The menus changed somewhere else. Your edits are kept."}),this.requestUpdate()}startSubscription(e){let t=this.hass;if(this.endSubscription(),!t)return;let n=++this.subscribeSeq;We(t,e,s=>{n===this.subscribeSeq&&(s.kind==="catalog"?_t(s,this.catalog)&&this.loadCatalog(e):s.kind==="status_pages"?this.loadStatusPages(e):s.kind==="pages"?this.loadPages(e):s.kind==="behavior"?this.loadBehavior(e):s.kind==="voice"&&this.loadVoice(e))}).then(s=>{n===this.subscribeSeq?this.unsubscribe=s:s().catch(()=>{})},()=>{})}endSubscription(){this.subscribeSeq++;let e=this.unsubscribe;this.unsubscribe=void 0,e?.().catch(()=>{})}edit(e,t){let n=this.draft;if(!n||this.saving)return!1;let s=n.apply(e(n.document),this.scrubKey??t);return this.requestUpdate(),s}endScrub(){window.removeEventListener("pointerup",this.onScrubPointerUp,!0),window.removeEventListener("pointercancel",this.onScrubPointerUp,!0),this.scrubKey!==void 0&&(this.scrubKey=void 0,this.draft?.endCoalesce(),this.flushPending())}memoIcons(){let e=this.icons??Ft,t=this.iconMemo;if(t!==void 0&&t.provider===e&&t.tick===this.iconsTick)return t.icons;let n=Bt(e);return this.iconMemo={provider:e,tick:this.iconsTick,icons:n},n}targets(){return{pages:this.pages,statusPages:this.statusPages??this.catalog?.statusPages??[],httpActions:Dt(this.catalog,this.httpLibrary)?.httpActions??[],phrases:this.voiceDocument===void 0?void 0:Me(this.voiceDocument)}}screen(){let e=this.phoneLayout();if(e!==void 0)return Jt(e);let t=this.watches.find(n=>n.owner_watch_id===this.watchId);return(pe(t?.screen_size)??ue).screen}phoneLayout(){if(this.device!=="iphone")return;let e=this.watches.find(t=>t.owner_watch_id===this.watchId);return Gt(Vt(e?.screen_size,e?.platform))}viewHost(){let e=this.draft,t=this.hass;if(e===void 0||t===void 0)return;let n=this,s=ci(this.pagesDocument);return{hass:t,icons:this.memoIcons(),symbols:this.symbols,uiState:this.uiState,screen:this.screen(),scale:this.phoneLayout()===void 0?this.stageScale:this.stageScale*ve,...this.phoneLayout()===void 0?{}:{phone:this.phoneLayout()},switcherPages:s.filter(a=>!a.hidden).map(({hidden:a,...o})=>o),switcherRows:s,...this.libraryUnit===void 0?{}:{sections:cn(this.libraryUnit)},get document(){return e.document},get targets(){return n.targets()},get catalogKnown(){return n.catalog!==void 0},get httpLibrary(){return n.httpLibrary===void 0?void 0:n.httpLibrary.revision>0?"held":"empty"},get statusPagesKnown(){return n.statusPages!==void 0},get voice(){return n.voiceContext()},get device(){return n.device},get busy(){return n.saving},edit:(a,o)=>this.draft===e&&this.edit(a,o),endCoalesce:()=>e.endCoalesce(),requestUpdate:()=>this.requestUpdate()}}undo(){this.draft?.undo()&&this.requestUpdate()}redo(){this.draft?.redo()&&this.requestUpdate()}discard(){this.saving||(this.draft?.discard()??!1)&&(this.note={kind:"ok",text:"Edits discarded. Undo brings them back."},this.requestUpdate())}async save(){let e=this.hass,t=this.recordKey;this.endScrub();let n=this.draft;if(!e||t===void 0||!n||this.saving||!n.dirty)return;this.note=void 0;let s=await this.saveMenus(e,t,n);t===this.recordKey&&(this.note=s)}async saveMenus(e,t,n){let s=this.libraryItem;if(s===void 0)return;let a=tn(n,{prepare:wt,...In(e,this.lib.store,s)});this.followedSave=n.saveDone,this.requestUpdate();let o=await a.catch(l=>({ok:!1,revision:n.revision,merged:!1,code:Ui(l)??"unknown",message:qi(l)}));return this.saveEnded(t),ai(o)}get linkDevices(){return at(this.owners.length>0?this.owners:this.ownList??[],this.phones)}get openMenu(){let e=this.libraryItem,t=this.lib.library;return e===void 0||t===void 0?void 0:le(t,e.id)}get allOwners(){return this.owners.length>0?this.owners:this.ownList??[]}typeMenuName(e,t){this.naming={menuId:e,value:t.slice(0,80)},this.renameTimer!==void 0&&clearTimeout(this.renameTimer),this.renameTimer=setTimeout(()=>this.flushRename(),Ni)}flushRename(){this.renameTimer!==void 0&&clearTimeout(this.renameTimer),this.renameTimer=void 0;let e=this.naming;if(e===void 0||e.sent===!0)return;let t=this.lib.store,n=this.lib.library,s=e.value.trim(),a=n===void 0?void 0:n.index.menus.get(e.menuId.toUpperCase());if(t===void 0||s===""||a===void 0||a.name===s){this.naming=void 0;return}let o={menuId:e.menuId,value:s,sent:!0};this.naming=o,t.renameMenu(e.menuId,s).then(()=>{this.naming===o&&(this.naming=void 0)})}cancelRename(){this.renameTimer!==void 0&&clearTimeout(this.renameTimer),this.renameTimer=void 0,this.naming=void 0}menuTickLocked(e){if(F(e)?.dirty??!1)return At(this.linkDevices.find(t=>N(t.ownerId,e))?.name??"that device")}pickDevice(e,t,n){let s=this.lib.store;if(s===void 0)return;let a=this.linkDevices.find(o=>N(o.ownerId,t))?.name??"The device";if(!n){s.unpickMenu(t,e.unit,e.id,{device:a});return}Mt(this.allOwners,this.lib.library,t,"menus")&&s.pickMenu(t,e.unit,e.id,{device:a})}renderDeleteAsk(e){return!this.menuDeleteAsk||e===void 0||e.owners.length>0?m:d`<div class="pe-note warn me-lib-del-ask" role="alertdialog" aria-label=${`Delete ${e.name}?`}>
      <span><b>Delete ${e.name}?</b> It is on no device yet. ${$t}</span>
      <button type="button" class="pe-btn pe-danger" ?disabled=${this.saving} @click=${()=>this.deleteLibraryMenu(e)}>Really delete</button>
      <button type="button" class="pe-btn" @click=${()=>{this.menuDeleteAsk=!1}}>Cancel</button>
    </div>`}deleteLibraryMenu(e){let t=this.lib.store,n=this.recordKey;t===void 0||n===void 0||this.libraryItem===void 0||(this.menuDeleteAsk=!1,t.deleteItemLater("menus",e.id,`Deleted ${e.name}.`,async()=>{nn(n)}),this.onBack?.())}render(){return d`
      <div class="pe-top">
        ${this.renderTopBar(this.draft)}
        ${this.renderDeleteAsk(this.openMenu)}
        ${this.note?d`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:m}
        ${this.libNote===void 0?m:d`<div class="pe-note ${this.libNote.kind}" role="status"><span>${this.libNote.text}</span></div>`}
      </div>
      ${this.renderBody()}
    `}get stacked(){return this.narrow||this.hostWidth>0&&this.hostWidth<=oi}toggleHints(){this.hints=!this.hints,Wn(this.hints)}renderTopBar(e){let t=this.openMenu,n=t?.unit??this.libraryUnit,s=this.stacked,a=e===void 0?void 0:this.viewHost(),o=a===void 0||n===void 0?void 0:vn(a,n);return d`<div class="wa-bar pe-bar me-bar ${s?"pe-compact":""}" role="toolbar" aria-label="Menu in the library">
      ${this.haMenu?d`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
        @click=${()=>this.onHaMenu?.()}>${C("menu")}</button>`:m}
      <button type="button" class="tb-btn tb-back pe-bar-back" title=${this.backLabel===void 0?"Back to the Menus tab":`Back to ${this.backLabel}`}
        @click=${()=>this.onBack?.()}>${C("left")}<span>${this.backLabel??"Menus"}</span></button>
      <span class="pe-bar-div" aria-hidden="true"></span>
      ${this.renderMenuSwitcher(t)}
      ${this.renderBarName(t,n)}
      ${n===void 0?m:d`<span class="me-kind" style=${`--h:${Se[n]}`}>${z[n]}</span>`}
      ${o===void 0?m:_n(o)}
      ${this.renderBarDevices(t)}
      <span class="spacer"></span>
      <div class="pe-bar-right">
        <span class="pe-bar-div" aria-hidden="true"></span>
        ${e===void 0?m:d`${Fn({canUndo:e.canUndo,canRedo:e.canRedo,onUndo:()=>this.undo(),onRedo:()=>this.redo()})}
          ${Kn({dirty:this.dirty,saving:this.saving,reach:Hi,onSave:()=>{this.save()}})}`}
        ${this.renderTopMenu(e,t)}
        ${s?m:Vn(this.hints,()=>this.toggleHints())}
        ${this.barActions}
      </div>
    </div>`}renderBarName(e,t){if(e===void 0||this.lib.store===void 0)return d`<span class="me-bar-title">${t===void 0?"Menu":z[t]}</span>`;let n=this.naming!==void 0&&N(this.naming.menuId,e.id)?this.naming:void 0,s=z[e.unit];return Un({name:e.name,typed:n?.value,label:`${s} name`,placeholder:s,disabled:!1,onInput:a=>this.typeMenuName(e.id,a),onCommit:()=>this.flushRename(),onCancel:()=>this.cancelRename()})}renderMenuSwitcher(e){let t=this.lib.library;if(t===void 0)return m;let n=this.barMenu==="switch",s=lt(t),a=this.linkDevices;return d`<span class="pe-pp-wrap me-bar-pop-w">
      ${zn({open:n,title:"Open another menu",label:"Switch menu",onClick:()=>{this.barMenu=n?void 0:"switch"}})}
      ${n?d`<div class="me-switch-pop" role="dialog" aria-label="Your menus">
        ${ut.map(o=>{let l=s.filter(p=>p.unit===o);return l.length===0?m:d`<div class="me-switch-group" style=${`--h:${Se[o]}`}>
            <span class="me-switch-h"><span class="me-rail-ic" aria-hidden="true">${C(rn[o])}</span>${z[o]}s</span>
            ${l.map(p=>{let h=e!==void 0&&N(p.id,e.id);return d`<button type="button" class="me-switch-row ${h?"on":""}" aria-current=${h?"true":"false"} data-menu-id=${p.id}
                title=${h?"Open here now":`Open ${p.name}`} @click=${()=>this.switchTo(p)}>
                <span class="me-switch-name">${p.name}</span>
                ${Le(p.owners,$=>this.colorOf($))}
                <small>${Tn(p.owners,a)}</small>
              </button>`})}
          </div>`})}
        <div class="me-switch-foot">
          <button type="button" class="pe-btn" @click=${()=>{this.barMenu=void 0,this.onBack?.()}}>${C("grid")}<span>All menus</span></button>
        </div>
      </div>`:m}
    </span>`}switchTo(e){this.barMenu=void 0,!(this.libraryItem!==void 0&&N(e.id,this.libraryItem.id))&&Jn(void 0,Gn("menus",e.id,this.libraryItem?.from))}renderBarDevices(e){let t=this.lib.store,n=this.lib.library;if(e===void 0||t===void 0||n===void 0||this.draft===void 0)return m;let s=this.barMenu==="devices",a=e.owners.length,o=this.hass?.user?.is_admin,l=t.noteFor("menus",e.id),p=s?Pn({library:n,kind:"menus",itemId:e.id,...this.libraryItem?.from===void 0?{}:{viewing:this.libraryItem.from},devices:this.linkDevices,colorOf:h=>this.colorOf(h),pending:t.pending,...o===void 0?{}:{admin:o},locked:h=>this.menuTickLocked(h)}):[];return d`<span class="pe-bar-devs-w me-bar-pop-w">
      <button type="button" class="pe-bar-devs ${a===0?"none":""} ${l===void 0?"":"noted"}" aria-haspopup="dialog" aria-expanded=${s?"true":"false"}
        title=${Mn} @click=${()=>{this.barMenu=s?void 0:"devices"}}>
        ${Le(e.owners,h=>this.colorOf(h))}
        <span class="pe-bar-devs-t">${Ln(a)}</span><b class="pe-bar-n">${a}</b>
        ${C("down")}
      </button>
      ${Nn(t.savedStamp("menus",e.id))}
      ${s?d`<div class="me-devs-pop">${Rn({rows:p,...l===void 0?{}:{note:l},under:St(this.hass,this.allOwners,n,"menus"),onPick:(h,$)=>this.pickDevice(e,h,$)})}</div>`:m}
    </span>`}renderTopMenu(e,t){if(e===void 0)return m;let n=this.topMenuOpen,s=l=>()=>{this.topMenuOpen=!1,l()},a=n?this.viewHost():void 0,o=a===void 0?void 0:this.stageFacts(a);return d`<span class="side-menu pe-top-menu">
      <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${n?"true":"false"} aria-label="More actions" title="More"
        @click=${()=>{this.topMenuOpen=!n}}>···</button>
      ${n?d`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More actions">
        ${o===void 0?m:d`<div class="pe-menu-facts" title=${o.tip}><b>${o.title}</b><span>${o.line}</span></div>`}
        <button class="row" role="menuitem" ?disabled=${!this.dirty||this.saving}
          title="Go back to the copy Home Assistant holds. Undo brings the edits back."
          @click=${s(()=>this.discard())}>Discard edits</button>
        ${this.stacked?d`<button class="row" role="menuitemcheckbox" aria-checked=${this.hints?"true":"false"}
          @click=${s(()=>this.toggleHints())}>${this.hints?"Hide hints":"Show hints"}</button>`:m}
        ${t===void 0?m:t.owners.length>0?d`<p class="me-menu-why">${Ai}</p>`:d`<button class="row danger me-lib-del" role="menuitem" ?disabled=${this.saving}
              title=${`Delete ${t.name}. It is on no device yet.`} @click=${s(()=>{this.menuDeleteAsk=!0})}>Delete menu…</button>`}
      </div>`:m}
    </span>`}stageFacts(e){let t=this.watches,n=t.find($=>$.owner_watch_id===this.watchId),s=pe(n?.screen_size),a=s??ue,o=e.phone===void 0?a.label:e.phone.model.label,l=[...xn(e),o],p=[...n===void 0?[]:[tt(n,t)],...l].join(" \xB7 "),h=e.phone!==void 0?Zt(e.phone.model):s===void 0?`${a.label}, this watch's size is not known`:l.join(" \xB7 ");return{title:bn(E(e)),line:p,tip:h}}colorOf(e){return qt(Nt(this.owners.length>0?this.owners:this.ownList??[]),e)}fittedColumns(){return this.hostWidth>0&&this.hostWidth<=oi?this.columns:Tt(this.hostWidth-Oi,this.columns,qe)}renderGutter(e){return d`<div class="gutter ${e}" role="separator" aria-orientation="vertical"
      aria-label=${e==="left"?"Resize the menus and slots column":"Resize the settings column"}
      title="Drag to resize. Double-click to reset."
      @pointerdown=${t=>{let n=this.fittedColumns();Pt(t,{side:e,base:e==="left"?n.left:n.right,limits:qe,onWidth:s=>{this.columns={...this.columns,[e]:s}},onEnd:()=>be(ze,this.columns)})}}
      @dblclick=${()=>{this.columns={...this.columns,[e]:Ue[e]},be(ze,this.columns)}}></div>`}get stageScale(){return this.zoom??this.stageFit.fit(we(this.narrow||this.stacked))}setZoom(e){this.zoom=e,hn(e)}renderStage(e){let t=$n(e);return d`<div class="card canvas-card lit me-canvas" aria-label="Menu">
      <div class="stage-area me-stage-area" @click=${this.onStageClick}>
        ${this.renderStageTools(e)}
        ${ti(e)}
        <div class="under">
          ${si(e,{use:this.hints})}
          ${this.hints||t!==ln?d`<span class="tail">${t}</span>`:m}
          ${ii(e)}
        </div>
      </div>
    </div>`}renderStageTools(e){let t=e.phone!==void 0,n=this.stageScale,s=this.stageFit.fit(we(this.narrow||this.stacked)),a=o=>Qt(t?o*ve:o);return d`<div class="stage-tools" role="toolbar" aria-label="Stage tools">
      ${ni(e)}
      ${An(this.previewKind,o=>this.pickPreview(o))}<span class="tb-sep" aria-hidden="true"></span>
      <span class="tb-zoom" role="group" aria-label="Zoom">
        <button class="tb icon me-zoom-out" ?disabled=${n<=xe(n)} aria-label="Zoom out" title="Zoom out"
          @click=${()=>this.setZoom(xe(n))}>−</button>
        <button class="tb pct" aria-label=${`Zoom ${a(n)}. Back to fit`}
          title=${`The ${t?jt(e.phone.model)?"phone":"iPhone":"watch"} at ${a(n)} of its own points. Click to fit it again (${a(s)}).`}
          @click=${()=>this.setZoom(void 0)}>${a(n)}</button>
        <button class="tb icon me-zoom-in" ?disabled=${n>=ye(n)} aria-label="Zoom in" title="Zoom in"
          @click=${()=>this.setZoom(ye(n))}>+</button>
      </span>
    </div>`}renderBody(){if(this.loading)return d`<div class="pe-empty">Loading…</div>`;if(this.loadError===void 0&&this.libraryUnit===void 0){let o=this.lib.readState==="failed"?this.lib.store?.readError:void 0;return d`<div class="pe-empty">${o??"Loading\u2026"}</div>`}if(this.loadError!==void 0){let o=this.recordKey;return d`<div class="pe-empty">
        <span>Could not read this menu: ${this.loadError}</span>
        ${o===void 0?m:d`<button class="pe-btn" @click=${()=>{this.load(o)}}>Try again</button>`}
      </div>`}if(this.record===void 0)return d`<div class="pe-empty">Loading…</div>`;if(this.draft===void 0)return d`<div class="pe-empty"><b>${xt}</b></div>`;let n=this.viewHost();if(n===void 0)return d`<div class="pe-empty">Loading…</div>`;let s=this.fittedColumns(),a=this.hostHeight>0?`--pe-view-h:${this.hostHeight}px;`:"";return d`<div class="layout pe-layout ${this.stacked?"cols-1":"cols-3"}" style=${`--wa-left:${s.left}px;--wa-right:${s.right}px;${a}`}>
      <div class="column left">
        ${wn(n)}
        ${yn(n)}
      </div>
      ${this.renderGutter("left")}
      <div class="column canvas">
        ${this.renderStage(n)}
      </div>
      ${this.renderGutter("right")}
      <div class="column inspector card">
        ${kn(n)}
      </div>
    </div>`}static{this.styles=[rt,je,Ge,Je,Ze,Ye,Xe,Qe,Wt,Xt,jn,st,j`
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
  `,Sn,ri,dn,Ht,qn,Cn]}};b([R({attribute:!1})],f.prototype,"hass",2),b([R({attribute:!1})],f.prototype,"owners",2),b([R({type:Boolean,reflect:!0})],f.prototype,"narrow",2),b([R({attribute:!1})],f.prototype,"icons",2),b([R({attribute:!1})],f.prototype,"iconsTick",2),b([R({attribute:!1})],f.prototype,"haMenu",2),b([R({attribute:!1})],f.prototype,"onHaMenu",2),b([R({attribute:!1})],f.prototype,"onBack",2),b([R({attribute:!1})],f.prototype,"backLabel",2),b([R({attribute:!1})],f.prototype,"barActions",2),b([R({attribute:!1})],f.prototype,"phones",2),b([R({attribute:!1})],f.prototype,"libraryItem",2),b([x()],f.prototype,"watchId",2),b([x()],f.prototype,"menuDeleteAsk",2),b([x()],f.prototype,"record",2),b([x()],f.prototype,"catalog",2),b([x()],f.prototype,"statusPages",2),b([x()],f.prototype,"httpLibrary",2),b([x()],f.prototype,"pagesRecord",2),b([x()],f.prototype,"behavior",2),b([x()],f.prototype,"voiceDocument",2),b([x()],f.prototype,"loading",2),b([x()],f.prototype,"loadError",2),b([x()],f.prototype,"note",2),b([x()],f.prototype,"ownList",2),b([x()],f.prototype,"topMenuOpen",2),b([x()],f.prototype,"barMenu",2),b([x()],f.prototype,"hints",2),b([x()],f.prototype,"naming",2),b([x()],f.prototype,"libNote",2),b([x()],f.prototype,"zoom",2),b([x()],f.prototype,"columns",2),b([x()],f.prototype,"hostWidth",2),b([x()],f.prototype,"hostHeight",2),b([x()],f.prototype,"previewKind",2);customElements.get("wa-menu-editor")||customElements.define("wa-menu-editor",f);export{Li as a,ri as b,ze as c,Ai as d,Ni as e,Ks as f,Fi as g,di as h,Ki as i,ci as j,Bs as k,f as l};
