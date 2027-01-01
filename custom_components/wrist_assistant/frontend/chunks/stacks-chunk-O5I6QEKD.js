import{f as D,g as o,i as c}from"./stacks-chunk-HLU4S7DW.js";var a=2.4,B={"Super Fast":.075,Short:.15,Normal:.2,Long:.3,"Extra Long":1},E={Off:0,Low:60,Medium:40,High:25,Max:15};function H(){try{return typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches}catch{return!1}}var _="0.45 0 0.55 1";function C(t){return{keyTimes:t.map(([e])=>String(Math.round(e/a*1e4)/1e4)).join(";"),values:t.map(([,e])=>String(e)).join(";"),keySplines:t.slice(1).map(()=>_).join(";")}}function $(t,e,r="spline"){let n=C(e);return o`<animate attributeName=${t} dur=${`${a}s`} repeatCount="indefinite" calcMode=${r}
    keyTimes=${n.keyTimes} keySplines=${r==="spline"?n.keySplines:c} values=${n.values} />`}function R(t,e,r){let n=C(t.map(([i,s])=>[i,`${s} ${e} ${r}`]));return o`<animateTransform attributeName="transform" type="rotate" dur=${`${a}s`} repeatCount="indefinite"
    calcMode="spline" keyTimes=${n.keyTimes} keySplines=${n.keySplines} values=${n.values} />`}function g(t,e="spline"){let r=C(t.map(([n,i,s])=>[n,`${i} ${s}`]));return o`<animateTransform attributeName="transform" type="translate" dur=${`${a}s`} repeatCount="indefinite"
    calcMode=${e} keyTimes=${r.keyTimes} keySplines=${e==="spline"?r.keySplines:c} values=${r.values} />`}function q(t,e){let r=C(t);return o`<g transform="translate(16 16)"><g>
    <animateTransform attributeName="transform" type="scale" dur=${`${a}s`} repeatCount="indefinite"
      calcMode="spline" keyTimes=${r.keyTimes} keySplines=${r.keySplines} values=${r.values} />
    <g transform="translate(-16 -16)">${e}</g></g></g>`}function h(t,e,r=1){return $("opacity",[[0,0],[t-.15,0],[t,r],[e,r],[e+.15,0],[a,0]])}function y(t,e,r,n=2.5,i=9){return o`<circle cx=${t} cy=${e} r=${n} fill="none" stroke="currentColor" stroke-width="1.2" opacity="0">
    ${$("r",[[0,n],[r,n],[r+.4,i],[a,i]])}
    ${$("opacity",[[0,0],[r-.01,0],[r,.9],[r+.4,0],[a,0]])}
  </circle>`}function k(t,e,r=2.6){return o`<circle cx=${t} cy=${e} r=${r+1.8} fill="currentColor" fill-opacity="0.2" />
    <circle cx=${t} cy=${e} r=${r} fill="currentColor" />`}var p=o`<rect x="5" y="2" width="22" height="28" rx="7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-opacity="0.45" />`,M=o`<circle cx="16" cy="16" r="1.5" fill="currentColor" fill-opacity="0.45" />`,P=o`<rect x="10" y="6.5" width="12" height="2.6" rx="1.3" fill="currentColor" fill-opacity="0.7" />
  <rect x="9" y="12" width="14" height="5" rx="1.6" fill="currentColor" fill-opacity="0.25" />
  <rect x="9" y="19" width="14" height="5" rx="1.6" fill="currentColor" fill-opacity="0.25" />`;function K(t,e){let r=n=>o`<path d=${n} fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"
    stroke-opacity="0.35" stroke-dasharray="1.6 2" />`;switch(t){case"Swipe Up/Down":return o`${p}${r("M9 16H23")}${M}
        <g transform=${e?"translate(0 7)":c}>${e?c:g([[0,0,7],[.4,0,7],[.8,0,-7],[1.2,0,7],[a,0,7]])}
          <g opacity=${e?1:0}>${e?c:h(.35,1.4)}${k(16,16)}</g></g>
        ${e?c:y(16,16,1.25)}`;case"Clockwise":return o`${p}${r("M16 9A7 7 0 1 1 9.94 12.5")}${M}
        <g>${e?c:R([[0,0],[.4,0],[1.3,300],[a,300]],16,16)}
          <g opacity=${e?1:0}>${e?c:h(.35,1.45)}${k(16,9)}</g></g>
        ${e?c:y(16,16,1.35)}`;default:return o`${p}${r("M16 9V23")}${M}
        <g transform=${e?"translate(0 -6)":c}>${e?c:g([[0,0,0],[.35,0,0],[.55,0,-6],[.8,0,6],[1.05,0,-6],[1.3,0,6],[1.9,0,6],[1.95,0,0],[a,0,0]])}
          <g opacity=${e?1:0}>${e?c:h(.3,1.45)}${k(16,16)}</g></g>
        ${e?c:y(16,16,1.35)}`}}function Q(t,e){let r=B[t]??.2,n=.4,i=n+r,s=o`<circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
    pathLength="100" stroke-dasharray="100" transform="rotate(-90 16 16)"
    stroke-dashoffset=${e?Math.round(100-Math.max(.08,r)*100):100} opacity=${e?1:0}>
    ${e?c:o`${$("stroke-dashoffset",[[0,100],[n,100],[i,0],[i+.6,0],[i+.61,100],[a,100]])}
      ${$("opacity",[[0,0],[n-.01,0],[n,1],[i+.45,1],[i+.6,0],[a,0]])}`}
  </circle>`;return o`<rect x="9" y="9" width="14" height="14" rx="4" fill="currentColor" fill-opacity="0.25">
      ${e?c:$("fill-opacity",[[0,.25],[i-.01,.25],[i,.6],[i+.5,.6],[i+.65,.25],[a,.25]])}
    </rect>
    ${s}
    <g opacity=${e?1:0}>${e?c:h(n,i+.45)}${k(16,16,2.4)}</g>
    ${e?c:y(16,16,i,7,14)}`}function I(t){let e=(n,i)=>R([[0,0],[.4,0],[.55,n],[.7,0],[.85,n],[1,0],[a,0]],8,i),r=(n,i,s)=>o`<path d=${n} fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" />
    <circle cx=${i} cy=${s} r="2.4" fill="currentColor" />`;return o`<circle cx="6" cy="16" r="6.5" fill="currentColor" fill-opacity="0.3" />
    <g>${t?c:e(14,11)}${r("M8 11Q16 7 23 11",23.5,11.3)}</g>
    <g>${t?c:e(-14,21)}${r("M8 21Q15 25 22 21",22.5,20.7)}</g>
    ${t?c:o`${y(24,16,.55,1.5,6)}${y(24,16,.85,1.5,6)}`}`}function U(t){let e=$("r",[[0,2.8],[.45,2.8],[.55,2],[.65,2.8],[.75,2.8],[.85,2],[.95,2.8],[a,2.8]]);return o`${p}${P}
    <g opacity=${t?1:0}>${t?c:h(.3,1.2,.9)}
      <circle cx="16" cy="7.8" r="4.6" fill="currentColor" fill-opacity="0.2" />
      <circle cx="16" cy="7.8" r="2.8" fill="currentColor">${t?c:e}</circle></g>
    ${t?c:o`${y(16,7.8,.55,2,7)}${y(16,7.8,.85,2,7)}`}`}function W(t){let e=o`<path d="M16 3.5V8.5M13.8 6.4L16 8.6L18.2 6.4" fill="none" stroke="currentColor" stroke-width="1.3"
    stroke-linecap="round" stroke-linejoin="round" opacity=${t?.8:0}>
    ${t?c:$("opacity",[[0,0],[.7,0],[1.1,.8],[1.5,.8],[1.7,0],[a,0]])}</path>`;return o`${p}${e}
    <g transform=${t?"translate(0 6)":c}>${t?c:g([[0,0,0],[.4,0,0],[1.1,0,6],[1.4,0,6],[1.75,0,0],[a,0,0]])}${P}</g>
    <g transform=${t?"translate(0 12)":c}>${t?c:g([[0,0,0],[.4,0,0],[1.1,0,12],[a,0,12]])}
      <g opacity=${t?1:0}>${t?c:h(.4,1.2,.9)}${k(16,5)}</g></g>`}function Z(t,e){let r=t==="Twist Counter-Clockwise"?-1:1,n=r>0?"M9 3.9A14 14 0 0 1 23 3.9":"M23 3.9A14 14 0 0 0 9 3.9",i=r>0?"M21.7 1.2L23 3.9L20 4.2":"M10.3 1.2L9 3.9L12 4.2";return o`<path d=${n} fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.6" />
    <path d=${i} fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.6" />
    <g transform=${e?`rotate(${r*20} 16 17)`:c}>${e?c:R([[0,0],[.4,0],[.8,r*35],[1.25,0],[a,0]],16,17)}
      <rect x="11.5" y="5" width="9" height="5" rx="1.5" fill="currentColor" fill-opacity="0.3" />
      <rect x="11.5" y="24" width="9" height="5" rx="1.5" fill="currentColor" fill-opacity="0.3" />
      <rect x="23" y="15" width="2" height="4" rx="1" fill="currentColor" fill-opacity="0.6" />
      <rect x="9" y="9" width="14" height="16" rx="4.5" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.3" />
      <path d="M16 13V17L18.5 18.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
    </g>`}var m=o`<rect x="9" y="9" width="6.5" height="6.5" rx="1.8" fill="currentColor" fill-opacity="0.55" />
  <rect x="16.5" y="9" width="6.5" height="6.5" rx="1.8" fill="currentColor" fill-opacity="0.55" />
  <rect x="9" y="16.5" width="6.5" height="6.5" rx="1.8" fill="currentColor" fill-opacity="0.55" />
  <rect x="16.5" y="16.5" width="6.5" height="6.5" rx="1.8" fill="currentColor" fill-opacity="0.55" />`,d=o`<circle cx="16" cy="16" r="6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-opacity="0.7" />
  <circle cx="16" cy="16" r="1.8" fill="currentColor" fill-opacity="0.7" />`,z=o`<rect x="7" y="5" width="18" height="17" rx="2" fill="currentColor" fill-opacity="0.2" />
  <path d="M7 22L12.5 13.5L16.5 18L19.5 15L25 22Z" fill="currentColor" fill-opacity="0.55" />
  <circle cx="20.5" cy="9.5" r="2" fill="currentColor" fill-opacity="0.75" />`,J=o`<rect x="7" y="5" width="18" height="17" rx="2" fill="currentColor" fill-opacity="0.2" />
  <rect x="10" y="12" width="8" height="10" fill="currentColor" fill-opacity="0.55" />
  <path d="M9 12.5L14 8.5L19 12.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-opacity="0.75" />
  <circle cx="21.5" cy="17" r="2.5" fill="currentColor" fill-opacity="0.4" />`;function x(t){return o`<clipPath id="ws-demo-screen"><rect x="5" y="2" width="22" height="28" rx="7" /></clipPath>
    <g clip-path="url(#ws-demo-screen)">${t}</g>`}function X(t,e){if(e)switch(t){case"Slide":return o`${p}${x(o`<g transform="translate(-11 0)">${m}</g><g transform="translate(11 0)">${d}</g>`)}`;case"Fade":return o`${p}<g opacity="0.5">${m}</g><g opacity="0.5">${d}</g>`;case"None":return o`${p}${d}`;default:return o`${p}${x(o`<g opacity="0.5" transform="translate(1.6 1.6) scale(0.9)">${m}</g><g transform="translate(11 0)">${d}</g>`)}`}let s=(l,u)=>[[0,l],[.6,l],[.6+.25,u],[1.5,u],[1.5+.25,l],[a,l]];switch(t){case"Slide":return o`${p}${x(o`
        <g>${g(s(0,-22).map(([l,u])=>[l,Number(u),0]))}${m}</g>
        <g>${g(s(22,0).map(([l,u])=>[l,Number(u),0]))}${d}</g>`)}`;case"Fade":return o`${p}<g>${$("opacity",s(1,0))}${m}</g><g opacity="0">${$("opacity",s(0,1))}${d}</g>`;case"None":return o`${p}<g>${$("opacity",[[0,1],[.6,0],[1.5,1]],"discrete")}${m}</g>
        <g opacity="0">${$("opacity",[[0,0],[.6,1],[1.5,0]],"discrete")}${d}</g>`;default:return o`${p}${x(o`
        <g>${$("opacity",s(1,0))}${q(s(1,.82).map(([l,u])=>[l,Number(u)]),m)}</g>
        <g>${g(s(22,0).map(([l,u])=>[l,Number(u),0]))}${d}</g>`)}`}}function F(t,e,r){let n=e?z:m,i=e?J:d,s=E[t]??0,l=8,u=24,S=o`<path d=${`M${l} 27H${u}`} fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"
    stroke-opacity="0.35" stroke-dasharray=${s===0?"1.2 1.8":c} />`;if(s===0)return o`${p}${n}${S}`;let V=s/8,v=Math.floor((u-l)/V+1e-9),G=Array.from({length:v},(f,w)=>l+(w+1)*V),L=o`${G.map(f=>o`<path d=${`M${f} 25.6V28.4`} stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-opacity="0.6" />`)}`;if(r)return o`${p}${n}${S}${L}${k(l,27,2.2)}`;let b=.5,T=1.7,j=f=>b+(f-l)/(u-l)*(T-b),A=G.map((f,w)=>[j(f),w%2===0?0:1]),N=[[0,1],...A,[2.1,1]],O=N.map(([f,w])=>[f,1-Number(w)]);return o`${p}
    <g>${$("opacity",N,"discrete")}${n}</g>
    <g opacity="0">${$("opacity",O,"discrete")}${i}</g>
    ${S}${L}
    <g>${g([[0,0,0],[b,0,0],[T,u-l,0],[a,u-l,0]],"linear")}
      <g opacity="0">${h(b-.05,T+.05,.9)}${k(l,27,2.2)}</g></g>`}function Y(t){let e=o`<circle cx="16" cy="14.5" r="3.2" fill="currentColor" fill-opacity="0.85" />
    <rect x="14.6" y="18.2" width="2.8" height="2.2" rx="0.8" fill="currentColor" fill-opacity="0.85" />`;if(t)return o`<rect x="8" y="8" width="16" height="16" rx="4.5" fill="currentColor" fill-opacity="0.25" />
      <g transform="translate(0 -2.5)">${e}</g>
      <path d="M13.5 26.5Q16 25.5 18.5 26.5" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-opacity="0.5" />`;let r=1.45;return o`<rect x="8" y="8" width="16" height="16" rx="4.5" fill="currentColor" fill-opacity="0.25">
      ${$("fill-opacity",[[0,.25],[r-.01,.25],[r,.6],[2.1,.6],[2.25,.25],[a,.25]])}
    </rect>
    <g>${g([[0,0,0],[.45,0,0],[.6,0,-2.5],[.75,0,0],[.9,0,-2.5],[1.05,0,0],[1.2,0,-2.5],[1.35,0,0],[a,0,0]])}${e}</g>
    <g opacity="0">${h(.25,.4,.9)}${k(19,20,2.4)}</g>
    ${y(19,20,.35,2,6)}
    ${y(16,16,r,8,13)}`}function ee(t,e,r){switch(t){case"quickGesture":return K(e,r);case"holdTime":return Q(e,r);case"doublePinch":return I(r);case"doubleTap":return U(r);case"pullDown":return W(r);case"twist":return Z(e,r);case"pageTransition":return X(e,r);case"pageSwipe":return F(e,!1,r);case"cameraSwipe":return F(e,!0,r);case"bounce":return Y(r)}}function ne(t,e="",r=H()){return D`<svg class="ws-demo" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" data-demo=${t}>${ee(t,e,r)}</svg>`}export{B as a,H as b,ne as c};
