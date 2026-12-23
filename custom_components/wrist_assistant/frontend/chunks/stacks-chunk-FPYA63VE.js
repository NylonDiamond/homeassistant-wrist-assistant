import{Ba as v}from"./stacks-chunk-RIKLFVZK.js";import{Vc as d,ic as u,pc as g,yc as p,zc as l}from"./stacks-chunk-U3HBQY7J.js";import{b as S,f as T}from"./stacks-chunk-LCNNL3CX.js";var I=.145,A=.045,M=.018,H=.05;function E(e,t){let o=e*t;return{radius:Math.round(o*I),bezel:Math.round(o*A),rim:Math.max(2,Math.round(o*M)),crown:Math.round(o*H)}}function B(e,t,o,r){let n=e.round===!0,a=E(e.width,t),i=[`--wf-radius:${n?Math.round(e.width*t/2):a.radius}px`,`--wf-bezel:${a.bezel}px`,`--wf-rim:${a.rim}px`,`--wf-crown:${a.crown}px`];if(n){let w=e.width*t+a.bezel*2,s=h=>`${Math.round(w*h*100)/100}px`;i.push(`--wf-crown-top:${s(.42)}`,`--wf-crown-h:${s(.16)}`,`--wf-button-top:${s(.66)}`,`--wf-button-h:${s(.1)}`)}else if(e.height!==void 0&&e.height>0){let w=e.height*t+a.bezel*2,s=h=>`${Math.round(w*h*100)/100}px`;i.push(`--wf-crown-top:${s(.19)}`,`--wf-crown-h:${s(.16)}`,`--wf-button-top:${s(.42)}`,`--wf-button-h:${s(.22)}`)}return n?T`<div class="wa-watch round" aria-label=${r??"Watch"} style=${i.join(";")}>${o}</div>`:T`<div class="wa-watch" aria-label=${r??"Watch"} style=${i.join(";")}>${o}</div>`}var U=S`
  .wa-watch {
    position: relative;
    display: inline-block;
    flex: none;
    box-sizing: content-box;
    padding: var(--wf-bezel, 9px);
    /* The rim is drawn outside the box (a shadow), so the margins keep room
       for it, and on the right for the crown as well. */
    margin: var(--wf-rim, 3px) calc(var(--wf-rim, 3px) + var(--wf-crown, 10px)) var(--wf-rim, 3px) var(--wf-rim, 3px);
    border-radius: calc(var(--wf-radius, 28px) + var(--wf-bezel, 9px));
    /* The glass: black, with a faint sheen from the top left. */
    background:
      linear-gradient(160deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0) 40%),
      #07080c;
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.04),
      0 0 0 var(--wf-rim, 3px) var(--wa-art-case, #2b2f3d),
      0 0 0 calc(var(--wf-rim, 3px) + 1px) rgba(255, 255, 255, 0.1),
      0 14px 34px rgba(0, 0, 0, 0.4);
  }
  .wa-watch::before,
  .wa-watch::after {
    content: "";
    position: absolute;
    left: calc(100% + var(--wf-rim, 3px));
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0) 50%, rgba(0, 0, 0, 0.25)),
      var(--wa-art-case, #2b2f3d);
    box-shadow: inset -1px 0 0 rgba(0, 0, 0, 0.3), inset 0 0 0 1px rgba(255, 255, 255, 0.08);
    pointer-events: none;
  }
  /* Digital Crown: a fifth of the way down, a sixth of the case tall. */
  .wa-watch::before {
    top: var(--wf-crown-top, 19%);
    width: var(--wf-crown, 10px);
    height: var(--wf-crown-h, 16%);
    border-radius: 0 calc(var(--wf-crown, 10px) * 0.45) calc(var(--wf-crown, 10px) * 0.45) 0;
  }
  /* Side button: below the crown, thinner and longer. */
  .wa-watch::after {
    top: var(--wf-button-top, 42%);
    width: calc(var(--wf-crown, 10px) * 0.55);
    height: var(--wf-button-h, 22%);
    border-radius: 0 calc(var(--wf-crown, 10px) * 0.3) calc(var(--wf-crown, 10px) * 0.3) 0;
  }
  .wa-watch > * {
    border-radius: var(--wf-radius, 28px);
    box-shadow: none;
  }
  /* A round Wear OS screen: the screen is clipped to its circle, so a tile in
     a corner shows as the watch shows it, cut by the round glass. */
  .wa-watch.round > * { overflow: hidden; }
`;var k=.25,m=30,O=22,Q=6;function V(e,t){return(t==="iphone"?e.fitToScreen:e.watchFitToScreen)===!0}function X(e){return e==="iphone"?m:O}var C=.6,L=.4,z=4,W=.5;function _(e,t){return e===0?0:t*(C+(e-1)*L)}function y(e){let t=[],o=r=>{for(;t.length<r;)t.push("empty")};for(let r of g(e)){let n=d(r),a=l(p(r));if(o(n.row+n.rowSpan),a!=="spacer")for(let c=n.row;c<n.row+n.rowSpan;c+=1)t[c]!=="header"&&(t[c]=a==="divider"?"header":"tile")}return t}function D(e,t,o,r,n,a=u,c=m){if(e.length===0||r<=0||n<=0)return;let i=b=>e.filter(P=>P===b).length,w=i("tile"),s=i("empty"),h=n-(i("header")*r+(e.length-1)*a-_(o,r));if(r*(w+s)<=h)return;let x=r*k,R=x,f=r;if(s>0&&(h-r*w)/s>=x)R=(h-r*w)/s;else if(w===0||(f=Math.floor((h-x*s)/w/W)*W,f<=0)||t!==void 0&&f*t+a*(t-1)<c)return;return{heights:e.map(b=>b==="empty"?R:b==="tile"?f:r),tileRow:f}}function $(e,t,o,r=m){let n=g(e).map(i=>({g:d(i),kind:l(p(i))})),a=n.filter(i=>i.kind!=="spacer"&&i.kind!=="divider").map(i=>i.g.rowSpan),c=new Set(n.filter(i=>i.kind==="divider").map(i=>i.g.row)).size;return D(y(e),a.length===0?void 0:Math.min(...a),c,t,o,u,r)}function F(e,t,o=u){let r=0;for(let n=0;n<t;n+=1)r+=(e.heights[n]??e.tileRow)+o;return r}function K(e,t,o=u){return Math.max(1,Math.round((e+o)/(t+o)))}function G(e,t){return t<e&&t<z}function N(e,t,o,r=u){let n=d(e),a=l(p(e));if(a==="spacer"||a==="divider"||t>=o*n.rowSpan+r*(n.rowSpan-1)-.01)return e;let c=K(t,o,r),i={...e,rowSpan:c,fittedCellHeight:t};return G(n.rowSpan,c)&&v(e.arrange)?.flow===void 0&&delete i.arrange,i}function q(e,t,o=!1){let r=e.unit+e.spacing,n=e.tiles.map(a=>{let c=d(a.tile),i=c.row*r-a.y,w=F(t,c.row,e.spacing),s=F(t,c.row+c.rowSpan,e.spacing)-w-e.spacing;return{...a,y:w-i,height:s,tile:o?a.tile:N(a.tile,s,e.unit,e.spacing)}});return{...e,tiles:n}}function ee(e,t,o,r=m){let n=$(t,e.unit,o,r);return n===void 0?e:{...q(e,n),contentHeight:o,height:e.screen.height}}function te(e,t,o,r=m){let n=$(e,t,o,r);if(n!==void 0)return n.tileRow>=t?{kind:"empty-rows"}:{kind:"squashed",share:n.tileRow/t};let a=g(e).filter(s=>l(p(s))==="divider"),c=new Set(a.map(s=>d(s).row)).size,i=y(e).length;return i*t+Math.max(0,i-1)*u-_(c,t)<=o?{kind:"fits"}:{kind:"scrolls"}}function re(e,t="iPhone"){switch(e.kind){case"fits":return`This page already fits this ${t}'s screen.`;case"empty-rows":return"Fits: only its empty rows get shorter.";case"squashed":return`Fits: its rows are ${Math.round(e.share*100)}% of their normal height.`;case"scrolls":return`Too tall for this ${t}'s screen, so this page scrolls as normal. Remove some rows to fit it.`}}function ne(e,t="iPhone"){let[o,r]=e==="iphone"?[t,"watch"]:["watch",t];return`This page fits the ${o}'s screen, so this tile draws short there. Custom layouts show on the ${r} and on taller tiles.`}export{A as a,M as b,H as c,B as d,U as e,Q as f,V as g,X as h,z as i,$ as j,F as k,N as l,q as m,ee as n,te as o,re as p,ne as q};
