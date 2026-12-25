import{a as h,b,c as v}from"./stacks-chunk-MK36K5LQ.js";import{b as c,f as a,g as m,h as x,i as s}from"./stacks-chunk-GHN5HH5K.js";function M(e,t,i,n,r){return{watch:e,w:t,h:i,cols:n,rows:r,tall:i>t*1.15,wide:t>i*1.7,low:i<(e?62:84)}}var g=(e,t,i)=>Math.max(t,Math.min(i,e));function D(e,t,i){let r=e?.render(t,i,"#FFFFFF")??m`<circle cx=${i/2} cy=${i/2} r=${i/5} fill="currentColor" fill-opacity=".6" />`;return a`<svg class="ic" width=${i} height=${i} viewBox=${`0 0 ${i} ${i}`} aria-hidden="true">${r}</svg>`}var k=0,_=e=>`${e}-${++k}`,F=a`<i class="grip"></i>`;function S(e,t){return a`<div class="rail" style=${`--x:${(g(e,0,1)*100).toFixed(1)}%${t===void 0?"":`;--rail:${t}`}`}><i></i></div>`}function z(e){return a`<div class="lvt" style=${`--v:${e}%`}></div><i class="lvg" style=${`--v:${e}%`}><i></i></i>`}var d=[[2200,255,140,43],[2700,255,166,64],[3200,255,188,99],[4e3,250,212,150],[5e3,214,221,232],[6500,150,190,255]];function $(e){let t=0;for(;t<d.length-2&&e>d[t+1][0];)t++;let i=d[t],n=d[t+1],r=g((e-i[0])/(n[0]-i[0]),0,1),o=p=>Math.round(i[p]+(n[p]-i[p])*r);return[o(1),o(2),o(3)]}var w=e=>`rgb(${e.map(Math.round).join(",")})`,f=e=>e/255<=.03928?e/255/12.92:((e/255+.055)/1.055)**2.4,T=e=>1.05/(.2126*f(e[0])+.7152*f(e[1])+.0722*f(e[2])+.05);function O(e,t=2.7){let i=(e[0]+e[1]+e[2])/3,n=e.map(o=>g(i+(o-i)*1.25,0,255)),r=1;for(;T(n.map(o=>o*r))<t&&r>.2;)r-=.02;return w(n.map(o=>o*r))}var C=`linear-gradient(90deg,${[2200,2700,3400,4300,5200,6500].map(e=>w($(e))).join(",")})`;function A(e,t){let i=t===void 0?e?.state:e?.attributes?.[t],n=typeof i=="number"?i:typeof i=="string"&&i.trim()!==""?Number(i):NaN;return Number.isFinite(n)?n:void 0}var H=e=>e?.state===void 0||e.state==="unavailable"||e.state==="unknown";function I(e,t=""){let i=/^°[CF]$/.test(t)?"\xB0":t;return a`${e}${i===""?s:a`<small class=${/^[%°]/.test(i)?"":"u"}>${i}</small>`}`}var W=c`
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
`;var l=class extends v{constructor(t){if(super(t),this.it=s,t.type!==h.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(t){if(t===s||t==null)return this._t=void 0,this.it=t;if(t===x)return t;if(typeof t!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(t===this.it)return this._t;this.it=t;let i=[t];return i.raw=i,this._t={_$litType$:this.constructor.resultType,strings:i,values:[]}}};l.directiveName="unsafeHTML",l.resultType=1;var y=b(l);var X=e=>a`${y(e)}`,L=new Intl.DateTimeFormat(void 0,{hour:"numeric",minute:"2-digit"}),R=new Intl.DateTimeFormat(void 0,{hour:"numeric"}),E=e=>L.format(e).replace(/\s/g," ");function Z(e,t=!1){let i=(Math.round(e*60)%1440+1440)%1440,n=new Date(2026,0,5,Math.floor(i/60),i%60);return(i%60!==0||t?L:R).format(n).replace(/\s/g," ")}var ee=(e=new Date)=>e.getHours()+e.getMinutes()/60;function te(e,t=Date.now()){let i=Date.parse(e?.last_changed??"");return Number.isFinite(i)?Math.max(0,(t-i)/6e4):void 0}function ie(e){if(e<1)return"now";if(e<60)return`${Math.floor(e)} min`;if(e<1440)return`${Math.floor(e/60)} h`;let t=Math.floor(e/1440);return t===1?"a day":`${t} days`}function ne(e,t=new Date,i=!1){let n=new Date(e?.last_changed??"");if(!Number.isFinite(n.getTime()))return;let r=(t.getTime()-n.getTime())/864e5;return r<.75||n.toDateString()===t.toDateString()?E(n):n.toLocaleDateString(void 0,r<6?{weekday:i?"short":"long"}:{month:"short",day:"numeric"})}var re=(e,t=1)=>String(Number(e.toFixed(t))),oe=e=>Math.min(3,(String(e).split(".")[1]??"").length);function ae(e){let t=0;for(let i of e)t=t*31+i.charCodeAt(0)|0;return Math.abs(t)}var se=e=>e.length<2?e[0]??"":`${e.slice(0,-1).join(", ")} and ${e.at(-1)}`;function le(e,t){let i=e?.attributes?.[t];return Array.isArray(i)?i.filter(n=>typeof n=="string"):[]}function pe(e,t){let i=e?.attributes?.[t];return typeof i=="string"&&i.trim()!==""?i.trim():void 0}function de(e,t=Date.now()){let i=(e?.state??"").trim(),n=Number(i);if(i!==""&&Number.isFinite(n))return Math.max(0,n*({ms:16666666666666667e-21,s:.016666666666666666,h:60,d:1440}[String(e?.attributes?.unit_of_measurement??"min").trim()]??1));let r=/^(\d+):(\d{2})(?::(\d{2}))?$/.exec(i);if(r!==null)return Number(r[1])*60+Number(r[2])+Number(r[3]??0)/60;let o=/^\d{4}-/.test(i)?Date.parse(i):NaN;return Number.isFinite(o)?Math.max(0,(o-t)/6e4):void 0}var fe=e=>`${e?.entity_id??""} ${typeof e?.attributes?.friendly_name=="string"?e.attributes.friendly_name:""}`.toLowerCase().replace(/_/g," "),ue=e=>`url("${e.replace(/["\\\n\r]/g,encodeURIComponent)}")`;function ge(e){let t=e?.attributes?.entity_picture;return typeof t=="string"&&t.trim()!==""?t.trim():void 0}export{M as a,g as b,D as c,_ as d,F as e,S as f,z as g,$ as h,w as i,O as j,C as k,A as l,H as m,I as n,W as o,l as p,X as q,E as r,Z as s,ee as t,te as u,ie as v,ne as w,re as x,oe as y,ae as z,se as A,le as B,pe as C,de as D,fe as E,ue as F,ge as G};
