import{a as $,b as k,c as R}from"./stacks-chunk-NGV2FYV3.js";import{b as w,f as a,g as y,h as L,i as f}from"./stacks-chunk-HLU4S7DW.js";function D(e,n,t,i,r){return{watch:e,w:n,h:t,cols:i,rows:r,tall:t>n*1.15,wide:n>t*1.7,low:t<(e?62:84)}}var S=(e,n,t)=>e.watch?1:l(Math.min(e.w/n,e.h/t),1,2.2),U=e=>e.box.low||e.box.watch||e.box.w<=370||e.box.h>=112?e:{...e,box:{...e.box,low:!0}};function G(e,n,t){return i=>{let r=S(i.box,e,n);if(r<1.02)return t(i);let o=D(!1,i.box.w/r,i.box.h/r,i.box.cols,i.box.rows),s=t({...i,box:{...o,round:1/r}});return{...s,body:a`<div style=${`position:absolute;left:0;top:0;width:${o.w}px;height:${o.h}px;transform-origin:0 0;transform:scale(${r})`}>${s.body}</div>`}}}var l=(e,n,t)=>Math.max(n,Math.min(t,e));function K(e,n,t){let r=e?.render(n,t,"#FFFFFF")??y`<circle cx=${t/2} cy=${t/2} r=${t/5} fill="currentColor" fill-opacity=".6" />`;return a`<svg class="ic" width=${t} height=${t} viewBox=${`0 0 ${t} ${t}`} aria-hidden="true">${r}</svg>`}var _=0,Y=e=>`${e}-${++_}`,Z=a`<i class="grip"></i>`;function q(e,n){return a`<div class="rail" style=${`--x:${(l(e,0,1)*100).toFixed(1)}%${n===void 0?"":`;--rail:${n}`}`}><i></i></div>`}function J(e){return a`<div class="lvt" style=${`--v:${e}%`}></div><i class="lvg" style=${`--v:${e}%`}><i></i></i>`}var g=[[2200,255,140,43],[2700,255,166,64],[3200,255,188,99],[4e3,250,212,150],[5e3,214,221,232],[6500,150,190,255]];function F(e){let n=0;for(;n<g.length-2&&e>g[n+1][0];)n++;let t=g[n],i=g[n+1],r=l((e-t[0])/(i[0]-t[0]),0,1),o=s=>Math.round(t[s]+(i[s]-t[s])*r);return[o(1),o(2),o(3)]}var T=e=>`rgb(${e.map(Math.round).join(",")})`,h=e=>e/255<=.03928?e/255/12.92:((e/255+.055)/1.055)**2.4,z=e=>1.05/(.2126*h(e[0])+.7152*h(e[1])+.0722*h(e[2])+.05);function Q(e,n=2.7){let t=(e[0]+e[1]+e[2])/3,i=e.map(o=>l(t+(o-t)*1.25,0,255)),r=1;for(;z(i.map(o=>o*r))<n&&r>.2;)r-=.02;return T(i.map(o=>o*r))}var X=`linear-gradient(90deg,${[2200,2700,3400,4300,5200,6500].map(e=>T(F(e))).join(",")})`;function ee(e,n){let t=n===void 0?e?.state:e?.attributes?.[n],i=typeof t=="number"?t:typeof t=="string"&&t.trim()!==""?Number(t):NaN;return Number.isFinite(i)?i:void 0}var te=e=>e?.state===void 0||e.state==="unavailable"||e.state==="unknown";function ne(e,n=""){let t=/^°[CF]$/.test(n)?"\xB0":n;return a`${e}${t===""?f:a`<small class=${/^[%°]/.test(t)?"":"u"}>${t}</small>`}`}var ie=w`
  :host { display: block; position: absolute; inset: 0; pointer-events: none; }
  * { box-sizing: border-box; }
  .root { position: absolute; left: 0; top: 0; transform-origin: 0 0; font-feature-settings: "tnum"; -webkit-font-smoothing: antialiased; line-height: normal; text-align: left; color: #fff; letter-spacing: normal; }
  /* Made-up values in a real home: faint, with the word over them. */
  .root.made > .tile { opacity: .45; }
  .ex { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 9; padding: 4px 10px; border-radius: 99px; background: #000c; color: #fff; font-size: 13px; font-weight: 600; white-space: nowrap; }
  .root.wx > .ex { padding: 2px 8px; font-size: 11px; }
  .ic { display: block; flex: none; }
  /* The provider paints a glyph white: here it has the color of the words. */
  .ic * { fill: currentColor; }
  .tile {
    position: absolute; inset: 0; overflow: hidden; border-radius: var(--r, 22px); color: #fff;
    background: linear-gradient(155deg, rgba(255, 255, 255, .155), rgba(255, 255, 255, .07));
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .09), inset 0 1px 0 rgba(255, 255, 255, .13);
  }
  .wx .tile, .solid .tile { background: linear-gradient(155deg, #35353b, #212125); }
  .tile.clear { background: none !important; box-shadow: none !important; overflow: visible; }
  .tile.round { border-radius: 999px; }
  .tile.gone { opacity: .6; }
  .pad { position: absolute; inset: 0; padding: 14px; display: flex; flex-direction: column; }
  .wx .pad { padding: 9px 10px; }
  .row { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .wx .row { gap: 7px; }
  .col { display: flex; flex-direction: column; min-width: 0; }
  .sp { flex: 1; min-width: 0; }
  .end { margin-top: auto; }
  .nm { font-size: 14.5px; line-height: 1.2; font-weight: 600; letter-spacing: -.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { font-size: 12.5px; line-height: 1.28; font-weight: 500; color: #ffffffa8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .val { font-size: 25px; line-height: 1.05; font-weight: 600; letter-spacing: -.025em; white-space: nowrap; }
  .val small { font-size: .58em; font-weight: 600; letter-spacing: 0; opacity: .75; margin-left: 1px; }
  small.u { margin-left: 3px !important; }
  .big { font-size: 44px; line-height: 1; font-weight: 600; letter-spacing: -.04em; white-space: nowrap; }
  .big small { font-size: .5em; letter-spacing: 0; opacity: .75; }
  .wx .nm { font-size: 13px; }
  .wx .sub { font-size: 11.5px; }
  .wx .val { font-size: 20px; }
  .wx .big { font-size: 33px; }
  .ink { text-shadow: 0 1px 3px #0007; }
  .well { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; flex: none; background: color-mix(in srgb, var(--c, #fff) 24%, #ffffff0d); color: color-mix(in srgb, var(--c, #fff) 78%, #fff); }
  .well.on { background: var(--c); color: #fff; }
  .wx .well { width: 29px; height: 29px; }
  .btn { height: 40px; min-width: 40px; border-radius: 20px; display: grid; place-items: center; flex: none; background: #ffffff24; font-size: 13.5px; font-weight: 600; }
  .wx .btn { height: 34px; min-width: 34px; font-size: 12px; }
  .btn.w { background: #fff; color: #111; }
  .btn.c { background: var(--c); color: #fff; }
  .chip { height: 32px; padding: 0 13px; border-radius: 16px; display: inline-flex; align-items: center; gap: 6px; flex: none; background: #ffffff1f; font-size: 13px; font-weight: 600; color: #ffffffd0; white-space: nowrap; }
  .chip.on { background: var(--c); color: #fff; }
  .wx .chip { height: 28px; padding: 0 10px; font-size: 12px; }
  .fill { position: absolute; left: 0; right: 0; bottom: 0; height: var(--v); background: linear-gradient(color-mix(in srgb, var(--c) 94%, #fff), color-mix(in srgb, var(--c) 62%, #000)); }
  .fill.side { top: 0; right: auto; height: auto; width: var(--v); background: linear-gradient(90deg, color-mix(in srgb, var(--c) 58%, #000), color-mix(in srgb, var(--c) 92%, #fff)); }
  .grip { position: absolute; left: 50%; top: 7px; width: 34px; height: 4px; margin-left: -17px; border-radius: 2px; background: #ffffffd9; box-shadow: 0 1px 2px #0005; }
  .fill.side .grip { left: auto; right: 7px; top: 50%; width: 4px; height: 26px; margin: -13px 0 0; }
  .fill.low .grip { top: -10px; }
  .wx .grip { width: 22px; height: 3px; margin-left: -11px; top: 5px; }
  .wx .fill.low .grip { top: -7px; }
  .rail { position: absolute; left: 16px; right: 16px; bottom: 9px; height: 4px; border-radius: 2px; background: var(--rail, #ffffff38); box-shadow: 0 0 0 .5px #0003; }
  .rail i { position: absolute; top: 50%; left: var(--x); width: 10px; height: 10px; margin: -5px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px #0009; }
  .wx .rail { left: 13px; right: 13px; bottom: 6px; height: 3px; }
  .wx .rail i { width: 8px; height: 8px; margin: -4px; }
  .lvt { position: absolute; left: 0; right: 0; bottom: 0; height: var(--v); background: var(--mix, var(--c)); opacity: .26; -webkit-mask: linear-gradient(transparent, #000 22px); mask: linear-gradient(transparent, #000 22px); }
  .lvg { position: absolute; z-index: 2; right: 10px; top: 11px; bottom: 11px; width: 4px; border-radius: 2px; background: #ffffff2e; overflow: hidden; }
  .wx .lvg { right: 8px; top: 9px; bottom: 9px; width: 3px; }
  .lvg i { position: absolute; left: 0; right: 0; bottom: 0; height: var(--v); border-radius: 2px; background: #fff; }
  .tile:has(> .lvg) > .pad.r { padding-right: 27px; }
  .wx .tile:has(> .lvg) > .pad.r { padding-right: 20px; }
  .tile:has(> .lvg) > .rail { right: 28px; }
  .wx .tile:has(> .lvg) > .rail { right: 21px; }
  /* A small picture of a page, and a person who asked for less motion. */
  .calm *, .calm *::before, .calm *::after { animation: none !important; }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
  /* A face with no drawing of its own yet. */
  .k-plain .pad.r { flex-direction: row; align-items: center; gap: 10px; padding: 0 12px; }
  .wx .k-plain .pad.r { gap: 7px; padding: 0 9px; }
  .k-plain .pad.r .val { font-size: 19px; }
  .wx .k-plain .pad.r .val { font-size: 15px; }
`;var A=/[ijlIftr.,:;'!|()\s]/,O=/[mwMW@%\u2026]/,W=/[A-Z0-9&]/,C=1.06,I=e=>A.test(e)?.33:O.test(e)?.88:W.test(e)?.69:.58,d=(e,n)=>[...e].reduce((t,i)=>t+I(i),0)*n*C,E=(e,n,t,i=7)=>l(Math.floor(n/Math.max(1,d(e,1))*10)/10,i,t);function j(e,n,t){if(d(e,t)<=n)return e;let i=e.split(/\s+/);for(;i.length>1;){i.pop();let r=`${i.join(" ").replace(/[\s,.:;(&-]+$/,"")}\u2026`;if(d(r,t)<=n)return r}return i[0]}function pe(e,n,t,i,r=""){let o=j(n,t,10.5),s=E(o,t,i);return a`<div class=${e} style=${`${s<i?`font-size:${s}px;`:""}${r}`}>${o}</div>`}function fe(e,n,t,i,r=t){let o=E(e,n,t,6),s=e.split(/\s+/);if(o>=i||s.length<2)return{lines:[e],size:o};let b=c=>Math.max(...c.map(p=>d(p,1))),v=s.slice(1).map((c,p)=>[s.slice(0,p+1).join(" "),s.slice(p+1).join(" ")]).sort((c,p)=>b(c)-b(p))[0];return{lines:v,size:l(Math.floor(n/b(v)*10)/10,6,r)}}var H=(e,n,...t)=>t.find(i=>d(i,n)<=e)??t[t.length-1];function de(e,n,t,i){let r=e.replace(i," ").replace(/\s+/g," ").trim();return H(n,t,e,...r===""?[]:[r])}var u=class extends R{constructor(n){if(super(n),this.it=f,n.type!==$.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(n){if(n===f||n==null)return this._t=void 0,this.it=n;if(n===L)return n;if(typeof n!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(n===this.it)return this._t;this.it=n;let t=[n];return t.raw=t,this._t={_$litType$:this.constructor.resultType,strings:t,values:[]}}};u.directiveName="unsafeHTML",u.resultType=1;var M=k(u);var Te=e=>a`${M(e)}`,N=new Intl.DateTimeFormat(void 0,{hour:"numeric",minute:"2-digit"}),P=new Intl.DateTimeFormat(void 0,{hour:"numeric"}),B=e=>N.format(e).replace(/\s/g," ");function Ee(e,n=!1){let t=(Math.round(e*60)%1440+1440)%1440,i=new Date(2026,0,5,Math.floor(t/60),t%60);return(t%60!==0||n?N:P).format(i).replace(/\s/g," ")}var Me=(e=new Date)=>e.getHours()+e.getMinutes()/60;function Ne(e,n=Date.now()){let t=Date.parse(e?.last_changed??"");return Number.isFinite(t)?Math.max(0,(n-t)/6e4):void 0}function De(e){if(e<1)return"now";if(e<60)return`${Math.floor(e)} min`;if(e<1440)return`${Math.floor(e/60)} h`;let n=Math.floor(e/1440);return n===1?"a day":`${n} days`}function Se(e,n=new Date,t=!1){let i=new Date(e?.last_changed??"");if(!Number.isFinite(i.getTime()))return;let r=(n.getTime()-i.getTime())/864e5;return r<.75||i.toDateString()===n.toDateString()?B(i):i.toLocaleDateString(void 0,r<6?{weekday:t?"short":"long"}:{month:"short",day:"numeric"})}var _e=(e,n=1)=>String(Number(e.toFixed(n))),Fe=e=>Math.min(3,(String(e).split(".")[1]??"").length);function ze(e){let n=0;for(let t of e)n=n*31+t.charCodeAt(0)|0;return Math.abs(n)}var Ae=e=>e.length<2?e[0]??"":`${e.slice(0,-1).join(", ")} and ${e.at(-1)}`;function Oe(e,n){let t=e?.attributes?.[n];return Array.isArray(t)?t.filter(i=>typeof i=="string"):[]}function We(e,n){let t=e?.attributes?.[n];return typeof t=="string"&&t.trim()!==""?t.trim():void 0}function Ce(e,n=Date.now()){let t=(e?.state??"").trim(),i=Number(t);if(t!==""&&Number.isFinite(i))return Math.max(0,i*({ms:16666666666666667e-21,s:.016666666666666666,h:60,d:1440}[String(e?.attributes?.unit_of_measurement??"min").trim()]??1));let r=/^(\d+):(\d{2})(?::(\d{2}))?$/.exec(t);if(r!==null)return Number(r[1])*60+Number(r[2])+Number(r[3]??0)/60;let o=/^\d{4}-/.test(t)?Date.parse(t):NaN;return Number.isFinite(o)?Math.max(0,(o-n)/6e4):void 0}var Ie=e=>`${e?.entity_id??""} ${typeof e?.attributes?.friendly_name=="string"?e.attributes.friendly_name:""}`.toLowerCase().replace(/_/g," "),je=e=>`url("${e.replace(/["\\\n\r]/g,encodeURIComponent)}")`;function He(e){let n=e?.attributes?.entity_picture;return typeof n=="string"&&n.trim()!==""?n.trim():void 0}export{D as a,S as b,U as c,G as d,l as e,K as f,Y as g,Z as h,q as i,J as j,F as k,T as l,Q as m,X as n,ee as o,te as p,ne as q,ie as r,d as s,E as t,j as u,pe as v,fe as w,H as x,de as y,u as z,Te as A,B,Ee as C,Me as D,Ne as E,De as F,Se as G,_e as H,Fe as I,ze as J,Ae as K,Oe as L,We as M,Ce as N,Ie as O,je as P,He as Q};
