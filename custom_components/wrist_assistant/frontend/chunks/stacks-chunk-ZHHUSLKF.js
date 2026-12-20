import{d as R}from"./stacks-chunk-K2W35IE4.js";import{da as v}from"./stacks-chunk-KZDO4ZFV.js";import{a as x,b as O,f as d,g as m,i as w}from"./stacks-chunk-LCNNL3CX.js";var P={width:126,height:37,top:11},L=[{label:"iPhone 17 Pro",screen:{width:402,height:874},safeTop:62,safeBottom:34,radius:62,island:P},{label:"iPhone 17 Pro Max",screen:{width:440,height:956},safeTop:62,safeBottom:34,radius:62,island:P},{label:"iPhone 15 Pro",screen:{width:393,height:852},safeTop:59,safeBottom:34,radius:55,island:P},{label:"iPhone 15 Pro Max",screen:{width:430,height:932},safeTop:59,safeBottom:34,radius:55,island:P},{label:"iPhone 13 mini",screen:{width:375,height:812},safeTop:50,safeBottom:34,radius:44},{label:"iPhone SE",screen:{width:375,height:667},safeTop:20,safeBottom:0,radius:0}],E=L[0],z=[{label:"Android phone",screen:{width:412,height:915},safeTop:48,safeBottom:24,radius:44,punch:{size:24,top:14}},{label:"Android phone (small)",screen:{width:360,height:800},safeTop:44,safeBottom:24,radius:36,punch:{size:22,top:12}}],j=z[0];function _e(e,n){let s=n==="android",i=s?z:L,t=s?j:E,o=/^(\d+)x(\d+)$/.exec((e??"").trim());if(!o)return t;let r=Number(o[1]),a=Number(o[2]);return i.find(l=>l.screen.width===r&&l.screen.height===a)??t}function G(e){return e.punch!==void 0}var H=6,C=16,F=4,X=C-F,Te=4,Y=430,U=12,Z=32,V=14,N=30,D=5,q=3.5,J=18,Q=6,S=12,$=9,ee=28,oe=46,te=3,A=42,M=16,K=8,ne=44,I=40,ae=16,re=17,se=16,B=68;function ye(e){return e?.phonePageLook==="watch"?"watch":"iphone"}var ie=22;function Ee(e,n){return Math.min(ie,Math.max(4,Math.min(e,n)/3))}function Oe(e,n){return Math.min(F,Math.floor(Math.min(e,n)/6))}var he="var(--wa-phone-grouped, #f1f2f5)",y="var(--wa-phone-ink, #14161a)";function ve(e,n,s){return s==="iphone"?{shown:n>=1,top:!1}:{shown:e?.showPageIndicator!==!1&&n>1,top:e?.pageIndicatorPosition==="Top"}}function Re(e,n){return(e?.pageTitleMode??v(e??{}))==="On"&&n}function pe(e,n){return e&&n.shown?oe:!e&&n.top?V:Z}function He(e=E,n){let{width:s,height:i}=e.screen,t=n?.look==="iphone",o=Math.min(s,Y),r=(s-o)/2,a=e.safeTop,l;n?.switcher===!0&&(l={x:M,y:a,width:s-M*2,height:A},a+=A+K);let c=t?C:H,h=t&&n?.titleRow===!1?0:ne,u={x:r+c,y:a,width:o-c*2,height:h};a+=h+U;let p=pe(t,n?.dots??{shown:!0,top:!1}),g={x:0,y:i-e.safeBottom-p,width:s,height:p},f=t?X:H,k={x:r+f,y:a,width:o-f*2,height:g.y-a};return{model:e,...l===void 0?{}:{switcher:l},...t?{look:"iphone"}:{},topRow:u,area:k,bottomBar:g}}function W(e){return e?.look==="iphone"}function Ne(e){return{width:e.area.width,height:e.area.height}}var de=`Drawn as an ${E.label}. The iPhone does not tell Home Assistant its screen size.`,le="Drawn as a typical Android phone. Your phone's own screen may be a little taller or wider.";function De(e){return G(e)?le:de}var Se=.5,ce=.024,ge=.009,ue="9:41",b=e=>Math.round(e*100)/100;function fe(e,n){if(e<=$)return Array.from({length:Math.max(e,0)},(i,t)=>t);let s=Math.min(Math.max(n-Math.floor($/2),0),e-$);return Array.from({length:$},(i,t)=>s+t)}function Ae(e,n,s,i=!1){let t=c=>`${b(c*s)}px`;if(i)return d`<span class="wa-phone-dock" style=${`height:${t(N)};padding:0 ${t(S)}`}><span class=${"wa-phone-dock-dot on"} style=${`width:${t(ee)};height:${t(D)}`}></span></span>`;let o=fe(e,n),r=o[0],a=o[o.length-1],l=o.map(c=>{let u=c===r&&c>0||c===a&&c<e-1?q:D,p=c===n;return d`<span class=${`wa-phone-dock-dot${p?" on":""}`} style=${`width:${t(p?J:u)};height:${t(u)}`}></span>`});return d`<span class="wa-phone-dock" style=${`height:${t(N)};padding:0 ${t(S)};gap:${t(Q)}`}>${l}</span>`}function we(e,n,s,i,t){let o=e?.render(n,s,i);return o===void 0?t():d`<svg width=${s} height=${s} viewBox=${`0 0 ${s} ${s}`} aria-hidden="true">${o}</svg>`}function be(e,n,s,i=!1){let{width:t}=e.screen,o=e.island,r=e.punch,a=o===void 0?t/2:(t-o.width)/2,l=r!==void 0?r.top+r.size/2:o===void 0?e.safeTop/2:o.top+o.height/2+2.5,c=r!==void 0?34:o===void 0?24:a/2+5,h=f=>`${b(f*n)}px`,u=i?"currentColor":"#fff",p=m`${[0,1,2,3].map(f=>m`<rect x=${f*4.6} y=${10-(f+1)*2.5} width="3" height=${(f+1)*2.5} rx="0.8" fill="${u}" />`)}`,g=we(i?void 0:s,"wifi",15*n,"#FFFFFF",()=>d`<svg width=${15*n} height=${11*n} viewBox="0 0 15 11" aria-hidden="true">${m`<path d="M7.5 11 5.3 8.6a3.2 3.2 0 0 1 4.4 0zM2.9 6.3a6.6 6.6 0 0 1 9.2 0l1.5-1.6a8.8 8.8 0 0 0-12.2 0zM.4 3.6a10.3 10.3 0 0 1 14.2 0L15 3.2V3a12.4 12.4 0 0 0-15 0z" fill="${u}" />`}</svg>`);return d`<div class="wa-phone-status" style=${`height:${h(e.safeTop)}`}>
    ${o===void 0?w:d`<span class="wa-phone-island" style=${`left:${h((t-o.width)/2)};top:${h(o.top)};width:${h(o.width)};height:${h(o.height)}`}></span>`}
    ${r===void 0?w:d`<span class="wa-phone-punch" style=${`left:${h((t-r.size)/2)};top:${h(r.top)};width:${h(r.size)};height:${h(r.size)}`}></span>`}
    <span class="wa-phone-time" style=${`left:${h(c)};top:${h(l)};font-size:${h(r===void 0?17:15)}`}>${ue}</span>
    <span class="wa-phone-icons" style=${`right:${h(r===void 0?35:20)};top:${h(l)};gap:${h(6)}`}>
      <svg width=${b(16.8*n)} height=${b(10*n)} viewBox="0 0 16.8 10" aria-hidden="true">${p}</svg>
      ${g}
      <span class="wa-phone-battery" style=${`width:${h(25)};height:${h(12)};border-radius:${h(4)};padding:${h(1.5)}`}><i style=${`border-radius:${h(2.5)}`}></i></span>
    </span>
  </div>`}function me(e,n,s,i,t){let o=p=>`${b(p*n)}px`,r=e.topRow,a=s?"currentColor":"#fff",l=(p,g,f)=>d`<span class=${`wa-phone-glass ${p}`} style=${`width:${o(I)};height:${o(I)}`}>
      <svg width=${b(g*n)} height=${b(g*n)} viewBox="0 0 16 16" aria-hidden="true">${f}</svg>
    </span>`,c=m`${[1.5,9.1].flatMap(p=>[1.5,9.1].map(g=>m`<rect x=${g} y=${p} width="5.4" height="5.4" rx="1.5" fill="none" stroke="${a}" stroke-width="1.6" />`))}`,h=m`<circle cx="8" cy="8" r="6.3" fill="none" stroke="${a}" stroke-width="2.6" stroke-dasharray="2.47 2.48" stroke-dashoffset="1.24" />
    <circle cx="8" cy="8" r="4.3" fill="none" stroke="${a}" stroke-width="3.2" />`;if(r.height===0)return d``;let u=W(e);return d`<div class="wa-phone-top" style=${`height:${o(r.height)};padding:0 ${o(r.x)}`}>
    ${i&&!u?l("wa-phone-grid",ae,c):w}
    ${t===""?w:d`<span class="wa-phone-title" style=${`left:${o(B)};right:${o(B)};font-size:${o(se)}`}><span>${t}</span></span>`}
    ${u?w:l("wa-phone-gear",re,h)}
  </div>`}function xe(e,n,s,i){let t=n,{model:o}=e,r=W(e),a=T=>`${b(T*t)}px`,l=Math.round(o.screen.width*t*ce),c=Math.max(2,Math.round(o.screen.width*t*ge)),h=b(o.radius*t),u=o.screen.height*t+l*2,p=T=>`${b(u*T)}px`,g=i?.dots,f=e.switcher===void 0?w:d`<div class="wa-phone-switcher" aria-hidden="true" style=${`height:${a(e.switcher.height)};margin:0 ${a(e.switcher.x)} ${a(K)}`}></div>`,k=r?(i?.title??"").trim():"",_=G(o);return d`<div class="wa-phone${r?" ios":""}${r&&i?.ink===!0?" ink":""}${r&&i?.darkPage===!0?" dark-page":""}${_?" android":""}" aria-label=${i?.label??(_?"Android phone":"iPhone")}
    style=${`--pf-s:${t};--pf-bezel:${l}px;--pf-rim:${c}px;--pf-radius:${h}px;--wf-radius:0px;--pf-left-top:${p(.17)};--pf-left-h:${p(.22)};--pf-right-top:${p(.26)};--pf-right-h:${p(.1)}`}>
    <div class="wa-phone-screen" style=${`width:${a(o.screen.width)};min-height:${a(o.screen.height)}`}>
      ${i?.backdrop===void 0?w:d`<div class="wa-phone-backdrop" aria-hidden="true" style=${`background:${i.backdrop.background}`}>${i.backdrop.layers}</div>`}
      ${be(o,t,i?.icons,r)}
      ${f}
      ${me(e,t,r,i?.grid===!0,k)}
      <div class="wa-phone-gap" style=${`height:${a(U)}`}></div>
      <div class="wa-phone-area" style=${`margin:0 ${a(e.area.x)};min-height:${a(e.area.height)}`}>
        ${s}
        ${g?.top===!0?d`<span class="wa-phone-dots" style=${`top:${a(te)};height:${a(g.height)}`}>${g.row}</span>`:w}
      </div>
      <div class="wa-phone-dots-bar" style=${`height:${a(e.bottomBar.height)}`}>${g?.top===!1?g.row:w}</div>
      <div class="wa-phone-foot" style=${`height:${a(o.safeBottom)}`}>
        ${o.safeBottom>0?d`<span class="wa-phone-home" style=${_?`width:${a(108)};height:${a(4)};bottom:${a(8)}`:`width:${a(134)};height:${a(5)};bottom:${a(8)}`}></span>`:w}
      </div>
    </div>
  </div>`}function Me(e,n,s,i,t,o){return e===void 0?R(n,s,i,t):xe(e,s,i,{label:t,...o===void 0?{}:{icons:o}})}var Ie=O`
  .wa-phone {
    position: relative;
    display: inline-block;
    flex: none;
    box-sizing: content-box;
    padding: var(--pf-bezel, 10px);
    margin: var(--pf-rim, 3px) calc(var(--pf-rim, 3px) + 3px);
    border-radius: calc(var(--pf-radius, 46px) + var(--pf-bezel, 10px));
    background: #050608;
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.05),
      0 0 0 var(--pf-rim, 3px) var(--wa-art-case, #2b2f3d),
      0 0 0 calc(var(--pf-rim, 3px) + 1px) rgba(255, 255, 255, 0.1),
      0 14px 34px rgba(0, 0, 0, 0.4);
  }
  /* The side buttons, just outside the rim: on the left the Action button
     and the volume pair (one strip, cut in three), on the right the side
     button. */
  .wa-phone::before,
  .wa-phone::after {
    content: "";
    position: absolute;
    width: 3px;
    pointer-events: none;
  }
  .wa-phone::before {
    right: calc(100% + var(--pf-rim, 3px));
    top: var(--pf-left-top, 17%);
    height: var(--pf-left-h, 22%);
    border-radius: 2px 0 0 2px;
    background: linear-gradient(
      to bottom,
      var(--wa-art-case, #2b2f3d) 0 14%, transparent 14% 36%,
      var(--wa-art-case, #2b2f3d) 36% 64%, transparent 64% 73%,
      var(--wa-art-case, #2b2f3d) 73% 100%
    );
  }
  .wa-phone::after {
    left: calc(100% + var(--pf-rim, 3px));
    top: var(--pf-right-top, 26%);
    height: var(--pf-right-h, 10%);
    border-radius: 0 2px 2px 0;
    background: var(--wa-art-case, #2b2f3d);
  }
  .wa-phone-screen {
    position: relative;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: var(--pf-radius, 46px);
    background: #131316;
    color: #fff;
    font-family: "SF Pro Text", "SF Pro", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .wa-phone-screen > * { flex: none; }
  /* The page's background behind everything on the screen: its own stacking
     layer under the status bar, the top row, the pages and the dock. */
  .wa-phone-screen { isolation: isolate; }
  .wa-phone-backdrop { position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
  .wa-phone-status { position: relative; }
  .wa-phone-island { position: absolute; border-radius: 999px; background: #000; }
  /* An Android phone's front camera, a punch hole in the screen. */
  .wa-phone-punch { position: absolute; border-radius: 50%; background: #000; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06); }
  /* An Android phone's status bar time sits by its left edge, not centred in
     an ear beside an island. */
  .wa-phone.android .wa-phone-time { transform: translate(0, -50%); font-weight: 500; }
  /* An Android phone carries its buttons on the right only: no Action button. */
  .wa-phone.android::before { display: none; }
  .wa-phone.android .wa-phone-screen { font-family: "Roboto", system-ui, sans-serif; }
  .wa-phone-time { position: absolute; transform: translate(-50%, -50%); font-weight: 600; line-height: 1; letter-spacing: -0.01em; }
  .wa-phone-icons { position: absolute; display: flex; align-items: center; transform: translateY(-50%); }
  .wa-phone-icons svg { display: block; }
  .wa-phone-battery { display: flex; box-sizing: border-box; border: 1px solid rgba(255, 255, 255, 0.45); }
  .wa-phone-battery i { flex: 1; background: #fff; }
  .wa-phone-switcher { border-radius: 999px; background: #222328; }
  .wa-phone-area { position: relative; display: flex; flex-direction: column; }
  .wa-phone-area > * { flex: none; }
  /* The page code's own system font on the phone is SF Pro, not the watch's
     SF Compact. */
  .wa-phone-area .wp-screen { font-family: "SF Pro Text", "SF Pro", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .wa-phone-dots { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 4; }
  .wa-phone-dots-bar { display: flex; align-items: center; justify-content: center; }
  /* The top row: two round glass buttons at its ends, dark glass on the
     Watch look's dark screen, and the page's name centred between them. */
  .wa-phone-top { position: relative; display: flex; align-items: center; box-sizing: border-box; }
  .wa-phone-glass {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border-radius: 50%;
    background: rgba(44, 46, 51, 0.52);
    box-shadow: inset 0 0 0 1px rgba(242, 246, 252, 0.08), 0 4px 12px rgba(0, 0, 0, 0.18);
  }
  .wa-phone-glass svg { display: block; opacity: 0.92; }
  .wa-phone-gear { margin-left: auto; }
  .wa-phone-title {
    position: absolute; top: 0; bottom: 0;
    display: flex; align-items: center; justify-content: center; overflow: hidden;
    font-weight: 600; line-height: 1.2; letter-spacing: -0.01em;
  }
  .wa-phone-title > span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .wa-phone-foot { position: relative; }
  .wa-phone-home { position: absolute; left: 50%; transform: translateX(-50%); border-radius: 999px; background: rgba(255, 255, 255, 0.7); }
  /* The iPhone look: the screen on the app's graphite ground in its ink,
     light or dark with the panel's skin, and the top row's glass, battery
     and home bar in the same skin. The glass (PhoneGlass) is the vault's
     wash with a half point rim, brighter at its top, and a soft shadow
     5 points down. */
  /* Glass tiles are drawn as on the dark page, so the phone keeps it in the
     light skin too, never dark tiles on a light page. */
  .wa-phone.ios.dark-page {
    --wa-phone-grouped: #0e0f11;
    --wa-phone-ink: #f2f4f7;
    --wa-phone-glass: rgba(44, 46, 51, 0.52);
    --wa-phone-glass-rim: rgba(242, 246, 252, 0.08);
    --wa-phone-glass-rim-top: rgba(242, 246, 252, 0.16);
    --wa-phone-glass-shadow: rgba(0, 0, 0, 0.32);
    --wa-phone-dock-dot: rgba(232, 236, 242, 0.38);
  }
  .wa-phone.ios .wa-phone-screen { background: ${x(he)}; color: ${x(y)}; }
  .wa-phone.ios .wa-phone-glass,
  .wa-phone-dock {
    background: var(--wa-phone-glass, rgba(255, 255, 255, 0.74));
    box-shadow:
      inset 0 0.5px 0 var(--wa-phone-glass-rim-top, rgba(255, 255, 255, 0.9)),
      inset 0 0 0 0.5px var(--wa-phone-glass-rim, rgba(20, 22, 26, 0.07)),
      0 calc(5px * var(--pf-s, 1)) calc(16px * var(--pf-s, 1)) var(--wa-phone-glass-shadow, rgba(28, 34, 48, 0.18));
  }
  .wa-phone.ios .wa-phone-battery { border-color: color-mix(in srgb, currentColor 45%, transparent); }
  .wa-phone.ios .wa-phone-battery i { background: currentColor; }
  .wa-phone.ios .wa-phone-home { background: currentColor; opacity: 0.7; }
  .wa-phone.ios .wp-fold { border-top-color: color-mix(in srgb, ${x(y)} 45%, transparent); }
  /* Over a page with its own background the app draws its chrome dark in
     either skin (chromeScheme): the vault's dark glass and ink. */
  .wa-phone.ios:not(.ink) .wa-phone-top,
  .wa-phone.ios:not(.ink) .wa-phone-dots-bar {
    --wa-phone-ink: #f2f4f7;
    --wa-phone-glass: rgba(44, 46, 51, 0.52);
    --wa-phone-glass-rim: rgba(242, 246, 252, 0.08);
    --wa-phone-glass-rim-top: rgba(242, 246, 252, 0.16);
    --wa-phone-glass-shadow: rgba(0, 0, 0, 0.32);
    --wa-phone-dock-dot: rgba(232, 236, 242, 0.38);
    color: var(--wa-phone-ink);
  }
  /* The dock: its dots in a row, the current page's pill in the ink. */
  .wa-phone-dock { display: inline-flex; align-items: center; box-sizing: border-box; border-radius: 999px; }
  .wa-phone-dock-dot { flex: none; border-radius: 999px; background: var(--wa-phone-dock-dot, rgba(20, 22, 26, 0.22)); }
  .wa-phone-dock-dot.on { background: ${x(y)}; }
`;export{_e as a,G as b,H as c,C as d,F as e,X as f,Te as g,N as h,ye as i,Ee as j,Oe as k,he as l,y as m,ve as n,Re as o,He as p,W as q,Ne as r,de as s,le as t,De as u,Se as v,ce as w,ge as x,Ae as y,xe as z,Me as A,Ie as B};
