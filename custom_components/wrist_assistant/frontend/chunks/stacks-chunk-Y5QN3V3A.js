import{a as zi,c as Ui,d as ne,h as Vi,j as Bi,k as Tt}from"./stacks-chunk-IGVA7JPX.js";import{v as ji}from"./stacks-chunk-QWSQBEQC.js";import{D as Ji}from"./stacks-chunk-5DTXY53C.js";import{d as hi}from"./stacks-chunk-B4EFSKTR.js";import{Aa as _i,Ha as St,Ia as Ne,Ja as Ki,La as _e,bb as Hi,cb as Fi,db as qi,w as Mi,za as Ni}from"./stacks-chunk-5LZJH27N.js";import{a as Ti,b as We,l as Ee,m as Ai,o as Li}from"./stacks-chunk-7ZC43CC7.js";import{Fa as yi,Ga as wi,Ka as vi,Na as bi,Oa as ki,Pa as xi,S as fi,Ta as Pi,W as mi,a as Re,h as gi}from"./stacks-chunk-NOOCRCG4.js";import{A as bt,C as kt,Fd as xt,Pj as Ei,Xh as Pt,Yh as Ci,cj as $t,ej as Di,fi as Oi,gj as Me,hj as Ri,ij as Wi,mh as Ii}from"./stacks-chunk-B2NIV2WQ.js";import{r as At,u as Gi}from"./stacks-chunk-6XHUEPCO.js";import{e as $i,g as Si}from"./stacks-chunk-AT2TGJRQ.js";import{Ia as Yi,_a as Qi}from"./stacks-chunk-7ZGHBYA7.js";import{Bb as Ie,Cb as ct,Db as lt,Eb as zn,Fb as Un,Hb as pt,Ib as Vn,Jb as Bn,Nb as ut,d as te,lb as dt,mb as $,yb as Ae,zb as Le}from"./stacks-chunk-L767MGN3.js";import{d as pi,e as ui,q as vt}from"./stacks-chunk-ST5KHZCE.js";import{k as qn}from"./stacks-chunk-WRHQS7CB.js";import{a as G,j as jn}from"./stacks-chunk-XEJMJQGE.js";import{b as E,c as oe}from"./stacks-chunk-UK2AYF3U.js";import{b as Hn,c as Fn}from"./stacks-chunk-6QEXT6TI.js";import{Lh as v,hg as Se,mg as _n,ng as Kn,pf as an,qf as sn,wg as H,xg as Te}from"./stacks-chunk-2IEAZUQO.js";import{X as y,aa as Yn,da as Qn,ea as Jn,ga as ht,la as Xn,va as Ce}from"./stacks-chunk-C5FYOYGU.js";import{d as R,f as Gn,g as F}from"./stacks-chunk-XBM3LZPB.js";import{A as q,B as mt,D as yt,E as Oe,L as ni,M as ii,N as oi,O as ai,S as si,T as ri,U as di,aa as Y,b as gt,ba as wt,ca as ci,da as De,i as Zn,ja as li,k as ei,m as ti,o as de,u as ft,z as ce}from"./stacks-chunk-JZOC7H3F.js";import{Ai as Mn,B as rn,Bc as I,Bi as Nn,Cc as A,Da as it,Dc as pn,Dh as $e,Ec as at,G as nt,Gd as B,H as dn,Hc as un,Hh as bn,Ih as kn,Jh as xn,Kd as yn,Mh as Pn,Nh as $n,Oc as be,Oh as Sn,Pc as hn,Ph as Tn,Qh as An,Rc as gn,Rh as Ln,Sh as re,Th as In,Uc as ke,Xc as fn,Xd as wn,Yc as mn,Zc as xe,Zd as vn,_d as st,aa as cn,bd as se,cd as Pe,ci as Cn,di as On,fi as Dn,gi as Rn,l as V,oi as Wn,pc as C,qc as ln,rc as ae,sc as D,tc as ot,uc as ve,yi as En,zi as rt}from"./stacks-chunk-XCQE5EZR.js";import{b as T,f as l,g as nn,h as tt,i as h,l as on}from"./stacks-chunk-LCNNL3CX.js";import{a as L}from"./stacks-chunk-DQGJDYAS.js";var j=17;function Lt(t,e,n){let i=e===void 0?void 0:t?.render(e,j,"#ffffff");return l`<span class="at-chip" style=${`--k:${mn(fn(n),"#8E8E93")}`}>
    <svg width=${j} height=${j} viewBox=${`0 0 ${j} ${j}`} aria-hidden="true">${i??nn`<circle cx=${j/2} cy=${j/2} r=${j/5} fill="#ffffff" />`}</svg>
  </span>`}function Xi(t,e,n,i){let o=Ae(Ie({states:e},n),i);return Lt(t,o.icon,o.color)}var Zi=T`
  .at-chip {
    flex: none; width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--k, #8E8E93) 62%, #17191d);
  }
  .at-chip > svg { width: 17px; height: 17px; display: block; }
`;var sa={},eo=Hn(class extends Fn{constructor(){super(...arguments),this.ot=sa}render(t,e){return e()}update(t,[e,n]){if(Array.isArray(e)){if(Array.isArray(this.ot)&&this.ot.length===e.length&&e.every((i,o)=>i===this.ot[o]))return tt}else if(this.ot===e)return tt;return this.ot=Array.isArray(e)?Array.from(e):e,this.render(e,n)}});function ra(t,e){return t.name.localeCompare(e.name)}function da(t){let{hass:e,onPage:n,hidden:i}=t,o={},a=new Map,s=0;for(let[g,f]of Object.entries(e.states??{})){if(f===void 0)continue;let w=Le(g);if(w===void 0){s+=1;continue}i?.has(g)===!0&&!n.has(g)||(a.set(g,hn(w.domain)),o[g]=f)}let r=ki(e),d=g=>({...g,kind:a.get(g.entityId)??""}),c=bi(o,void 0,r).map(d),p=new Map;for(let g of c)p.set(g.kind,(p.get(g.kind)??0)+1);let u=[...p].map(([g,f])=>({name:g,count:f})).sort(ra);return{candidates:c,kinds:u,leftOut:s}}function Ys(t,e,n,i){let o=n===""?t:t.filter(a=>a.kind===n);return xi(o,e,Number.POSITIVE_INFINITY,i===void 0?void 0:a=>a.area===i)}var to=class{constructor(){this.ids=[];this.names=[];this.registries=[];this.shownKey=""}poolFor(e){let{hass:n}=e,i=[],o=[];for(let d in n.states)i.push(d),o.push(n.states[d]?.attributes?.friendly_name);let a=[n.entities,n.devices,n.areas],s=[...e.onPage].filter(d=>e.hidden?.has(d)===!0).sort().join(`
`);return this.pool!==void 0&&s===this.shownKey&&e.hidden===this.hidden&&It(i,this.ids)&&It(o,this.names)&&It(a,this.registries)||(this.pool=da(e),this.ids=i,this.names=o,this.registries=a,this.shownKey=s,this.hidden=e.hidden),this.pool}};function It(t,e){if(t.length!==e.length)return!1;for(let n=0;n<t.length;n+=1)if(t[n]!==e[n])return!1;return!0}var He=60;function Qs(t,e,n){let i=Math.max(e,He),o=n>=0?Math.ceil((n+1)/He)*He:0;return Math.min(t,Math.max(i,o))}function ca(t,e,n){return n===0?-1:Math.max(0,Math.min(n-1,t+e))}function oo(t,e,n){if(n.length===0)return-1;let i=n[e];if(i===void 0)return 0;if(t==="ArrowLeft"||t==="ArrowRight")return ca(e,t==="ArrowLeft"?-1:1,n.length);let o=t==="ArrowDown",a=p=>o?p>i.top+1:p<i.top-1,s=n.map((p,u)=>({b:p,i:u})).filter(({b:p})=>a(p.top));if(s.length===0)return e;let r=s.reduce((p,u)=>o?Math.min(p,u.b.top):Math.max(p,u.b.top),o?1/0:-1/0),d=p=>p.left+p.width/2,c=p=>Math.abs(d(p)-d(i));return s.filter(({b:p})=>Math.abs(p.top-r)<=1).reduce((p,u)=>c(u.b)<c(p.b)?u:p).i}function Js(t,e){return t.findIndex(n=>!e.has(n.entityId))}var Xs={label:la("designer"),hint:"Draw the tile yourself in the complication editor: values, gauges, charts, lists and taps"};function la(t){return at[t]??t}var O=t=>at[t]??t,no=t=>Ae({entityId:t},void 0).icon,Zs=[{key:"musicHub",label:O("music_hub"),chip:"Media",icon:$.musicHub.add.icon,hint:"Now playing, on your Music Assistant speakers",done:`Added a ${O("music_hub")} tile.`},{key:"template",label:O("template"),chip:"Others",icon:$.template.add.icon,hint:"Shows text from a Home Assistant template",done:`Added a ${O("template")} tile.`},{key:"assist",label:O("assist"),chip:"Others",icon:no(ct),hint:"Ask Home Assistant's Assist by voice",done:`Added an ${O("assist")} tile.`},{key:"speak",label:O("speak_message"),chip:"Others",icon:no(lt),hint:"Says a message out loud on your speakers",done:`Added a ${O("speak_message")} tile. Pick its speakers in the tile's settings before saving.`},{key:"pointControl",label:O("point_control"),chip:"Others",icon:$.pointControl.add.icon,hint:"Aim at a device to control it",done:`Added a ${O("point_control")} tile.`},{key:"leaving",label:$.house.add.leaving.customLabel,chip:"Others",icon:$.house.add.leaving.icon,hint:"Turns off lights, fans and players, with Undo",done:`Added the ${$.house.add.leaving.customLabel} tile.`},{key:"hush",label:$.house.add.hush.customLabel,chip:"Others",icon:$.house.add.hush.icon,hint:"Quiets the players, and plays them again",done:`Added the ${$.house.add.hush.customLabel} tile.`},{key:"lockup",label:$.house.add.lockup.customLabel,chip:"Others",icon:$.house.add.lockup.icon,hint:"Locks up and arms, after a look at what is open",done:`Added the ${$.house.add.lockup.customLabel} tile.`},{key:"check",label:$.house.add.check.customLabel,chip:"Others",icon:$.house.add.check.icon,hint:"Low batteries, offline devices, updates, backups",done:`Added the ${$.house.add.check.customLabel} tile.`}],er={spacer:{label:O("spacer"),icon:void 0,hint:"Empty space between tiles",also:"spacer"},header:{label:O("divider"),icon:void 0,hint:"A line across the page, with a title if you like"},pageLink:{label:O("page"),icon:dt.pageLink.icon,hint:"Goes to another page"},peekLink:{label:O("show_page"),icon:dt.peekLink.icon,hint:"Opens a page over this one for a quick look"},httpAction:{label:O("http_action"),icon:pt("httpAction").icon,hint:"Runs one of your HTTP actions"},statusPage:{label:O("status_page"),icon:pt("statusPage").icon,hint:"Opens one of your status pages"}};function tr(t){return t.startsWith("live:")?bn(t.slice(5)):void 0}var pa="Other tiles",nr={home:"The whole home",rooms:"Rooms",time:"Days and time",things:"Things you have",go:"Go somewhere",layout:"Layout",house:"House buttons",do:"Do something",show:"Show something"},io=[{key:"home",faces:["energy","usebar","daychart","still","alldoors","temps","heatrooms","speakers","map","batteries","updates","internet","guestwifi","routine"]},{key:"rooms",faces:["room","roomlights","scenes","shaderow","nursery"]},{key:"time",faces:["daysuntil","trashday","count","sunpath"]},{key:"things",faces:["car","camera","plants","pool","printer","packages","petfeeder","fourkeys","head"]}];function ua(){let t=$n().map(n=>n.id),e=new Set(io.flatMap(n=>n.faces));return io.map(({key:n,faces:i})=>({key:n,cards:[...i.filter(o=>t.includes(o)),...n==="things"?t.filter(o=>!e.has(o)):[]].map(o=>`live:${o}`)}))}var ir=[...ua(),{key:"go",cards:["pageLink","peekLink","statusPage"]},{key:"layout",cards:["spacer","header"]},{key:"house",cards:["leaving","hush","lockup","check"]},{key:"do",cards:["assist","speak","httpAction","pointControl"]},{key:"show",cards:["musicHub","template","homeMap","mapPage","designer"]}];function or(t,e,n){let i=t.trim().toLowerCase().split(/\s+/).filter(a=>a!=="");if(i.length===0)return!0;let o=`${e.label} ${e.hint} ${e.also??""} ${n}`.toLowerCase();return i.every(a=>o.includes(a))}function ar(t,e){return t<=0?"":e?"On the page":`${t} on the page`}var sr="On this page",rr="Added";function dr(t,e,n){let i=t.trim().toLowerCase();return i===""||!e.some(o=>o.toLowerCase().startsWith(i))?!1:!n.some(o=>o.name.toLowerCase().startsWith(i))}var cr=24,lr="addTile:maybe",pr={title:"Add a tile",back:"Page",backTitle:"Back to the page's settings",start:"Click a device to see its looks, or drag it onto the page",startTouch:"Tap a device to see its looks",pickLook:"pick a look",looksOpen:"looks open",addFirst:"Add it",takeOut:"Take it out again",undo:"Undo",done:"Done",devices:"Your devices",all:"Add all",add:"Add",cancel:"Cancel",suggested:"Suggested for this page",others:pa,othersLine:"Rooms, energy, links, house actions and more",whichRoom:"Which room is the tile for?",whichCar:"Which car is the tile for?",search:"Search your home",noKinds:"No tile of that name."};function ur(t,e){switch(t){case"template":case"pointControl":return{kind:t};case"musicHub":return{kind:"musicHub",players:Vn(e)};case"assist":return{kind:"entity",entityId:ct,picker:$.assist.add.picker};case"speak":return{kind:"entity",entityId:lt,picker:$.speak.add.picker};case"leaving":case"hush":case"lockup":case"check":return{kind:"entity",entityId:zn[t]}}}function hr(t,e){if(t==="musicHub"&&e===!1)return Bn}function gr(){return V("iPhone only","Phone only")}function fr(){return`Only the ${V("iPhone","phone")} draws these. A watch's page cannot have them.`}var Ke=t=>$.phoneTiles[t]?.add.icon,mr=[{key:"map",label:"Map",icon:Ke("map"),hint:"Shows people and places on a map",done:"Added a Map tile."},{key:"chart",label:"Chart",icon:Ke("chart"),hint:"Graphs a sensor's history",done:"Added a Chart tile."},{key:"textField",label:"Text field",icon:Ke("textField"),hint:"Sends typed text to a Home Assistant entity",done:"Added a Text field tile."},{key:"web",label:"Web card",icon:Ke("web"),hint:"Shows a web page",done:"Added a Web card tile."}];function yr(t){return{kind:t}}function wr(t,e){switch(t){case"onPage":return e?`${e} is already on this page.`:"That tile is already on this page.";case"smartPage":return"This page fills itself with tiles, so none can be added by hand.";case"mapPage":return"This is a map page: it holds its Home map tile alone, so no tiles can be added. Press Make it a normal page in its settings to add some.";case"systemPage":return"This page belongs to the app, so no tiles can be added to it.";case"noPage":return"This page is gone. It may have been deleted somewhere else.";case"badItems":return"The tiles on this page could not be read, so adding one would lose them."}}var vr="Not added: a tile is being moved. Try it again.",br="This screen is full, so it was not added.",kr="This screen has no room for all of them, so none were added.";function xr(t){return`Add ${t} tiles?`}function Pr(t){return t<=0?"":t===1?"1 tile added.":`${t} tiles added.`}function $r(t,e="watch"){if(t<=0)return;let n=it(e);return t===1?`1 entity is left out: the ${n} has no tile for its kind.`:`${t} entities are left out: the ${n} has no tile for their kind.`}function Sr(t,e=He){let n=Math.min(t,e);return n===t?`Show ${t} more`:`Show ${n} more (${t} left)`}function Tr(t,e,n,i="watch"){return n===0?`Home Assistant has no entity the ${it(i)} has a tile for.`:t.trim()!==""?e===""?"Nothing matches that search.":"Nothing of that kind matches the search.":e===""?"Nothing to add.":"There is nothing of that kind."}var Ct="Plain",ao=t=>`plain:${t}`;function ha(t){return{key:t.id,name:t.name,hint:t.for,control:$e,face:t}}function Er(t,e){if(xn(e))return{live:[],plain:[]};let n=Pn(bt(t,e),kt(t,e)).map(ha),i=Di({entityId:e},t.states).filter(s=>s.value!==$e),a=(i.length>0?i:n.length>0?[{value:$t,label:"Button"}]:[]).map(s=>({key:ao(s.value),name:s.label,hint:Mi(A(e),s.value),control:s.value}));return{live:n,plain:a}}function Mr(t,e){return t.tileControl===$e?Ln(t,e)?.id:ao(Me(t))}function ga(t,e,n,i,o){let a=ae(e).find(c=>B(c.id,n)),s=a===void 0?void 0:D(a).find(c=>B(c.id,i));if(s===void 0)return e;if(o.face===void 0)return Ri(e,n,i,o.control);let r=I(s),d=Cn(e,n,i,o.face.id,bt(t,r),kt(t,r));for(let[c,p]of Object.entries(An(s).with)){let u=In(o.face,c);if(u===void 0||p.every(f=>u.domains.includes(A(f))))continue;let g=p.filter(f=>u.domains.includes(A(f)));d=On(d,n,i,u,g.length===0?null:g)}return d}function Nr(t,e,n){let i=Number(n.colSpan)||1,o=Number(n.rowSpan)||1;if(t.face===void 0?Wi(t.control,i,o):Sn(t.face,e,i,o))return;let a=Fe(t,e,A(I(n)));return{id:String(n.id??""),cols:a.colSpan,rows:a.rowSpan}}function Fe(t,e,n){if(t.face!==void 0){let[i,o]=t.face.size[e].first;return{colSpan:i,rowSpan:o}}return We({id:"",kind:n,...t.control===$t?{}:{control:t.control}},e)}function _r(t,e,n,i){let o=typeof e.id=="string"&&e.id!==""?e.id:"T",a={pages:[{id:"P",items:[{...e,id:o}]}]};return{...D(ae(ga(t,a,"P",o,n))[0])[0],gridCol:0,gridRow:0,...Fe(n,i,A(I(e)))}}function Ot(t,e,n){let{colSpan:i,rowSpan:o}=Fe(t,e,n);return i>=o*1.9}function so(t,e,n){return e==="iphone"&&Fe(t,e,n).colSpan>9&&!Ot(t,e,n)}var fa=2.6;function ma(t,e,n){let i=t?.(e.page),o=i?.layout.tiles??[];if(i===void 0||o.length===0)return;let a=Math.min(...o.map(m=>m.x)),s=Math.min(...o.map(m=>m.y)),r=Math.max(...o.map(m=>m.x+m.width))-a,d=Math.max(...o.map(m=>m.y+m.height))-s;if(!(r>0&&d>0))return;let c=Math.min(n.width/r,n.height/d,fa),p={...i.input(c),kindOnly:!0},u=e.states??{},g=e.pages??[],f=e.templates??new Map,w=Object.keys(u),b=w.length===0&&f.size===0&&g.length===0?p:{...p,pages:[...p.pages,...g],states:{...p.states,...u},testedIds:new Set([...p.testedIds??[],...w]),templates:new Map([...p.templates??[],...f])},x=m=>Math.round(m*c*100)/100;return l`<span class="at-pic" style=${`width:${x(r)}px;height:${x(d)}px`}>${o.map(m=>l`<span
    class="at-pic-tile ${e.outline===!0&&m.tile.id===e.tile.id?"outline":""}"
    style=${`left:${x(m.x-a)}px;top:${x(m.y-s)}px;width:${x(m.width)}px;height:${x(m.height)}px`}>${Ei(m.tile,{width:m.width,height:m.height},b,i.layout.unit)}</span>`)}</span>`}var Dt={one:{width:112,height:92},wide:{width:244,height:92},big:{width:244,height:158}};function ya(t,e){return`${e.name}. ${e.hint}${t.role==="option"&&t.on(e)?" Added.":""}`}function wa(t,e,n){let i=t.on(e),o=so(e,t.device,t.kind),a=o||Ot(e,t.device,t.kind),s=t.events(e),r=t.role==="radio";return l`<button type="button" role=${t.role} id=${t.id?.(e)??h} data-look=${e.key}
    class="tl-card ${i?"on":""} ${a?"wide":""} ${o?"big":""} ${t.lit?.(e)===!0?"hl":""}" ?disabled=${t.disabled===!0}
    tabindex=${r&&n?"0":"-1"} aria-checked=${r?i?"true":"false":h} aria-selected=${r?h:i?"true":"false"}
    aria-label=${ya(t,e)} title=${e.hint}
    @mousedown=${r?void 0:d=>d.preventDefault()}
    @pointerdown=${s.down} @pointermove=${s.move} @pointerleave=${s.leave} @click=${s.click}>
    <span class="tl-well" style=${`--k:${e.face?.color??"#8E8E93"}`}>${eo([e.key,...t.deps],()=>{let d=t.sample(e);return(d===void 0?void 0:ma(t.frame,d,o?Dt.big:a?Dt.wide:Dt.one))??l`<span class="tl-none">${v("shape")}</span>`})}</span>
    <span class="tl-name"><span>${e.name}</span>${i?l`<i class="tl-tick" aria-hidden="true">${v("check")}</i>`:h}</span>
  </button>`}function va(t,e,n){let i=t==="ArrowLeft"||t==="ArrowUp";if(t==="ArrowLeft"||t==="ArrowRight"){let a=n.map((s,r)=>r).sort((s,r)=>Math.abs(n[s].top-n[r].top)>1?n[s].top-n[r].top:n[s].left-n[r].left);return a[a.indexOf(e)+(i?-1:1)]??(i?-1:n.length)}let o=oo(t,e,n);return o!==e?o:i?-1:n.length}function Rt(t,e){if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(t.key))return;let n=[...t.currentTarget.querySelectorAll(e)],i=n.indexOf(t.target);if(i<0)return;t.preventDefault();let o=n.map(s=>s.getBoundingClientRect()),a=t.key==="Home"?0:t.key==="End"?n.length-1:va(t.key,i,o);n[a]?.focus()}function Vr(t){let{live:e,plain:n}=t.looks,i=[...e,...n],o=i.find(t.on)??i[0],a=c=>c.map(p=>wa(t,p,p===o)),s=t.role==="option",r=e.length>0&&n.length>0,d=(c,p)=>p.length===0?h:l`<div class="tl-grid" role=${s?"group":h} aria-label=${s?c:h}>${a(p)}</div>`;return l`<div class="tl" role=${s?"presentation":"radiogroup"} aria-label=${s?h:t.label} @keydown=${s?void 0:c=>Rt(c,".tl-card:not(:disabled)")}>
    ${d(t.label,e)}
    ${r?l`<div class="tl-plain" aria-hidden="true">${Ct}</div>`:h}
    ${d(r?`${t.label}, ${Ct.toLowerCase()}`:t.label,n)}
  </div>`}var Br=T`
  .tl { min-width: 0; }
  .tl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(126px, 100%), 1fr)); grid-auto-flow: row dense; gap: 8px; min-width: 0; }
  .tl-plain { margin: 12px 2px 6px; font-size: 12px; font-weight: 500; color: var(--wa-muted); }
  button.tl-card {
    display: flex; flex-direction: column; gap: 5px; min-width: 0; padding: 5px 5px 7px; border: 1px solid var(--wa-line); border-radius: 13px;
    background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer; scroll-margin: 130px 0 12px;
    transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  button.tl-card.wide { grid-column: span 2; }
  button.tl-card:hover:not(:disabled) { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button.tl-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.tl-card.on { border-color: var(--wa-hue-green, #1d8455); box-shadow: inset 0 0 0 1px var(--wa-hue-green, #1d8455); }
  button.tl-card:is(.hl, .hl:hover) { border-color: var(--wa-sel-ring, var(--wa-hue-green, #1d8455)); box-shadow: inset 0 0 0 1.5px var(--wa-sel-ring, var(--wa-hue-green, #1d8455)); }
  button.tl-card.on:focus-visible { box-shadow: var(--wa-ring); }
  button.tl-card:disabled { cursor: default; opacity: .55; }
  /* The device's own black in both skins, lit in the look's color. */
  .tl-well {
    flex: 1 0 104px; border-radius: 9px; display: grid; place-items: center; overflow: hidden;
    background: radial-gradient(85% 100% at 50% -12%, color-mix(in srgb, var(--k) 26%, transparent), transparent 72%), #08090a;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .06);
  }
  button.tl-card.big .tl-well { flex-basis: 170px; }
  .tl-well .at-pic { transition: none; }
  .tl-none { color: rgba(255, 255, 255, .5); }
  .tl-name { display: flex; align-items: center; gap: 6px; min-height: 18px; padding: 0 4px; font-size: 12.5px; font-weight: 500; line-height: 1.25; }
  .tl-name > span { min-width: 0; overflow-wrap: anywhere; }
  .tl-tick { flex: none; margin-left: auto; display: grid; place-items: center; width: 17px; height: 17px; border-radius: 50%; background: var(--mint, #1f9d63); color: light-dark(#fff, #123129); }
  .tl-tick > svg.ui-icon { width: 10px; height: 10px; }
  /* One card to a row: nothing is wide there. */
  @container insp (max-width: 300px) {
    button.tl-card.wide { grid-column: auto; }
    button.tl-card.wide .at-pic { zoom: .5; }
    button.tl-card.big .tl-well { flex-basis: 104px; }
  }
  @media (prefers-reduced-motion: reduce) { button.tl-card { transition: none; } }
`;function qe(t){return t.platform===void 0&&dn(t.appVersion,t.appBuild)}function Wt(t){return t.some(e=>rn(e.appVersion,nt))?"a newer HouseLit":`HouseLit ${cn(nt)}`}function td(t){let e=t.filter(s=>!qe(s)),n=e.filter(s=>s.platform!==void 0),i=e.filter(s=>s.platform===void 0),o=(s,r,d)=>s.length===0?[]:[`${F(s.map(c=>c.name))} ${s.length===1?r:d}.`],a=[...o(n,"does not show live tiles yet","do not show live tiles yet"),...o(i,`needs ${Wt(i)} for live tiles`,`need ${Wt(i)} for live tiles`)];return a.length===0?void 0:a.join(" ")}function ro(t){let e=t.filter(o=>!qe(o));if(e.length===0)return;let n=F(e.map(o=>o.name)),i=e.length===1;return e.some(o=>o.platform!==void 0)?`${n} ${i?"does":"do"} not show these pages yet. Untick ${i?"it":"them"}.`:`${n} ${i?"needs":"need"} ${Wt(e)}. Update ${i?"it, or untick it":"them, or untick them"}.`}function co(t,e){let n=t.ask?.options??[];return n.find(i=>i.id===e?.[t.kind])?.id??n[0]?.id}function lo(t,e){let n=co(t,e);return{kind:t.kind,live:!0,...n===void 0?{}:t.ask?.send==="area_id"?{area_id:n}:{entity_ids:[n]}}}function ba(t){return[...t.filter(e=>e.ready),...t.filter(e=>!e.ready)]}function po(t,e){return Lt(t.icons,e.icon,kn(e.kind)?.wash[0])}function ka(t,e,n){let i=t.on===e.kind,o=co(e,t.picks);return l`<div class="rp-card ${i?"on":""}">
    <button type="button" class="rp-b" role="radio" aria-checked=${i?"true":"false"} data-ready=${e.kind} title=${e.line} tabindex=${n?"0":"-1"}
      ?disabled=${t.busy} @click=${()=>t.onPage(e.kind)}>
      <span class="rp-art ${t.kinds.includes("iphone")?"":"w"}">${t.kinds.map(a=>t.picture?.(e,a)??l`<span class="rp-wait ${a==="watch"?"":"ph"}"></span>`)}</span>
      <span class="rp-n">${po(t,e)}<span>${e.name}</span></span>
      <span class="rp-line">${e.line}</span>
      <span class="pick-tick ${i?"":"off"}" aria-hidden="true">${i?l`<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>`:h}</span>
    </button>
    ${!i||e.ask===void 0?h:l`<label class="rp-ask"><span>${e.ask.words}</span>
      <select ?disabled=${t.busy} @change=${a=>t.onPick(e.kind,a.target.value)}>
        ${e.ask.options.map(a=>l`<option value=${a.id} ?selected=${a.id===o}>${a.name}</option>`)}
      </select></label>`}
  </div>`}function uo(t){if(t.pages?.length===0)return h;let e=t.pages===void 0?[]:ba(t.pages),n=e.filter(a=>!a.ready),i=e.filter(a=>a.ready),o=i.find(a=>a.kind===t.on)??i[0];return l`<div class="rp" role="radiogroup" aria-label="Ready-made pages" @keydown=${a=>Rt(a,".rp-b:not(:disabled)")}>
    <p class="rp-head"><b>Ready-made pages</b><span>Filled with your own devices. Change anything after.</span></p>
    ${t.pages===void 0?l`<p class="rp-none" role="status">Looking at your home…</p>`:l`<div class="rp-grid">${i.map(a=>ka(t,a,a===o))}</div>`}
    ${n.length===0?h:l`<p class="rp-none">Not for your home yet</p>
      <ul class="rp-no">${n.map(a=>l`<li title=${a.line}>${po(t,a)}<span><b>${a.name}</b><i>${a.why??"Nothing for it yet"}</i></span></li>`)}</ul>`}
  </div>`}var ho=T`
  .rp { display: flex; flex-direction: column; gap: 9px; margin-top: 5px; }
  .rp p { margin: 0; }
  .rp-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 9px; font-size: 11.5px; line-height: 1.35; color: var(--wa-muted); }
  .rp-head b { font-size: 13px; font-weight: 700; color: var(--wa-ink); }
  .rp-none { font-size: 12px; color: var(--wa-muted); }
  .rp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(140px, 100%), 1fr)); gap: 8px; }
  .rp-card {
    display: flex; flex-direction: column; min-width: 0; border: 1px solid var(--wa-line); border-radius: 12px;
    background: var(--wa-raised, var(--wa-card)); transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  .rp-card:hover { border-color: var(--wa-line-strong); }
  .rp-card.on { border-color: var(--wa-accent); background: var(--wa-sel-bg); box-shadow: 0 0 0 2px var(--wa-sel-ring); }
  .rp-b {
    position: relative; flex: 1; display: flex; flex-direction: column; align-items: stretch; gap: 5px; min-width: 0; padding: 12px 10px 10px;
    border: 0; border-radius: 12px; background: none; color: var(--wa-muted); font: inherit; text-align: left; cursor: pointer;
  }
  .rp-b:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .rp-b:disabled { cursor: default; }
  .rp-art { display: flex; justify-content: center; align-items: flex-end; gap: 7px; height: 150px; margin-bottom: 3px; }
  .rp-art.w { height: 126px; }
  .rp-art .lr-pic { border-radius: 12px; }
  .rp-art .lr-pic.ph { border-radius: 10px; }
  .rp-wait { width: 96px; height: 118px; border-radius: 12px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line); }
  .rp-wait.ph { width: 78px; height: 150px; border-radius: 10px; }
  .rp-art:not(.w) .rp-wait:not(.ph) { width: 50px; height: 62px; }
  .rp-wait.ph:not(:only-child) { width: 70px; height: 135px; }
  .rp-n { display: flex; align-items: center; gap: 7px; min-width: 0; font-size: 13px; font-weight: 600; color: var(--wa-ink); }
  .rp-n > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rp-n .at-chip { width: 22px; height: 22px; border-radius: 6px; }
  .rp-n .at-chip > svg { width: 13px; height: 13px; }
  .rp-line { font-size: 11.5px; line-height: 1.35; text-wrap: pretty; }
  .rp-ask { display: flex; flex-direction: column; gap: 4px; padding: 0 10px 10px; font-size: 11.5px; font-weight: 600; color: var(--wa-ink); }
  .rp-ask select {
    width: 100%; min-width: 0; height: 30px; padding: 0 6px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
  .rp-no { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); gap: 6px; margin: 0; padding: 0; list-style: none; }
  .rp-no li {
    display: flex; align-items: center; gap: 9px; min-width: 0; padding: 6px 9px 6px 7px; border: 1px dashed var(--wa-line-strong); border-radius: 12px;
  }
  .rp-no .at-chip { filter: grayscale(1); opacity: .6; }
  .rp-no span:last-child { display: flex; flex-direction: column; min-width: 0; }
  .rp-no :is(b, i) { font-size: 12.5px; font-weight: 600; font-style: normal; line-height: 1.3; color: var(--wa-muted); }
  .rp-no i { font-size: 11.5px; font-weight: 500; }
`;var _=12;function Mt(t){return t==="watch"?"iphone":"watch"}function hd(t,e){return`Copy to my ${R(t,e)}`}function xa(t){return t.map(({name:e,reason:n})=>({name:e,why:/\bpage\b/.test(n)?"page":"tile"}))}function Q(t,e,n){let i=R(e,n),o=(a,s,r)=>{let d=t.filter(c=>c.why===a).map(c=>c.name);return d.length===0?[]:[`Left out: ${F(d)}. ${d.length===1?s:r}`]};return[...o("tile",`The ${i} cannot show it.`,`The ${i} cannot show them.`),...o("page",`The ${i} does not have the page it opens.`,`The ${i} does not have the pages they open.`)]}var Nt=new Set(["divider","spacer","designer"]),mo=new Set(["divider","designer"]);function Et(t,e,n,i){if(Nt.has(A(I(t))))return!0;let o=typeof t.tileControl=="string"?t.tileControl:void 0,a=re(t),s=r=>Ti({...o===void 0?{}:{control:o},...r===void 0?{}:{live:r}},e,n,i);return a.length===0?s():a.every(r=>s(r.id))}function Pa(t,e,n,i){if(Nt.has(A(I(t))))return{colSpan:e,rowSpan:n};let o=Math.max(e,2),a=Math.max(n,2),s=re(t);if(Et(t,i,o,a))return{colSpan:o,rowSpan:a};let r=s.length===0?5:Math.max(...s.flatMap(c=>c.size[i].least.map(([,p])=>p))),d;for(let c=o;c<=_;c++)for(let p=a;p<=Math.max(a,r);p++)Et(t,i,c,p)&&(d===void 0||c*p<d.colSpan*d.rowSpan)&&(d={colSpan:c,rowSpan:p});return d??{colSpan:o,rowSpan:a}}function go(t,e){return t.row<e.row+e.rowSpan&&e.row<t.row+t.rowSpan&&t.col<e.col+e.colSpan&&e.col<t.col+t.colSpan}function $a(t,e,n){let i={...xe(t)},o=Ee(t,e),a=Pa(o,i.colSpan,i.rowSpan,n),s={...i,...a,col:Math.max(0,Math.min(i.col,_-a.colSpan))};return{tile:t,is:A(I(t)),was:i,size:a,place:s,works:()=>Et(o,n,s.colSpan,s.rowSpan)}}var K=t=>t.row+t.rowSpan;function Sa(t,e,n){let i=t.map(r=>$a(r,e,n)).sort((r,d)=>r.was.row-d.was.row||r.was.col-d.was.col),o=D(e).map(r=>({...xe(r)})),a=t.some(r=>re(Ee(r,e)).length>0),s=0;for(let[r,d]of a?Ta(o):[[0,1/0]]){let c=u=>u.row>=r&&u.row<d,p=i.filter(u=>c(u.was));if(p.length!==0){Aa(p,o.filter(c),a);for(let u of p)u.place.row+=s;s=Math.max(...p.map(u=>K(u.place)))}}return i.sort((r,d)=>r.place.row-d.place.row||r.place.col-d.place.col).map(({place:r,tile:d})=>({...d,gridCol:r.col,gridRow:r.row,colSpan:r.colSpan,rowSpan:r.rowSpan}))}function Ta(t){let e=[];for(let n of[...t].sort((i,o)=>i.row-o.row)){let i=e.at(-1);i!==void 0&&n.row<i[1]?i[1]=Math.max(i[1],K(n)):e.push([n.row,K(n)])}return e}function Aa(t,e,n){let i=[];for(let{place:d}of t){for(;;){let c=i.filter(p=>go(p,d));if(c.length===0)break;d.row=Math.min(...c.map(K))}i.push(d)}let o=t.every(d=>d.place.row===d.was.row);Ia(i);let a=e.length>t.length,s=t.some(({was:d,size:c})=>d.colSpan!==c.colSpan||d.rowSpan!==c.rowSpan);if(!n||!(a||s)||o&&!a&&!fo(e))return;let r=Math.max(...i.map(K));for(let{place:d,is:c}of t)if(!mo.has(c))for(;K(d)<r&&!i.some(p=>p!==d&&go(p,{...d,rowSpan:d.rowSpan+1}));)d.rowSpan++;(!fo(i)||!t.every(d=>d.works()))&&La(t)}function La(t){let e=o=>o.reduce((a,s)=>a+s.place.colSpan,0),n=[];for(let o of t){Object.assign(o.place,o.size,o.is==="divider"?{colSpan:_}:{});let a=n.at(-1);a!==void 0&&e(a)+o.place.colSpan<=_?a.push(o):n.push([o])}let i=0;for(let o of n){let a=o.filter(d=>!mo.has(d.is));for(let d=a.length===0?0:_-e(o);d>0;d--)a.reduce((c,p)=>p.place.colSpan<c.place.colSpan?p:c).place.colSpan++;let s=Math.max(...o.map(d=>d.place.rowSpan));for(let d=0;d<_;d++){for(let c of a)c.place.rowSpan=s+d;if(a.every(c=>c.works()))break}let r=0;for(let{place:d}of o)d.row=i,d.col=r,r+=d.colSpan;i=Math.max(...o.map(d=>K(d.place)))}}function Ia(t){let e=new Set(t.flatMap(i=>Array.from({length:i.rowSpan},(o,a)=>i.row+a))),n=new Map([...e].sort((i,o)=>i-o).map((i,o)=>[i,o]));for(let i of t)i.row=n.get(i.row)}function fo(t){if(t.length===0)return!1;let e=new Set;for(let n of t)for(let i=n.row;i<K(n);i++)for(let o=n.col;o<Math.min(n.col+n.colSpan,_);o++)e.add(i*_+o);return e.size===_*(Math.max(...t.map(K))-Math.min(...t.map(n=>n.row)))}function yo(t,e,n,i){if(!un(t,e))return"tile";let o=I(t),a=A(o)==="page"||A(o)==="show_page"?pn(o):void 0;if(!(a===void 0||i!==void 0&&y(a,i)))return n.hasPage?.(a)===!1?"page":void 0}function wo(t,e,n){return Dn(t,i=>e.hasPage?.(i)===!1&&!(n!==void 0&&y(i,n)))}function _t(t,e){let n=(e.nameOf??(i=>ke(i)))(t).trim();return n===""?be(A(I(t))):n}function le(t,e,n={}){if(!Array.isArray(t.items))return{page:t,leftOut:[]};let i=[],o=[];for(let a of D(t)){let s=yo(a,e,n,ot(t));s===void 0?o.push(wo(a,n,ot(t))):i.push({name:_t(a,n),why:s})}return{page:{...t,items:Sa(o,t,e)},leftOut:i}}function je(t,e,n){return e.filter(i=>i.kind===t&&n?.(i.ownerId)!==!0)}function vo(t,e,n){return{what:"page",itemId:t.id,name:t.name,kind:e,owners:n.slice(0,1).map(i=>i.ownerId),busy:!1}}function bo(t,e,n,i){let{note:o,...a}=t;return{...a,owners:e.filter(s=>y(s.ownerId,n)?i:t.owners.some(r=>y(r,s.ownerId))).map(s=>s.ownerId)}}function Kt(t,e,n){if(!(t.owners.length>0||n))return e.length===0?"Only a Home Assistant administrator can make a page no device has.":"Tick a device for the copy."}async function ko(t,e,n,i){let o=Kt(e,je(e.kind,n),i);if(o!==void 0)return{...e,busy:!1,note:{kind:"warn",text:o}};let a=await t.copyToKind(e.itemId,e.kind,{ownerIds:e.owners});if(!a.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${a.text}`}};let{note:s,...r}=e,d=n.filter(p=>e.owners.some(u=>y(u,p.ownerId))).map(p=>p.name),c=R(e.kind,n);return{...r,busy:!1,done:{itemId:a.reply.id,said:`${e.name} is now ${c==="iPhone"?"an":"a"} ${c} page too${d.length===0?", on no device yet":`, on ${F(d)}`}.`,leftOut:Q(xa(a.reply.left_out??[]),e.kind,n)}}}function ze(t,e){return D(t).filter(n=>e.some(i=>B(i,n.id)))}function Ca(t,e,n,i,o={}){let a={page:n,added:[],there:0,leftOut:[]};for(let s of ze(t,e)){let r=yo(s,i,o);if(r!==void 0){a.leftOut.push({name:_t(s,o),why:r});continue}if(ut(a.page,I(s))!==void 0){a.there+=1;continue}let{groupId:d,...c}=Ee(s,t),p=vn({...wo(c,o),...Da(c,i)});a.page=wn(a.page,Li(p,a.page),!0),a.added.push(String(p.id))}return a}function Oa(t){let[e]=re(t);return e===void 0?{}:{live:e.id}}function Da(t,e){let n=xe(t),i=A(I(t));return Nt.has(i)?{colSpan:n.colSpan,rowSpan:n.rowSpan}:We({id:"",kind:i,control:Me(t),...Oa(t)},e)}function Ra(t,e){let n=e.filter(o=>t.some(a=>y(a,o.ownerId)));if(n.length===0)return"Not shown yet";if(n.length===1)return n[0].name;let i=n.every(o=>o.kind==="watch")?"watches":n.every(o=>o.kind==="iphone")?`${R("iphone",n)}s`:"devices";return`On ${n.length} ${i}`}function xo(t,e,n,i){return Qn(t,e).filter(o=>!C(o.item.dynamicConfig)&&o.item.mapPage!==!0).map(o=>{let a=n.length>0&&n.every(s=>ut(o.item,I(s))!==void 0);return{itemId:o.id,name:o.name,off:a,where:a?"Already there":Ra(o.owners,i)}})}var Wa=4;async function Po(t,e,n,i,o,a={}){try{for(let s=Wa;;s--){let r=await t.readItem("pages",i),d=Array.isArray(r.document.pages)?r.document.pages:[],c=d.find(C);if(c===void 0)return{ok:!1,text:"That page is gone."};let p=Ca(e,n,c,o,a),u=r.name??(typeof c.name=="string"?c.name:"the page"),g={ok:!0,itemId:i,pageName:u,added:p.added,there:p.there,leftOut:p.leftOut};if(p.added.length===0)return g;try{return await t.saveItem("pages",i,r.revision,{...r.document,pages:d.map(f=>f===c?p.page:f)}),g}catch(f){if(Te(f)!=="conflict"||s<=1)throw f}}}catch(s){return{ok:!1,text:H(s)}}}function $o(t,e={}){return t.length===1?_t(t[0],e):`${t.length} tiles`}function So(t,e){let n=t.added.length;return n===0?t.there>0?`${t.pageName} has ${t.there===1?"it":"them"} already.`:`Nothing went to ${t.pageName}.`:t.there>0||t.leftOut.length>0?`${n} ${n===1?"tile is":"tiles are"} on ${t.pageName} too.`:`${e} ${n===1?"is":"are"} on ${t.pageName} too.`}function To(t,e){return n=>Yn(t,e,n)!==void 0}var pe=236,Ht=86,Io={topCenter:-90,topRight:-45,rightCenter:0,bottomRight:45,bottomCenter:90,bottomLeft:135,leftCenter:180,topLeft:-135},Ue=["topCenter","topRight","rightCenter","bottomRight","bottomCenter","bottomLeft","leftCenter","topLeft"];function Ea(t,e){if(Math.hypot(t,e)<44)return;let n=Math.atan2(e,t)*180/Math.PI,i,o=1/0;for(let[a,s]of Object.entries(Io)){let r=Math.abs((n-s+540)%360-180);r<o&&(o=r,i=a)}return i}function Ma(t,e){let n=[];for(let i of e){let o=t===void 0?void 0:Xn(t,i)?.menus?.entity,a=t===void 0?void 0:ht(t,o),s=n.find(r=>r.menuId===void 0?a===void 0:a!==void 0&&y(r.menuId,a.id));s!==void 0?s.owners.push(i):n.push({menuId:a?.id,name:a?.name??"The app's own menu",owners:[i]})}return n}function Co(t){let e=de(t);return ft(e)===void 0?"all":e}function Na(t){return`${ft(Co(t))?.label??"All"} menu`}function _a(t){return de(t)!==""}function Ft(t,e,n){if(!Y(e).includes(n))return De(t,n);let i={list:"entity",entityId:n};return mt(t,i,structuredClone(ce(e,i)))}function Ao(t,e){if(Y(t).includes(e))return t;let n=structuredClone(wt(t,de(e)));return n.length===0?ci(t,e):mt(t,{list:"entity",entityId:e},n)}function ue(t,e,n){let i=a=>Y(a).includes(n);if(i(t)!==i(e))return!1;if(!i(t))return!0;let o={list:"entity",entityId:n};return JSON.stringify(ce(t,o))===JSON.stringify(ce(e,o))}function Ve(t){return t.length<=1?t[0]??"":`${t.slice(0,-1).join(", ")} and ${t[t.length-1]}`}var qt=class t{constructor(){this.held=new Map;this.pending=new Map;this.reading=new Set;this.listeners=new Set;this.saving=!1;this.made=new Map;this.waiting=[];this.making=!1}listen(e){return this.listeners.add(e),()=>this.listeners.delete(e)}changed(){this.making||(this.waiting=this.waiting.filter(e=>!e()));for(let e of[...this.listeners])e()}get dirty(){return this.pending.size>0}static keyOf(e){return e.menuId===void 0?`app:${e.owners.map(n=>n.toUpperCase()).join(",")}`:e.menuId.toUpperCase()}get waits(){return this.making}heldDocument(e){return this.held.get(e.toUpperCase())?.document}documentOf(e){let n=this.pending.get(t.keyOf(e));return n!==void 0?n.document:e.menuId===void 0?gt():this.heldDocument(e.menuId)}follow(e,n,i,o){let a=n.toUpperCase(),s=this.held.get(a);s!==void 0&&(i===void 0||s.revision>=i)||this.pending.has(a)||this.saving||this.reading.has(a)||(this.reading.add(a),Se(e,"menus",n).then(r=>{this.held.set(a,{revision:r.revision,document:r.document}),this.changed()},r=>o(H(r))).finally(()=>this.reading.delete(a)))}ownElsewhere(e,n,i){let o=this.documentOf(n);if(o===void 0)return[];let a=t.keyOf(n);return e.filter(s=>{if(t.keyOf(s)===a)return!1;let r=this.documentOf(s);return r!==void 0&&Y(r).includes(i)&&!ue(r,o,i)})}editEvery(e,n,i,o,a=!1,s){if(this.making)return!1;let r=e.map(g=>this.documentOf(g)),d=e.findIndex(g=>t.keyOf(g)===t.keyOf(n));if(d<0||r.some(g=>g===void 0))return!1;let c=a?new Set:new Set(this.ownElsewhere(e,n,i).map(g=>t.keyOf(g))),p=o(r[d]),u=[];return e.forEach((g,f)=>{if(c.has(t.keyOf(g)))return;let w=r[f],b=f===d?p:Ft(w,p,i);f!==d&&ue(w,b,i)||this.put(g,i,w,b)&&u.push({set:g,before:w,after:b})}),u.length===0?!1:(this.noteStep(i,u,s),this.changed(),!0)}endRun(){this.run=void 0}noteStep(e,n,i){let o=i===void 0?void 0:`${e}|${i}|${n.map(s=>t.keyOf(s.set)).join("|")}`;if(o!==void 0&&this.run?.key===o){this.run.parts.forEach((s,r)=>{s.after=n[r].after});return}this.run=o===void 0?void 0:{key:o,parts:n};let a=s=>()=>{this.run=void 0;for(let r of n)this.waiting.push(()=>this.restore(r.set,e,r[s]));this.changed()};this.onStep?.({back:a("before"),again:a("after")})}restore(e,n,i){let o=e.menuId===void 0?this.made.get(t.keyOf(e)):void 0,a=o===void 0?e:{...e,menuId:o},s=this.documentOf(a);return s===void 0?!1:(ue(s,i,n)||this.put(a,n,s,Ft(s,i,n)),!0)}put(e,n,i,o){if(o===i)return!1;let a=t.keyOf(e);e.menuId===void 0&&this.made.delete(a);let s=this.pending.get(a),r=s?.base??(e.menuId===void 0?void 0:this.held.get(a)?.revision);if(e.menuId!==void 0&&r===void 0)return!1;let d=new Set(s?.entities??[]);d.add(n);let c=e.menuId===void 0?gt():this.held.get(a).document;return!this.saving&&[...d].every(p=>ue(o,c,p))?(this.pending.delete(a),!0):(this.pending.set(a,{menuId:e.menuId,owners:[...e.owners],document:o,base:r,entities:d}),!0)}discard(){return this.saving||this.pending.size===0?!1:(this.pending.clear(),this.run=void 0,this.waiting=[],this.changed(),!0)}async save(e,n){if(this.saving||this.pending.size===0)return;this.saving=!0,this.changed();let i=[];try{for(let[o,a]of[...this.pending]){this.making=a.menuId===void 0;let s=a.menuId===void 0?await this.makeMenu(e,n,o,a):await this.saveMenu(e,n,o,a);this.making=!1;let r=this.pending.get(o);if(s!==void 0)i.push(s);else if(r===a)this.pending.delete(o);else if(r!==void 0){let d=this.held.get(o);d!==void 0&&this.pending.set(o,{...r,base:d.revision,document:Lo(d.document,r.document,r.entities)})}}}finally{this.making=!1,this.saving=!1,this.changed()}return i.length===0?void 0:`The quick menu was not saved. ${i.join(" ")}`}async saveMenu(e,n,i,o){let a=o.menuId,s=o.document,r=o.base;for(let d=0;d<2;d++)try{let c=await n.saveItem("menus",a,r,li(s));this.held.set(i,{revision:c.revision,document:s});return}catch(c){if(d>0||Te(c)!=="conflict")return H(c);try{let p=await Se(e,"menus",a);s=Lo(p.document,o.document,o.entities),r=p.revision,this.held.set(i,{revision:p.revision,document:p.document})}catch(p){return H(p)}}}async makeMenu(e,n,i,o){let[a,...s]=o.owners;if(a===void 0)return;let r=await n.createMenu("entity","Entity quick menu",ji("entity",o.document),a);if(!r.ok)return r.text;this.made.set(i,r.reply.id),await Se(e,"menus",r.reply.id).then(d=>{this.held.set(r.reply.id.toUpperCase(),{revision:d.revision,document:d.document})},()=>{});for(let d of s){let c=await n.pickMenu(d,"entity",r.reply.id);if(!c.ok)return c.text}}};function Lo(t,e,n){return[...n].reduce((i,o)=>Ft(i,e,o),t)}var P=new qt,S=class extends on{constructor(){super(...arguments);this.entityId="";this.owners=[];this.devices=[];this.device="";this.targets=ti;this.catalogKnown=!1;this.statusPagesKnown=!1;this.httpLibrary=void 0;this.dragged=!1;this.uiState=new Map;this.symbols=new gi(()=>this.requestUpdate())}connectedCallback(){super.connectedCallback(),this.unlisten=P.listen(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this.unlisten?.(),this.unlisten=void 0}willUpdate(n){n.has("entityId")&&n.get("entityId")!==void 0&&(this.selected=void 0,this.note=void 0)}updated(){let n=this.hass;if(n!==void 0)for(let i of this.sets()){if(i.menuId===void 0)continue;let o=this.library===void 0?void 0:ht(this.library,i.menuId)?.revision;P.follow(n,i.menuId,o,a=>{this.note=a})}}sets(){return Ma(this.library,this.owners)}shownSet(){let n=this.sets(),i=a=>{let s=P.documentOf(a);return s!==void 0&&Y(s).includes(this.entityId)},o=n.find(a=>a.owners.some(s=>y(s,this.device)));return o!==void 0&&i(o)?o:n.find(i)??o??n[0]}documentOf(n){return P.documentOf(n)}edit(n,i,o=!1,a){return this.note=void 0,P.editEvery(this.sets(),n,this.entityId,i,o,a)}viewHost(n,i){let o=this.hass,a=this.icons;if(!(o===void 0||a===void 0))return{hass:o,icons:a,symbols:this.symbols,document:i,targets:this.targets,catalogKnown:this.catalogKnown,...this.httpLibrary===void 0?{}:{httpLibrary:this.httpLibrary},statusPagesKnown:this.statusPagesKnown,get busy(){return P.waits},uiState:this.uiState,screen:{width:205,height:251},scale:1,switcherPages:[],edit:(s,r)=>this.edit(n,s,!1,r),endCoalesce:()=>P.endRun(),requestUpdate:()=>this.requestUpdate()}}render(){let n=this.entityId;if(!_a(n)||this.hass===void 0)return h;let i=this.sets();if(i.length===0)return l`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;let o=this.shownSet()??i[0],a=this.documentOf(o),s=Na(n);if(a===void 0||i.some(k=>P.documentOf(k)===void 0))return l`<p class="qm-line">Reading the menu…</p>`;let r=Y(a).includes(n),d={list:"entity",entityId:n},c=r?ce(a,d):wt(a,de(n)),p=wi("Which menu",r?"own":"type",[["type",s],["own","Its own menu"]],k=>{k==="own"?this.edit(o,ee=>Ao(ee,n)):this.edit(o,ee=>De(ee,n)),this.selected=void 0}),u=this.viewHost(o,a),g=r&&this.selected!==void 0?c.find(k=>y(q(k),this.selected)):void 0,f=i.filter(k=>ue(P.documentOf(k),a,n)),w=Ce(f.flatMap(k=>k.owners),this.devices),b=this.entityName(),x=P.ownElsewhere(i,o,n),m=Ce(x.flatMap(k=>k.owners),this.devices),W=m.length===1,X=i.filter(k=>!f.includes(k)&&!x.includes(k)),Z=Ce(X.flatMap(k=>k.owners),this.devices);return l`
      <div class="qm-mode">${p}</div>
      <div class="qm-grid ${r?"own":"type"}">
        ${this.renderRing(o,a,c,r)}
        ${this.renderList(o,a,c,r)}
      </div>
      ${r?l`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${g!==void 0&&u!==void 0?this.renderSlotCard(u,o,d,g):h}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${b}${w.length===0?"":l`, on ${Ve(w)}`}.</p>
          <button type="button" class="pe-btn" @click=${()=>{this.edit(o,k=>De(k,n)),this.selected=void 0}}>
            ${v("undo")}<span>Back to the ${s.toLowerCase()}</span></button>
        </div>
        ${X.length===0?h:l`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${Z.length===0?"Some devices":Ve(Z)} still ${Z.length===1?"uses":"use"} the ${s.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>k)}>
            ${v("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(o,x,m,W)}`:l`
        <p class="qm-line">${Co(n)==="all"?"This tile uses the All menu":`Every ${s.replace(/ menu$/,"").toLowerCase()} uses the ${s.toLowerCase()}`}.${i.length===1?l` It is part of ${o.name}${w.length===0?"":l`, on ${Ve(w)}`}.`:h}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>Ao(k,n))}>
            ${v("plus")}<span>Give it its own menu</span></button>
          ${o.menuId===void 0||i.length>1?h:l`<button type="button" class="pe-btn"
            @click=${()=>{Qi(void 0,Yi("menus",o.menuId))}}>
            ${v("radial")}<span>Edit the ${s.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(o,x,m,W)}`}
      ${this.note===void 0?h:l`<p class="qm-line warn" role="alert">${this.note}</p>`}`}renderElsewhere(n,i,o,a){if(i.length===0)return h;let s=o.length===0?"Some devices have their":`${Ve(o)} ${a?"has its":"have their"}`;return l`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${s} own menu for this. Your edits leave ${a?"it as it is":"them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${()=>this.edit(n,r=>r,!0)}>
        ${v("duplicate")}<span>${a?"Make it the same too":"Make them the same too"}</span></button>
    </div>`}entityName(){let n=this.hass?.states[this.entityId]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:this.entityId}slotName(n,i){let o=this.hass===void 0?void 0:{hass:this.hass,targets:this.targets,document:n};return o===void 0?"":_e(o,i)}pick(n,i,o,a){if(!i)return;if(a!==void 0){let r=q(a);this.selected=y(r,this.selected)?void 0:r;return}let s;this.edit(n,r=>{let d=ni(r,{list:"entity",entityId:this.entityId},{position:o,targets:this.targets});return s=d.id,d.document}),s!==void 0&&(this.selected=s,this.actionsOpen=s)}move(n,i,o){this.edit(n,a=>oi(a,{list:"entity",entityId:this.entityId},i,o))}onDotDown(n,i){if(n.button!==0)return;let o=n.currentTarget.closest(".qm-ring");o!==null&&(this.press={id:i,pointerId:n.pointerId,x:n.clientX,y:n.clientY,ring:o},n.currentTarget.setPointerCapture(n.pointerId))}onDotMove(n){let i=this.press;if(i===void 0||i.pointerId!==n.pointerId||this.drag===void 0&&Math.hypot(n.clientX-i.x,n.clientY-i.y)<5)return;let o=i.ring.getBoundingClientRect(),a=n.clientX-o.left,s=n.clientY-o.top;this.drag={id:i.id,x:a,y:s,to:Ea(a-pe/2,s-pe/2)}}onDotUp(n,i){let o=this.press;if(o===void 0||o.pointerId!==n.pointerId)return;let a=this.drag;this.press=void 0,this.drag=void 0,a!==void 0&&(this.dragged=!0,a.to!==void 0&&(this.move(i,a.id,a.to),this.selected=a.id))}onDotCancel(){this.press=void 0,this.drag=void 0}onDotKey(n,i,o){let a=n.key==="ArrowRight"||n.key==="ArrowDown"?1:n.key==="ArrowLeft"||n.key==="ArrowUp"?-1:0;if(a===0||typeof o.position!="string")return;n.preventDefault();let s=Ue.indexOf(o.position);s<0||this.move(i,q(o),Ue[(s+a+Ue.length)%Ue.length])}renderRing(n,i,o,a){let s=this.icons,r=pe/2,d=a?this.drag:void 0,c=u=>{let g=(Io[u]??0)*Math.PI/180;return{x:r+Ht*Math.cos(g),y:r+Ht*Math.sin(g)}},p=yt().map(u=>({position:u,slot:o.find(g=>g.position===u)}));return l`<div class="qm-ring ${d===void 0?"":"dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${pe} ${pe}`} aria-hidden="true"><circle cx=${r} cy=${r} r=${Ht}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${d?.to===void 0?h:l`<span class="qm-drop" style=${`left:${c(d.to).x}px;top:${c(d.to).y}px`} aria-hidden="true"></span>`}
      ${Re(p,u=>u.slot===void 0?`free:${u.position}`:`slot:${q(u.slot)}`,({position:u,slot:g})=>{let{x:f,y:w}=c(u),b=Oe(u).toLowerCase();if(g===void 0)return a?l`<button type="button" class="qm-dot free" style=${`left:${f}px;top:${w}px`}
              title=${`Add a slot at ${b}`} aria-label=${`Add a slot at ${b}`}
              @click=${()=>this.pick(n,a,u,void 0)}>${v("plus")}</button>`:l`<span class="qm-dot empty" style=${`left:${f}px;top:${w}px`} aria-hidden="true"></span>`;let x=Ne(g),m=q(g),W=a&&y(m,this.selected),X=this.slotName(i,g),Z=s===void 0?h:St({icons:s},x.icon,18,x.color);if(!a)return l`<span class="qm-dot ro" style=${`left:${f}px;top:${w}px;--c:${x.color}`} title=${`${X}, ${b}`}>${Z}</span>`;let k=d!==void 0&&y(d.id,m),ee=k?{x:d.x,y:d.y}:{x:f,y:w};return l`<button type="button" class="qm-dot ${W?"on":""} ${k?"held":""} ${g.isVisible===!1?"off":""}"
            style=${`left:${ee.x}px;top:${ee.y}px;--c:${x.color}`}
            title=${`${X}, ${b}. Drag to move it.`} aria-label=${`${X}, ${b}. The arrow keys move it.`} aria-pressed=${W?"true":"false"}
            @pointerdown=${U=>this.onDotDown(U,m)} @pointermove=${U=>this.onDotMove(U)}
            @pointerup=${U=>this.onDotUp(U,n)} @pointercancel=${()=>this.onDotCancel()}
            @keydown=${U=>this.onDotKey(U,n,g)}
            @click=${()=>{if(this.dragged){this.dragged=!1;return}this.pick(n,a,u,g)}}>${Z}</button>`})}
    </div>`}renderList(n,i,o,a){let s=yt().flatMap(r=>{let d=o.find(c=>c.position===r);return d===void 0?[]:[{position:r,slot:d}]});return l`<ul class="qm-list">
      ${s.map(({position:r,slot:d})=>{let c=Oe(r),p=c.charAt(0)+c.slice(1).toLowerCase(),u=Ne(d),g=a&&y(q(d),this.selected),f=l`<i class="qm-c" style=${`--c:${u.color}`}></i><b>${this.slotName(i,d)}</b><small>${p}${d.isVisible===!1?", hidden":""}</small>`;return l`<li>${a?l`<button type="button" class="qm-row ${g?"on":""} ${d.isVisible===!1?"off":""}" aria-pressed=${g?"true":"false"} @click=${()=>this.pick(n,a,r,d)}>${f}</button>`:l`<div class="qm-row ro">${f}</div>`}</li>`})}
      ${s.length===0?l`<li class="qm-line">${a?"No slots yet. Click a + on the ring to add one.":"This menu is empty."}</li>`:h}
    </ul>`}renderSlotCard(n,i,o,a){let s=q(a),r=Ne(a),d=Ki(a),c=ei(a),p=a.isVisible!==!1,u=typeof a.position=="string"?Oe(a.position):"",g=Fi(n,o,a),f=y(this.actionsOpen,s)||!g.known,w=this.icons===void 0?h:St({icons:this.icons},r.icon,16,r.color),b=Hi(n,o,a),x=b.flatMap(m=>m.tiles).find(m=>m.raw===c)?.label??Zn(c);return l`<div class="qs" aria-label=${`Slot: ${_e(n,a)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${r.color}`}>${w}</span>
        <span class="qs-title"><b>${_e(n,a)}</b><small>${u.charAt(0)+u.slice(1).toLowerCase()}${p?"":", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${p?"":"off"}" aria-pressed=${p?"false":"true"}
          title=${p?"Shown on the watch. Click to hide it.":"Hidden on the watch. Click to show it."}
          aria-label=${p?"Hide on the watch":"Show on the watch"}
          @click=${()=>this.edit(i,m=>ai(m,o,s,!p))}>${v(p?"show":"hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${()=>{this.edit(i,m=>ii(m,o,s)),this.selected=void 0}}>${v("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${f?l`${g.known?h:l`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${Ni(n.icons,c,b,m=>{this.edit(i,W=>di(W,o,s,m,n.targets)),this.actionsOpen=void 0})}
            <button type="button" class="qs-change" @click=${()=>{this.actionsOpen=void 0}}>Done</button>`:l`<button type="button" class="qs-action" aria-expanded="false" @click=${()=>{this.actionsOpen=s}}>
              <span class="qs-glyph sm" style=${`--c:${r.color}`}>${w}</span><b>${x}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${g.fields}</div>
      </div>
      ${g.voice===void 0?h:l`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${g.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${Pi({icons:n.icons,symbols:n.symbols},typeof a.icon=="string"?a.icon:"",m=>this.edit(i,W=>si(W,o,s,m)),`qm:icon:${s}`,{tint:typeof a.color=="string"?a.color:d?.color})}</div>
          <div class="ts-no-alpha ts-stack">${vi("Color",typeof a.color=="string"?a.color:void 0,m=>{m!==void 0&&this.edit(i,W=>ri(W,o,s,m))},!1,d?.color)}</div>
        </div>
      </div>
    </div>`}static{this.styles=[jn,qn,qi,_i,T`
    :host { display: block; container-type: inline-size; color: var(--wa-ink); }
    .qm-line { margin: 8px 0 0; font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); }
    .qm-line.warn { color: var(--wa-amber); }
    .qm-mode .field { padding: 0; }

    .qm-grid { display: grid; grid-template-columns: var(--ring, 236px) minmax(0, 1fr); gap: 14px; align-items: center; margin-top: 10px; }
    @container (max-width: 470px) {
      .qm-grid { grid-template-columns: minmax(0, 1fr); justify-items: center; }
      .qm-list { width: 100%; }
    }
    .qm-ring { position: relative; width: 236px; height: 236px; border-radius: 50%; background: #000; flex: none; }
    .qm-track { position: absolute; inset: 0; width: 100%; height: 100%; }
    .qm-track circle { fill: none; stroke: rgba(255, 255, 255, .14); stroke-width: 1; stroke-dasharray: 3 3; }
    .qm-tile {
      position: absolute; left: 50%; top: 50%; width: 72px; height: 52px; transform: translate(-50%, -50%);
      display: grid; place-items: end start; padding: 6px 7px; box-sizing: border-box; border-radius: 12px;
      background: var(--ts-tile, #d6a21e); color: #111; font-size: 10px; font-weight: 650; line-height: 1.15;
    }
    .qm-tile span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .qm-dot {
      position: absolute; width: 44px; height: 44px; margin: 0; padding: 0; transform: translate(-50%, -50%);
      display: grid; place-items: center; border-radius: 50%; box-sizing: border-box;
      border: 1.5px solid var(--c, rgba(255, 255, 255, .3)); background: color-mix(in srgb, var(--c, #888) 22%, #000);
      color: #fff; font: inherit;
    }
    button.qm-dot { cursor: pointer; }
    .qm-dot svg { display: block; }
    .qm-dot.on { box-shadow: 0 0 0 2px #000, 0 0 0 4px #fff; }
    .qm-dot:focus-visible { outline: none; box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--wa-accent); }
    .qm-dot.off { opacity: .45; }
    .qm-dot.ro { opacity: .8; }
    .qm-dot.empty { width: 30px; height: 30px; border: 1px dashed rgba(255, 255, 255, .18); background: transparent; }
    .qm-dot.free { width: 34px; height: 34px; border: 1.5px dashed rgba(255, 255, 255, .3); background: transparent; color: rgba(255, 255, 255, .6); }
    .qm-dot.free:hover { color: #fff; border-color: rgba(255, 255, 255, .7); }
    .qm-dot.free svg { width: 14px; height: 14px; }

    .qm-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .qm-row {
      width: 100%; display: grid; grid-template-columns: 14px minmax(0, 1fr) auto; align-items: center; gap: 8px;
      min-height: 28px; padding: 3px 8px; box-sizing: border-box; border: 1px solid transparent; border-radius: 8px;
      background: transparent; color: var(--wa-ink); font: inherit; text-align: left;
    }
    button.qm-row { cursor: pointer; }
    button.qm-row:hover { background: rgba(127, 127, 127, .08); }
    .qm-row.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); }
    .qm-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .qm-row b { font-size: 12.5px; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qm-row small { font-size: 11.5px; color: var(--wa-muted); white-space: nowrap; }
    .qm-row.add b { font-weight: 500; color: var(--wa-muted); }
    .qm-c { width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
    .qm-plus { display: grid; place-items: center; width: 14px; height: 14px; color: var(--wa-muted); }
    .qm-plus svg { width: 12px; height: 12px; }

    .qm-acts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .qm-how { margin-top: 10px; }
    .qm-row.off b { color: var(--wa-muted); }
    .qm-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; margin-top: 12px; }
    .qm-foot .qm-line { margin: 0; flex: 1 1 220px; }

    /* Dragging a slot round the ring. A slot glides to its new place; the
       one under the pointer follows it at once. */
    button.qm-dot:not(.free) { touch-action: none; cursor: grab; transition: left .18s ease, top .18s ease; }
    .qm-ring.dragging button.qm-dot { cursor: grabbing; }
    .qm-dot.held { transition: none; z-index: 3; box-shadow: 0 0 0 2px #000, 0 0 0 4px #fff, 0 8px 18px rgba(0, 0, 0, .6); }
    .qm-drop {
      position: absolute; width: 52px; height: 52px; transform: translate(-50%, -50%); border-radius: 50%;
      border: 2px dashed rgba(255, 255, 255, .75); pointer-events: none;
    }
    @media (prefers-reduced-motion: reduce) { button.qm-dot:not(.free) { transition: none; } }

    /* The picked slot's card. */
    .qs {
      margin-top: 12px; padding: 12px 14px 14px; border-radius: 12px;
      background: color-mix(in srgb, var(--wa-ink) 3%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent);
    }
    .qs-head { display: flex; align-items: center; gap: 10px; }
    .qs-glyph {
      flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; box-sizing: border-box;
      border: 1.5px solid var(--c); background: color-mix(in srgb, var(--c) 22%, #000);
    }
    .qs-glyph.sm { width: 24px; height: 24px; border-width: 1px; }
    .qs-glyph.sm svg { width: 13px; height: 13px; }
    .qs-title { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
    .qs-title b { font-size: 14px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qs-title small { font-size: 12px; color: var(--wa-muted); }
    .qs-icon {
      flex: none; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border-radius: 50%;
      border: 1px solid var(--wa-line-strong); background: transparent; color: var(--wa-ink); cursor: pointer;
    }
    .qs-icon svg { width: 16px; height: 16px; }
    .qs-icon:hover { background: rgba(127, 127, 127, .1); }
    .qs-icon.off { color: var(--wa-muted); border-style: dashed; }
    .qs-icon.danger { color: var(--wa-need); }
    .qs-icon:focus-visible, .qs-action:focus-visible, .qs-change:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .qs-sec { margin-top: 14px; padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--wa-line) 70%, transparent); }
    .qs-sec h5 { margin: 0 0 8px; font-size: 12px; font-weight: 650; color: var(--wa-muted); letter-spacing: .01em; }
    .qs-action {
      width: 100%; display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 6px 12px 6px 8px; box-sizing: border-box;
      border: 1px solid var(--wa-line-strong); border-radius: 10px; background: transparent; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
    }
    .qs-action:hover { background: rgba(127, 127, 127, .08); }
    .qs-action b { flex: 1; font-size: 13px; font-weight: 600; }
    .qs-change-t { font-size: 12.5px; color: var(--wa-accent); }
    .qs-change {
      margin-top: 8px; min-height: 28px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: transparent; color: var(--wa-ink); font: inherit; font-size: 12.5px; cursor: pointer;
    }
    .qs-fields { display: flex; flex-direction: column; gap: 4px; --wa-lab: 110px; }
    .qs-fields:empty { display: none; }
    .qs-fields > .mi-desc { margin-top: 8px; }
    .qs-look { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; align-items: start; }
    @container (max-width: 470px) { .qs-look { grid-template-columns: minmax(0, 1fr); } }
    .qs-look .field { padding: 0; }
    .pe-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      flex: none; min-height: 32px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; cursor: pointer;
    }
    .pe-btn:hover:not(:disabled) { background: var(--wa-panel); }
    .pe-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-btn:disabled { opacity: .55; cursor: default; }
    .pe-btn svg { width: 15px; height: 15px; }
    .pe-btn.pe-go { border-color: transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink); }
    .pe-btn.pe-go:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.1); }
    .pe-btn.pe-danger { color: var(--wa-need); align-self: flex-start; }
  `]}};L([E({attribute:!1})],S.prototype,"hass",2),L([E({attribute:!1})],S.prototype,"icons",2),L([E({attribute:!1})],S.prototype,"entityId",2),L([E({attribute:!1})],S.prototype,"library",2),L([E({attribute:!1})],S.prototype,"store",2),L([E({attribute:!1})],S.prototype,"owners",2),L([E({attribute:!1})],S.prototype,"devices",2),L([E({attribute:!1})],S.prototype,"device",2),L([E({attribute:!1})],S.prototype,"targets",2),L([E({attribute:!1})],S.prototype,"catalogKnown",2),L([E({attribute:!1})],S.prototype,"statusPagesKnown",2),L([E({attribute:!1})],S.prototype,"httpLibrary",2),L([oe()],S.prototype,"note",2),L([oe()],S.prototype,"selected",2),L([oe()],S.prototype,"actionsOpen",2),L([oe()],S.prototype,"drag",2);customElements.get("wa-tile-quick-menu")||customElements.define("wa-tile-quick-menu",S);var Oo=[2e3,5e3,1e4,2e4,3e4],Ka={set:(t,e)=>setTimeout(t,e),clear:t=>clearTimeout(t)},he=class{constructor(e,n=Ka){this.target=e;this.clock=n;this.at="saved";this.misses=0}get state(){return this.at}get onItsWay(){return this.at==="soon"||this.at==="editing"||this.at==="saving"}changed(){if(this.running===void 0){if(!this.target.dirty()){this.stop(),this.misses=0,this.go("saved");return}this.at!=="offline"&&this.go("soon"),this.later(1e3)}}wake(){this.running!==void 0||this.at!=="offline"&&this.at!=="trouble"||(this.misses=0,this.later(0))}async now(){for(let e=0;e<3;e++)if(this.running!==void 0)await this.running;else if(this.target.dirty()){if(await this.send()!=="saved")return!1}else return this.changed(),!0;return!this.target.dirty()}stop(){this.timer!==void 0&&this.clock.clear(this.timer),this.timer=void 0}later(e){this.stop(),this.timer=this.clock.set(()=>{this.timer=void 0,this.due()},e)}due(){if(this.running===void 0){if(!this.target.dirty()){this.changed();return}if(this.hold?.()===!0){this.go("editing"),this.later(400);return}if(this.ask?.()===!0){this.go("asking");return}this.send()}}send(){this.stop();let e,n=new Promise(i=>{e=i});return this.running=n,this.go("saving"),this.target.send().catch(()=>"trouble").then(i=>{this.running=void 0,this.ended(i),e(i)}),n}ended(e){if(e==="saved"){this.misses=0,this.at="saved",this.target.dirty()?this.changed():this.onState?.();return}if(!this.target.dirty()){this.changed();return}e!=="refused"&&(this.later(Oo[Math.min(this.misses,Oo.length-1)]),this.misses++),this.go(e)}go(e){e!==this.at&&(this.at=e,this.onState?.())}};var Ha=5e3,Fa=new Set(["unavailable","conflict","timeout","unknown_command","unknown_error","home_assistant_error","busy","unknown"]);function Wo(t){return t.ok?"saved":t.code==="offline"?"offline":Fa.has(t.code??"unknown")?"trouble":"refused"}function fe(t){return t.connection.connected===!1}var qa="No connection to Home Assistant.",jt=class{constructor(e,n,i){this.key=e;this.draft=n;this.env=i;this.auto=new he({dirty:()=>ne(this.key)===this.draft&&this.draft.dirty,send:()=>this.send()}),n.listen(()=>this.auto.changed()),n.dirty&&this.auto.changed()}flush(){if(this.draft.saving)return this.auto.now();if(!(!this.draft.dirty||this.auto.state==="refused"||fe(this.env.hass)))return this.auto.now()}async send(){let{hass:e,store:n,item:i,kind:o}=this.env,a;if(fe(e))a={ok:!1,revision:this.draft.revision,merged:!1,code:"offline",message:qa};else{let s=Gi(e,n,i);a=await Ui(this.draft,{prepare:Oi(()=>this.draft.base,()=>this.env.hass.states),...s,fetch:async()=>{let r=await s.fetch(),d=ln(r.document);return d===void 0?r:{...r,document:Pe(d,o)}}})}return this.last=a,this.onEnd?.(a),Wo(a)}},Be=new WeakMap,z,Ge,M=new he({dirty:()=>P.dirty,send:async()=>z===void 0?"trouble":fe(z.hass)?"offline":(Ge=await P.save(z.hass,z.store),Ge===void 0?"saved":fe(z.hass)?"offline":"trouble")}),Do=new Set;var ge;function Ud(){for(let[,t]of Tt())if(t.dirty&&!t.saving&&Be.get(t)?.auto.onItsWay!==!0)return!0;return P.dirty&&!P.saving&&!M.onItsWay}function me(){ge?.writeTyped();let t=[];for(let[,e]of Tt()){let n=Be.get(e),i=n===void 0?e.saveDone:n.flush();i!==void 0&&t.push(i)}return P.dirty&&(z===void 0||!fe(z.hass))&&t.push(M.now()),t.length===0?void 0:ja(Promise.allSettled(t))}function ja(t){return Promise.race([t,new Promise(e=>{setTimeout(e,Ha)})])}typeof window<"u"&&(window.document?.addEventListener?.("visibilitychange",()=>{window.document.visibilityState==="hidden"&&me()}),window.addEventListener("beforeunload",t=>{ge?.writeTyped(),!(!Bi()&&!P.dirty)&&(me(),t.preventDefault(),t.returnValue="")}));var za=new Set(["text","search","url","email","password","number","tel",""]);function Ua(t){let e=t?.activeElement??null;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;if(e==null)return!1;let n=e.tagName.toUpperCase();return n==="TEXTAREA"||n==="INPUT"&&za.has(e.type)||e.isContentEditable}var Va=["refused","asking","offline","trouble","saving","editing","soon","saved"],Ro=class{constructor(e){this.host=e;this.said=new Set}follow(){let{draft:e,hass:n,item:i,recordKey:o}=this.host;if(this.stopMenus===void 0&&this.host.isConnected&&(ge=this,this.stopMenus=P.listen(()=>M.changed()),P.onStep=r=>this.host.draft?.aside(r),M.hold=()=>this.holding(),M.onState=()=>this.menusMoved()),n!==void 0&&this.host.lib.store!==void 0&&(z={hass:n,store:this.host.lib.store}),e===void 0||n===void 0||i===void 0||o===void 0){this.leavePage();return}let a={hass:n,store:this.host.lib.store,item:i,kind:this.host.previewKind};e.device=a.kind;let s=Be.get(e);s===void 0&&(s=new jt(o,e,a),Be.set(e,s)),s.env=a,s!==this.page&&(this.leavePage(),this.said.clear(),this.page=s,s.auto.hold=()=>this.holding(),s.auto.ask=()=>this.mustAsk()&&this.ask(),s.auto.onState=()=>{s.auto.state==="saved"&&this.unsay(),this.host.requestUpdate()},s.onEnd=r=>this.ended(r))}detach(){this.writeTyped(),ge===this&&(ge=void 0),this.leavePage(),this.after=void 0,this.stopMenus?.(),this.stopMenus!==void 0&&(P.onStep=void 0),this.stopMenus=void 0,M.hold=void 0,M.onState=void 0}writeTyped(){this.host.writeTypedName()}leavePage(){let e=this.page;this.page=void 0,e!==void 0&&(e.auto.hold=void 0,e.auto.ask=void 0,e.auto.onState=void 0,e.onEnd=void 0,e.auto.state==="asking"&&e.auto.changed())}holding(){let{draft:e,gesture:n,scrub:i,selectedTileId:o}=this.host;return n!==void 0||i.active||e?.inRun===!0&&Ua(this.host.renderRoot)?!0:o!==void 0&&this.speakerWarning()?.tiles.some(a=>B(a.tile.id,o))===!0}get state(){let e=this.page?.auto.state??"saved",n=this.host.nameTyped?"editing":"saved";return Va.find(i=>i===e||i===M.state||i===n)??"saved"}get words(){let e=this.page?.last,n=this.state==="refused"&&e!==void 0?rt(e,this.host.previewKind)?.text:void 0;return Mn(this.state,n)}speakerWarning(){let{draft:e,recordKey:n}=this.host;if(!(e?.dirty!==!0||n===void 0||Do.has(n)))return Ii(e.document,this.host.context.voiceDefaults,e.base)}mustAsk(){return this.speakerWarning()!==void 0}ask(){return this.host.saveAsk=!0,this.host.requestUpdate(),!0}answered(e){let n=this.host.recordKey;n!==void 0&&Do.add(n),this.host.saveAsk=!1;let i=this.after;this.after=void 0,e&&(i===void 0?this.now(!0):this.go(i))}async now(e=!1){if(this.follow(),this.host.writeTypedName(),this.host.gesture!==void 0)return;if(!e&&this.mustAsk()){this.ask();return}this.said.clear();let n=this.page,i=n!==void 0&&(this.host.draft?.dirty===!0||this.host.draft?.saving===!0);return n!==void 0&&i&&await n.auto.now(),P.dirty&&await M.now(),i?n.last:void 0}go(e){if(this.follow(),this.host.writeTypedName(),this.mustAsk()){this.after=e,this.ask();return}let n=me();n===void 0?e():n.then(e,e)}wake(){this.page?.auto.wake(),M.wake()}menusMoved(){this.host.requestUpdate(),M.state==="trouble"&&Ge!==void 0?this.say({kind:"warn",text:Ge}):M.state==="saved"&&!P.dirty&&this.host.note===void 0&&this.say({kind:"ok",text:"The quick menu is saved. It reaches its devices the next time they check."})}ended(e){let n=this.host.draft;e.ok&&this.unsay(),this.host.pageSaved(e);let i=this.news(),o=Ba(e)?void 0:rt(e,this.host.previewKind);o!==void 0&&e.code==="unauthorized"&&(o={...o,action:this.copyAction}),i!==void 0&&this.say(i),o!==void 0&&!(i!==void 0&&o.kind==="ok")&&this.say(i===void 0?o:{...i,kind:o.kind,text:`${i.text} ${o.text}`}),n!==void 0&&this.host.requestUpdate()}unsay(){this.mine!==void 0&&this.host.note===this.mine&&this.mine.kind==="err"&&(this.host.note=void 0)}get copyAction(){return{label:"Make a copy",run:()=>{this.host.note=void 0,this.host.openCopy()}}}notYours(){let e=En(this.host.previewKind);this.said.has(e)||this.host.note!==void 0||this.say({kind:"warn",text:e,action:this.copyAction})}say(e){e.action===void 0&&this.said.has(e.text)||(this.said.add(e.text),this.mine=e,this.host.note=e)}cameIn(e){let n=this.news();n!==void 0?this.say(n):e&&this.say({kind:"ok",text:"Changes made somewhere else came in. Yours are kept."})}news(){let e=this.host.draft;if(e===void 0)return;let n=e.takeMergeNews(),i=Nn(n,o=>this.nameOf(o));if(i!==void 0)return n.clashes.length===0?{kind:"warn",text:i}:{kind:"warn",text:i,action:{label:"Use theirs",run:()=>this.useTheirs(n.clashes)}}}nameOf(e){let n=ae(this.host.draft?.document??{schemaVersion:1,pages:[]}),i=n.flatMap(a=>D(a)).find(a=>C(a)&&a.id===e),o=i===void 0?"":ke(i,this.host.hass?.states,n);return o===""?"A tile":o}useTheirs(e){let n=this.host.draft;if(n===void 0)return;n.endCoalesce();let i=zi(n.document,Wn(n.document,e),n.device);this.host.note=this.host.edit(i)?this.undoable("Theirs is used now."):{kind:"ok",text:"That was changed again meanwhile."}}putBack(){this.host.across("putBack",()=>{this.host.draft?.putBack()===!0&&(this.host.note=this.undoable("Back to how it was when you opened it."),this.host.requestUpdate())})}undoable(e){return{kind:"ok",text:e,action:{label:"Undo",run:()=>{this.host.note=void 0,this.host.undo()}}}}};function Ba(t){return t.ok?t.alreadySaved===!0:Wo(t)!=="refused"}var N={title:"Earlier versions",hint:"How this page was before each time it was changed",none:"No earlier versions yet. They appear here after you change the page.",use:"Use this version",back:"The page is back to how it was.",unsaved:"Your last change is not saved yet. Try again when it is.",gone:"This version is not kept any more."};function Eo(t,e=Date.now(),n){let i=new Date(t*1e3),o=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),a=Math.round((o(new Date(e))-o(i))/864e5),s=i.getFullYear()===new Date(e).getFullYear();return`Before ${a===0?"today":a===1?"yesterday":i.toLocaleDateString(n,{month:"short",day:"numeric",...s?{}:{year:"numeric"}})}, ${i.toLocaleTimeString(n,{hour:"numeric",minute:"2-digit"}).replace(/\s/g,"\xA0")}`}function Mo(t){return t===null||t===""?"Changed in Home Assistant":`Changed on ${t}`}var Ga="dialog.lib-versions",Ho={watch:[112,136],iphone:[84,176]},Ya={watch:[220,268],iphone:[188,380]},Qa=3,No=class{constructor(e,n){this.host=e;this.input=n;e.addController(this)}hostUpdated(){if(this.at===void 0)return;let n=this.host.renderRoot?.querySelector?.(Ga);n&&!n.open&&typeof n.showModal=="function"&&n.showModal(),this.focusNext!==void 0&&(n?.querySelector(this.focusNext)?.focus(),this.focusNext=void 0)}hostDisconnected(){this.at=void 0}get open(){return this.at!==void 0}async openPage(e){let n={page:e,pages:new Map,busy:!1};if(this.set(n),!await Ko(e.id))return this.fail(n,N.unsaved);let{hass:i}=this.input();if(i!==void 0)try{let{versions:o}=await _n(i,e.id);if(this.at?.page!==e)return;this.set({...this.at,versions:o}),await Promise.all(o.map(a=>this.read(i,e,a.id)))}catch(o){this.fail(n,H(o))}}async read(e,n,i){let o=null;try{let a=await Kn(e,n.id,i);o=_o(a.page,n.kind).pages[0]??null}catch{}this.at?.page===n&&this.set({...this.at,pages:new Map(this.at.pages).set(i,o)})}fail(e,n){this.at?.page===e.page&&this.set({...this.at,busy:!1,problem:n})}close(){this.at===void 0||this.at.busy||(this.at=void 0,this.host.requestUpdate())}show(e){let n=this.at;if(n===void 0||n.busy)return;this.focusNext=e!==void 0?".pv-use":n.large===void 0?void 0:`[data-version="${n.large}"]`;let{large:i,problem:o,...a}=n;this.set(e===void 0?a:{...a,large:e})}async use(){let e=this.at,{store:n}=this.input();if(e===void 0||e.busy||e.large===void 0||n===void 0)return;let{problem:i,...o}=e;this.set({...o,busy:!0});let{page:a,large:s}=e,r=await this.goBack(n,a,s);if(typeof r=="string")return this.fail(e,r);this.at=void 0,this.host.requestUpdate();let{undo:d}=r;if(d===null)return ui(N.back);pi({text:N.back,undo:async()=>{if(!await Ko(a.id))return vt(N.unsaved);let c=await this.goBack(n,a,d);return typeof c=="string"?vt(c):void 0}})}async goBack(e,n,i){let o=At({kind:"pages",id:n.id}),a=ne(o)?.base,s=await e.restorePage(n.id,i);if(!s.ok)return s.code==="not_found"?N.gone:s.text;let r=_o(s.reply.page,n.kind),d=Vi(o,r,s.reply.revision,a);return this.input().wentBack?.(n.id,r,s.reply.revision),d!==void 0&&ne(o)?.apply(d),this.host.requestUpdate(),s.reply}render(){let e=this.at;if(e===void 0)return h;let{title:n}=N,i=e.versions?.find(o=>o.id===e.large);return l`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${n} of ${e.page.name}`} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),i===void 0?this.close():this.show(void 0)}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${n}</h2><span class="pv-name">${e.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${v("close")}</button></div>
        ${i===void 0?this.renderList(e):this.renderLarge(e,i)}
      </div>
    </dialog>`}renderList(e){let{versions:n}=e,i=Ja(e.page.kind);return e.problem!==void 0&&n===void 0?l`<div class="new-body pv-body pv-empty"><p role="alert">${e.problem}</p></div>`:n?.length===0?l`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${v("undo")}</span><p>${N.none}</p></div>`:l`<div class="new-body pv-body" aria-busy=${n===void 0?"true":"false"}>
      <p class="pv-hint">${N.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${i}>${n===void 0?Array.from({length:Qa},()=>l`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`):Re(n,o=>o.id,o=>{let a=e.pages.get(o.id);return l`<button type="button" class="pv-card" data-version=${o.id} ?disabled=${a===null} title=${a===null?N.gone:h} @click=${()=>this.show(o.id)}>
            <span class="pv-pic ${a===void 0?"waiting":""}" aria-hidden="true">${a===void 0?h:a===null?v("close"):this.picture(e,a,Ho)}</span>
            <span class="pv-when">${Eo(o.until)}</span><span class="pv-by">${Mo(o.by)}</span>
          </button>`})}</div>
    </div>`}renderLarge(e,n){let i=e.pages.get(n.id);return l`<div class="new-body pv-body pv-one">
        <span class="pv-large">${i==null?h:this.picture(e,i,Ya)}</span>
        <div class="pv-words">
          <h3>${Eo(n.until)}</h3>
          <p>${Mo(n.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${e.problem===void 0?h:l`<p class="lt-line err" role="alert">${e.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${e.busy} @click=${()=>this.show(void 0)}>${v("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${e.busy||!i} @click=${()=>{this.use()}}>${e.busy?"Putting it back\u2026":N.use}</button>
      </div>`}picture(e,n,i){let{kind:o}=e.page,a=this.input().picture(n,o,...i[o]);return l`<span class="pv-screen ${o}">${a}</span>`}set(e){this.at=e,this.host.requestUpdate()}shut(){this.at!==void 0&&(this.at=void 0,this.host.requestUpdate())}};function Ja(t){return`--pv-h:${Ho[t][1]}px`}function _o(t,e){return Pe({schemaVersion:1,pages:[t]},e)}async function Ko(t){let e=()=>ne(At({kind:"pages",id:t}))?.dirty===!0;return e()&&await me(),!e()}var ic=T`
  dialog.lib-new.lib-versions { width: min(660px, calc(100vw - 32px)); }
  .lib-versions .lib-new-form { height: min(560px, calc(100dvh - 34px)); }
  .lib-versions p, .lib-versions h3 { margin: 0; font-size: 13.5px; font-weight: 400; line-height: 1.45; }
  .lib-versions .new-head h2 { flex: none; }
  .pv-name { flex: 1; min-width: 0; font-size: 12px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lib-versions .pv-hint { font-size: 12.5px; color: var(--wa-muted); }
  .lib-new .new-body.pv-empty { align-items: center; justify-content: center; gap: 12px; text-align: center; color: var(--wa-muted); }
  .pv-none { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--wa-hover); }
  .pv-none svg { width: 20px; height: 20px; }
  .pv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(182px, 100%), 1fr)); gap: 10px; }
  .pv-card {
    display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; box-sizing: border-box; padding: 14px 10px 12px;
    border: 1px solid var(--wa-line); border-radius: 14px; background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink);
    font: inherit; text-align: center; cursor: pointer; transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  .pv-card:hover:not(:disabled, .waiting) { border-color: var(--wa-line-strong); background: var(--wa-hover); }
  .pv-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pv-card:disabled { cursor: default; color: var(--wa-muted); }
  .pv-card.waiting { cursor: default; }
  .pv-pic { display: flex; align-items: center; justify-content: center; height: calc(var(--pv-h) + 10px); margin-bottom: 8px; color: var(--wa-muted); }
  .pv-pic > svg { width: 18px; height: 18px; }
  .pv-pic.waiting, .waiting > .pv-pic { width: 104px; border-radius: 22px; background: var(--wa-hover); }
  .pv-when { font-size: 13px; font-weight: 600; line-height: 1.35; }
  .pv-by { max-width: 100%; font-size: 12px; line-height: 1.35; color: var(--wa-muted); overflow-wrap: anywhere; }
  .waiting > .pv-when, .waiting > .pv-by { height: 1.35em; }
  /* A watch is drawn in its case, an iPhone's page as the screen it is. */
  .pv-screen { display: flex; }
  .pv-screen.watch { padding: 5px; border-radius: 28px; background: #000; box-shadow: 0 0 0 2px var(--wa-line-strong); overflow: hidden; }
  .pv-screen.watch .lr-pic { border: 0; box-shadow: none; }
  .pv-large .pv-screen.watch { padding: 9px; border-radius: 52px; box-shadow: 0 0 0 3px var(--wa-line-strong); }
  .lib-new .new-body.pv-one { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 26px; padding: 18px 26px; }
  .pv-words { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .lib-versions .pv-words h3 { font-size: 17px; font-weight: 600; line-height: 1.3; letter-spacing: normal; text-transform: none; color: var(--wa-ink); }
  .lib-versions .pv-words .pv-hint { margin-top: 6px; }
  .pv-all svg { width: 13px; height: 13px; }
  @media (max-width: 560px) {
    .lib-versions .lib-new-form { height: calc(100dvh - 34px); }
    .pv-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .lib-new .new-body.pv-one { grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; gap: 16px; padding: 16px; }
    .pv-words { text-align: center; }
  }
`;var Xa="dialog.lib-copy-kind";function Za(t){return`${t==="iPhone"?"an":"a"} ${t}`}var Fo=class{constructor(e,n){this.host=e;this.input=n;e.addController(this)}hostUpdated(){if(this.form===void 0)return;let n=this.host.renderRoot?.querySelector?.(Xa);n&&!n.open&&typeof n.showModal=="function"&&n.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(e){let n=this.input(),i=Mt(Jn(e,n.devices));this.form=vo(e,i,je(i,n.devices,n.locked));let o=le(e.item,i,this.options(n,i));this.seen={page:o.page,leftOut:Q(o.leftOut,i,n.devices)},this.host.requestUpdate()}openTiles(e,n,i){i.length!==0&&(this.form={what:"tiles",page:e,tileIds:[...i],kind:Mt(n),busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let e=this.form;if(e===void 0)return h;let n=this.input(),i=e.what==="page"?`Copy ${e.name} to ${Za(R(e.kind,n.devices))}`:`Copy ${this.tilesName(e,n)} to which ${R(e.kind,n.devices)} page?`;return l`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${i} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${i}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${v("close")}</button></div>
        ${e.done!==void 0?this.renderDone(e.done,n):e.what==="page"?this.renderPage(e,n):this.renderTiles(e,n)}
      </div>
    </dialog>`}renderPage(e,n){let i=je(e.kind,n.devices,n.locked),o=R(e.kind,n.devices),a=Kt(e,i,n.admin),s=e.kind==="watch",r=this.seen===void 0?void 0:n.picture?.(this.seen.page,e.kind,s?132:112);return l`<div class="new-body ck-page">
        ${r===void 0?h:l`<div class="ck-pic ${s?"watch":""}">${r}</div>`}
        <div class="ck-words">
          <p>You get a new ${o} page with the same tiles, arranged for the ${s?"small":"bigger"} screen.</p>
          <p>After that they are two pages. A change to one never touches the other.</p>
          ${(this.seen?.leftOut??[]).map(d=>l`<p class="ck-left">${d}</p>`)}
          ${i.length===0?l`<p class="ck-left">Your home has no ${o} that can take it yet. The copy waits in your pages.</p>`:l`<div class="ck-devs" role="group" aria-label="Show it on">${$i(i.map(d=>({ownerId:d.ownerId,name:d.name,kind:d.kind,color:n.colorOf?.(d.ownerId),on:e.owners.some(c=>y(c,d.ownerId)),title:`Show the copy on ${d.name}`,busy:e.busy}))).map(d=>Si(d,(c,p)=>this.set(bo(e,i,c,p))))}</div>`}
          ${e.note===void 0?h:l`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${a??h}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${e.busy||a!==void 0||n.store===void 0}
          title=${a??"Make the copy"} @click=${()=>{this.makePage(e)}}>${e.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}async makePage(e){let n=this.input();if(n.store===void 0||e.busy)return;let i={...e,busy:!0};this.set(i);let o=await ko(n.store,e,n.devices,n.admin);this.form===i&&this.set(o)}renderTiles(e,n){let i=R(e.kind,n.devices),o=ze(e.page,e.tileIds),{leftOut:a}=le({...e.page,id:"",items:o},e.kind,this.options(n,e.kind)),s=a.length===o.length,r=n.library===void 0||s?[]:xo(n.library,e.kind,o,n.devices);return l`<div class="new-body">
        ${Q(a,e.kind,n.devices).map(d=>l`<p class="ck-left">${d}</p>`)}
        ${s?h:r.length===0?l`<p class="ck-left">Your home has no ${i} page these can go on yet. Make one with New page, or copy the whole page.</p>`:l`<div class="ck-list">${r.map(d=>l`<button type="button" class="ck-to" ?disabled=${d.off||e.busy} @click=${()=>{this.makeTiles(e,d.itemId)}}>
              ${v(e.kind==="watch"?"watch":"phone")}<span>${d.name}</span><small>${d.where}</small></button>`)}</div>`}
        ${e.note===void 0?h:l`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
      </div>`}async makeTiles(e,n){let i=this.input();if(i.store===void 0||e.busy)return;let{note:o,...a}=e,s={...a,busy:!0};this.set(s);let r=await Po(i.store,e.page,e.tileIds,n,e.kind,this.options(i,e.kind));this.form===s&&this.set(r.ok?{...a,done:{itemId:n,said:So(r,this.tilesName(e,i)),leftOut:Q(r.leftOut,e.kind,i.devices)}}:{...a,note:{kind:"err",text:`Not copied. ${r.text}`}})}renderDone(e,n){return l`<div class="new-body ck-done" role="status">
        <p>${e.said}</p>
        ${e.leftOut.map(i=>l`<p class="ck-left">${i}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),n.onOpen(e.itemId)}}>Open it</button>
      </div>`}tilesName(e,n){return $o(ze(e.page,e.tileIds),this.options(n,e.kind))}options(e,n){return{...e.library===void 0?{}:{hasPage:To(e.library,n)},...e.nameOf===void 0?{}:{nameOf:e.nameOf}}}set(e){this.form=e,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},pc=T`
  dialog.lib-new.lib-copy-kind { width: min(520px, calc(100vw - 32px)); }
  .lib-copy-kind .lib-new-form { width: 100%; }
  .lib-copy-kind p { margin: 0; font-size: 13.5px; font-weight: 400; line-height: 1.45; }
  .lib-copy-kind p.ck-left { color: var(--wa-muted); font-size: 12.5px; }
  .lib-new .new-body.ck-page { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 18px; }
  .ck-words { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  .ck-devs { display: flex; flex-wrap: wrap; gap: 8px; }
  /* A watch is drawn in its case, an iPhone's page as the screen it is. */
  .ck-pic { display: flex; }
  .ck-pic.watch { padding: 7px; border-radius: 34px; background: #000; box-shadow: 0 0 0 3px var(--wa-line-strong); overflow: hidden; }
  .ck-list { display: flex; flex-direction: column; gap: 6px; }
  .ck-to {
    display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 6px 12px; text-align: left;
    border: 1px solid var(--wa-line); border-radius: 10px; background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink);
    font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer;
  }
  .ck-to svg { flex: none; width: 16px; height: 16px; color: var(--wa-muted); }
  .ck-to span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ck-to small { flex: none; font-size: 12px; font-weight: 500; color: var(--wa-muted); }
  .ck-to:hover:not(:disabled) { border-color: var(--wa-line-strong); background: var(--wa-hover); }
  .ck-to:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ck-to:disabled { opacity: .5; cursor: default; }
  @media (max-width: 480px) {
    .lib-new .new-body.ck-page { grid-template-columns: minmax(0, 1fr); justify-items: center; }
    .ck-words { width: 100%; }
  }
`;var zt="houselitPage",jo=1,es=2*1024*1024,Bt=/^[a-z0-9_]+\.[a-z0-9_]+$/,zo=new Set(["id"]);function Uo(t,e){let n=t[e];if(!C(n))return"";let i=n.attributes;return C(i)&&typeof i.friendly_name=="string"?i.friendly_name:""}function Ut(t,e,n,i=0){if(!(i>64)){if(typeof t=="string"){e(t,n);return}if(Array.isArray(t)){for(let o of t)Ut(o,e,n,i+1);return}if(C(t))for(let[o,a]of Object.entries(t))Ut(a,e,o,i+1)}}function Vt(t,e,n,i=0){if(i>64)return t;if(typeof t=="string")return n!==void 0&&zo.has(n)?t:e(t);if(Array.isArray(t))return t.map(o=>Vt(o,e,n,i+1));if(C(t)){let o={};for(let[a,s]of Object.entries(t))o[a]=Vt(s,e,a,i+1);return o}return t}function Vo(t,e){let n=new Set,i=[],o=a=>{n.has(a)||!e(a)||(n.add(a),i.push(a))};return Ut(t,(a,s)=>{if(!(s!==void 0&&zo.has(s)))if(Bt.test(a))o(a);else for(let r of an(a))o(r)}),i}function ts(t){return Array.isArray(t.items)?{...t,items:t.items.map(e=>C(e)?Rn(e):e)}:t}function bc(t,e,n){let i=ts(Ai(t)),o={};for(let a of Vo(i,s=>Object.hasOwn(e,s)))o[a]=Uo(e,a);return fi({[zt]:jo,name:ve(i),...n===void 0?{}:{device_kind:n},page:i,entities:o})}function kc(t){let e=ve(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);return`houselit-page-${e===""?"page":e}.json`}var qo="This is not a shared page. In Pages, open a page's \xB7\xB7\xB7 and pick Share page, then copy all of the text.";function Ye(t){if(C(t)&&!(!Array.isArray(t.items)&&!C(t.dynamicConfig)))return t}function J(t){let e=t.trim();if(e==="")return{ok:!1,error:"Paste the text of a shared page."};if(new TextEncoder().encode(e).length>es)return{ok:!1,error:"This text is too big for one page."};let n;try{n=JSON.parse(e)}catch{return{ok:!1,error:"This text is cut short or changed. Copy all of it again."}}if(!C(n))return{ok:!1,error:qo};let i,o={},a;if(zt in n){let s=n[zt];if(typeof s!="number"||s>jo)return{ok:!1,error:"This page was shared from a newer version. Update the integration, then paste it again."};if(i=Ye(n.page),(n.device_kind==="watch"||n.device_kind==="iphone")&&(a=n.device_kind),C(n.entities))for(let[r,d]of Object.entries(n.entities))Bt.test(r)&&(o[r]=typeof d=="string"?d:"")}else if(Array.isArray(n.pages)){let s=n.pages.filter(r=>Ye(r)!==void 0);if(s.length>1)return{ok:!1,error:"This text has more than one page. Share one page at a time."};i=Ye(s[0])}else i=Ye(n);if(i===void 0)return{ok:!1,error:qo};if(mi(i))return{ok:!1,error:"This page has a color in it that is not a color, so it was not read."};if(Object.keys(o).length===0)for(let s of Vo(i,r=>gn(r)==="entity"))o[s]="";return{ok:!0,share:{page:i,entities:o,...a===void 0?{}:{deviceKind:a}}}}function Gt(t,e){let n=new Map;for(let i of Object.keys(e)){let o=i.split(".")[0]??"",a=n.get(o)??[];a.push({entityId:i,name:Uo(e,i)||i}),n.set(o,a)}for(let i of n.values())i.sort((o,a)=>o.name.localeCompare(a.name));return Object.entries(t.entities).filter(([i])=>!Object.hasOwn(e,i)).map(([i,o])=>{let a=i.split(".")[0]??"";return{entityId:i,domain:a,name:o,choices:n.get(a)??[]}})}function xc(t){let e={};for(let n of t){if(n.name==="")continue;let i=n.choices.filter(o=>o.name.toLowerCase()===n.name.toLowerCase());i.length===1&&(e[n.entityId]=i[0].entityId)}return e}function ns(t){let e=0,n=t.backgroundImageId;typeof n=="string"&&n.trim()!==""&&!xt(n)&&(e+=1);for(let i of D(t))typeof i.iconPhotoId=="string"&&i.iconPhotoId.trim()!==""&&(e+=1);return e}function Yt(t,e){return{name:ve(t.page),tiles:D(t.page).length,entities:Object.keys(t.entities).length,missing:Gt(t,e).length,photos:ns(t.page)}}function Bo(t){let e=(i,o,a=`${o}s`)=>`${i} ${i===1?o:a}`,n=`${t.name}: ${e(t.tiles,"tile")}, ${e(t.entities,"entity","entities")}.`;return t.missing>0&&(n+=` ${t.missing} ${t.missing===1?"is":"are"} not in this home. Pick yours below, or leave ${t.missing===1?"it":"them"}.`),t.photos>0&&(n+=` ${e(t.photos,"photo")} stay${t.photos===1?"s":""} behind.`),n}function Qt(t,e){if(t.deviceKind===e)return{page:se(t.page,e),leftOut:[]};let n=le(t.page,e);return t.deviceKind===void 0?{page:se(t.page,e),leftOut:n.leftOut}:n}function Go(t,e,n){let i=new Map;for(let[r,d]of Object.entries(e))d!==""&&d!==r&&Bt.test(d)&&i.set(r,d);let o=Qt(t,n).page,a=i.size===0?structuredClone(o):Vt(o,r=>i.get(r)??sn(r,i)),s=a.backgroundImageId;if(typeof s=="string"&&s.trim()!==""&&!xt(s)&&delete a.backgroundImageId,Array.isArray(a.items))for(let r of a.items)C(r)&&(delete r.iconPhotoId,delete r.iconPhotoLook);return a}var is="dialog.lib-share-page";function os(t,e){try{let n=URL.createObjectURL(new Blob([t],{type:"application/json"})),i=document.createElement("a");return i.href=n,i.download=e,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e4),!0}catch{return!1}}function Ac(t,e){let n=async a=>{let s=a.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),r=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(t.text),r=!0}catch{}if(!r&&s){s.focus(),s.select(),s.setSelectionRange(0,s.value.length);try{r=document.execCommand("copy")}catch{r=!1}}r||(r=await Ji(t.text)),e.onSaid(r?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},i=()=>{let a=os(t.text,t.fileName);e.onSaid(a?{kind:"ok",text:`Saved as ${t.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},o=t.entities===1?"1 entity":`${t.entities} entities`;return l`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>e.onClose()}
    @cancel=${a=>{a.preventDefault(),e.onClose()}}>
    <div class="lib-new-form">
      <div class="new-head">
        <h2>Share ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" @click=${()=>e.onClose()}>${v("close")}</button>
      </div>
      <div class="new-body">
        <p class="sp-lead">Send this text or file to the other person. In Pages they pick New page, then Paste a page.</p>
        <textarea class="sp-text" readonly spellcheck="false" aria-label="Shared page text" .value=${t.text}
          @focus=${a=>a.target.select()}></textarea>
        <p class="sp-note">It has the page's tiles and the ids and names of its ${o}. It has no states, no photos and nothing else from your home.</p>
        ${t.said===void 0?h:l`<p class="lt-line ${t.said.kind==="ok"?"ok":"err"}" role="status">${t.said.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${i}>${v("download")} Download</button>
        <button type="button" class="lib-new-btn primary" @click=${a=>{n(a)}}>Copy text</button>
      </div>
    </div>
  </dialog>`}function Lc(t){let e=t?.querySelector?.(is);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var Ic=T`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var as="These become two pages. A change to one never reaches the other.",Nc="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",ss="dialog.lib-copy";function _c(t,e){let n=e.filter(i=>t.some(o=>y(o,i.ownerId)));return[...n.filter(i=>i.kind==="watch"),...n.filter(i=>i.kind==="iphone")]}function rs(t){return`${t} (copy)`}function Kc(t,e,n,i=[],o=!1){let a=n.filter(s=>i.some(r=>y(r,s.ownerId))).map(s=>s.ownerId);return{itemId:t,name:e,owners:a,busy:!1,copyName:rs(e),...o?{others:o}:{}}}function Hc(t,e,n,i){let o=i?e.filter(r=>y(r.ownerId,n)||t.owners.some(d=>y(d,r.ownerId))).map(r=>r.ownerId):t.owners.filter(r=>!y(r,n)),{note:a,...s}=t;return{...s,owners:o}}function Qo(t,e){if(t.owners.length===0)return"Tick the devices that get the copy.";if(t.others!==!0&&e.length>0&&e.every(n=>t.owners.some(i=>y(i,n.ownerId))))return`Leave ${t.name} on at least one device. To change it everywhere, just edit it.`;if(t.copyName.trim()==="")return"Give the copy a name."}function Yo(t,e){return(t??[]).map(n=>{let i=e.find(o=>y(o.ownerId,n.owner_id))?.name;return i===void 0?n.what:`${i}: ${n.what}`})}function ds(t,e){return`${t.name} is on ${F(t.devices)} now. ${e} stays on the other devices.`}async function Fc(t,e,n,i){let o=Qo(e,n);if(o!==void 0)return{...e,note:{kind:"warn",text:o}};let a=e.copyName.trim(),s=await t.forkPage(e.itemId,e.owners,a);if(!s.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${s.text}`}};let r=s.reply,{note:d,...c}=e;return{...c,busy:!1,done:{itemId:r.item_id,name:a,devices:n.filter(p=>e.owners.some(u=>y(u,p.ownerId))).map(p=>p.name),rewritten:Yo(r.rewritten,i),kept:Yo(r.kept,i)}}}function cs(t,e,n){let i=(o,a)=>{let s=e.filter(r=>r.kind===o);return s.length===0?h:l`<div class="lib-copy-group" role="group" aria-label=${a}>
      <span class="lib-copy-kind">${v(o==="iphone"?"phone":"watch")}<span>${a}</span></span>
      ${s.map(r=>{let d=t.owners.some(c=>y(c,r.ownerId));return l`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${G(d)} ?disabled=${t.busy}
            @change=${c=>n.onTick(r.ownerId,c.target.checked)} />
          <span>${r.name}</span>
        </label>`})}
    </div>`};return l`${i("watch","Watches")}${i("iphone",V("iPhones","Phones"))}`}function qc(t,e,n){let i=t.done,o=Qo(t,e);return l`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>n.onClose()}
    @cancel=${a=>{a.preventDefault(),t.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${a=>{a.preventDefault(),i===void 0&&o===void 0&&!t.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>Make a copy of ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>n.onClose()}>${v("close")}</button>
      </div>
      ${i===void 0?l`<div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">For which devices?</span>
            <span class="new-step-hint">They get the copy. The others keep ${t.name}.</span></div>
          ${cs(t,e,n)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${G(t.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${t.busy} @input=${a=>n.onName(a.target.value)} />
        </section>
        <p class="lib-copy-warn">${as} Anything on those devices that opened ${t.name} (menu slots, complications, page links) opens the copy.</p>
        ${t.note===void 0?h:l`<p class="lt-line ${t.note.kind}" role="status">${t.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${o??`${t.copyName.trim()}, for ${t.owners.length===1?"1 device":`${t.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${o!==void 0||t.busy}
          title=${o??"Make the copy"}>${t.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:l`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${ds(i,t.name)}</p>
        ${i.rewritten.length===0?l`<p class="lib-copy-none">Nothing on those devices opened ${t.name}, so nothing else changed.</p>`:l`<p class="lib-copy-lead">Now open the copy:</p><ul class="lib-copy-list">${i.rewritten.map(a=>l`<li>${a}</li>`)}</ul>`}
        ${i.kept.length===0?h:l`<p class="lib-copy-lead">Still open ${t.name}, because another device shares the page they sit on:</p>
          <ul class="lib-copy-list">${i.kept.map(a=>l`<li>${a}</li>`)}</ul>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        ${n.onOpen===void 0?h:l`<button type="button" class="lib-new-btn lib-copy-open" @click=${()=>n.onOpen?.(i.itemId)}>Open the copy</button>`}
        <button type="button" class="lib-new-btn primary lib-copy-done-btn" @click=${()=>n.onClose()}>Done</button>
      </div>`}
    </form>
  </dialog>`}var jc=T`
  .lib-copy .new-step.step-copy-name { background: none; }
  .lib-copy-group { display: flex; flex-direction: column; gap: 4px; }
  .lib-copy-kind { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .lib-copy-kind svg { width: 13px; height: 13px; }
  .lib-copy-dev { display: flex; align-items: center; gap: 8px; font-size: 13px; padding: 2px 0 2px 2px; cursor: pointer; }
  .lib-copy-dev input { margin: 0; accent-color: var(--wa-accent); }
  .lib-copy-warn { margin: 0; font-size: 12.5px; line-height: 1.45; color: var(--wa-ink); }
  .lib-copy-done p { margin: 0; font-size: 13px; line-height: 1.45; }
  .lib-copy-lead { color: var(--wa-muted); }
  .lib-copy-none { color: var(--wa-muted); }
  .lib-copy-list { margin: 0; padding-left: 18px; font-size: 12.5px; line-height: 1.5; }
`;function zc(t){let e=t?.querySelector?.(ss);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var Jo="wrist_assistant/ready_page";async function Yc(t){return t.connection.sendMessagePromise({type:`${Jo}/choices`})}async function Qc(t,e){return(await t.connection.sendMessagePromise({type:`${Jo}/build`,...e})).page}var ls=["id","gridCol","gridRow","colSpan","rowSpan","customLabel","icon","tileControl","live","showWhen","showWhenTemplate"];function Xo(t,e){let n=(Array.isArray(t.items)?t.items:[]).map(i=>{let o=I(i);if(!Object.hasOwn(e.states,o)||Le(o)===void 0)return i;let a={...Un(Ie(e,o),t)};for(let s of ls)Object.hasOwn(i,s)&&(a[s]=i[s]);return Tn(i)&&!Object.hasOwn(i,"customLabel")&&delete a.customLabel,Object.fromEntries(Object.entries(a).sort(([s],[r])=>s<r?-1:s>r?1:0))});return{...t,items:n}}var Xt=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function Je(t,e){let n=t?.entities?.[e];return n?.hidden!==!0&&(n?.entity_category??null)===null}function el(t,e,n){return t.rows.filter(i=>Xt.has(i.entityId.slice(0,i.entityId.indexOf(".")))&&Je(e,i.entityId)&&!n.has(i.entityId))}var ps="In no room",us="On no floor",Zo=["light","climate","water_heater","humidifier","cover","valve","media_player","fan","switch","input_boolean","lock","alarm_control_panel","vacuum","lawn_mower","camera","scene","script","button","input_button","remote","siren","person","weather","calendar","todo","input_select","input_number","timer","automation","binary_sensor","sensor"],hs=new Map(Zo.map((t,e)=>[t,e]));function gs(t,e){let n=hs.get(A(t))??Zo.length;return(e.entities?.[t]?.entity_category??null)===null?n:n+1e3}var Jt=(t,e)=>typeof t=="string"&&t.trim()!==""?t.trim():e;function tl(t,e,n){let i=e.areas??{},o=new Map;for(let f of t){if(e.entities?.[f.entityId]?.hidden===!0)continue;let w=te(e,f.entityId),b=w!==void 0&&Object.hasOwn(i,w)?w:"",x=o.get(b);x===void 0?o.set(b,[f]):x.push(f)}let a=(f,w)=>{let b=o.get(f);if(b===void 0)return;let x=b.map(m=>({c:m,at:gs(m.entityId,e)})).sort((m,W)=>m.at-W.at);return{id:f,name:w,rows:x.map(m=>m.c)}},s=Object.entries(i).flatMap(([f,w])=>{let b=a(f,Jt(w?.name,f));return b===void 0?[]:[{room:b,floor:w?.floor_id??""}]}),r=n===void 0?void 0:s.find(f=>f.room.id===n)?.room,d=s.filter(f=>f.room!==r),c=Object.entries(e.floors??{}).map(([f,w])=>({id:f,name:Jt(w?.name,f)})),p=new Set(c.map(f=>f.id)),u=c.flatMap(f=>{let w=d.filter(b=>b.floor===f.id).map(b=>b.room);return w.length===0?[]:[{...f,rooms:w}]}),g=d.filter(f=>!p.has(f.floor)).map(f=>f.room);return g.length>0&&u.push({id:"",name:u.length===0?void 0:us,rooms:g}),{page:r,floors:u,none:a("",ps)}}var fs=8,nl=24;function il(t,e=fs){return t-e<=1?t:e}function ol(t){return[...t.page===void 0?[]:[t.page],...t.floors.flatMap(e=>e.rooms),...t.none===void 0?[]:[t.none]]}var Qe=t=>` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()} `;function al(t,e){let n=Object.entries(e.areas??{}).map(([d,c])=>({id:d,said:Qe(Jt(c?.name,d))})).filter(d=>d.said.trim()!==""),i=Qe(typeof t.name=="string"?t.name:""),o=n.find(d=>d.said===i)??n.filter(d=>i.includes(d.said)).sort((d,c)=>c.said.length-d.said.length)[0];if(o!==void 0)return o.id;let a=new Map,s=0;for(let d of D(t)){let c=te(e,I(d));c===void 0||!Object.hasOwn(e.areas??{},c)||(s+=1,a.set(c,(a.get(c)??0)+1))}let r=[...a].sort((d,c)=>c[1]-d[1])[0];return r!==void 0&&r[1]>=2&&r[1]*2>s?r[0]:void 0}function sl(t){return t?.state==="unavailable"?"Unavailable":void 0}function rl(t,e,n){let i=(o,a)=>o.trim().toLowerCase()===a.trim().toLowerCase();return n===void 0||!e.some(o=>i(o,t))||Qe(t).includes(Qe(n))?t:`${n} ${t}`}function Al(t,e){if(e===t.start)return t;let{ticksBeforePaste:n,ticksHint:i,...o}=t,a=e==="map"&&o.forKind!==void 0?{...o,forKind:"iphone"}:o;return e==="shared"?{...a,start:e,owners:[],ticksBeforePaste:{owners:t.owners,...i===void 0?{}:{hint:i}}}:t.start==="shared"&&n!==void 0&&t.owners.length===0?{...a,start:e,owners:n.owners,...n.hint===void 0?{}:{ticksHint:n.hint}}:{...a,start:e,...i===void 0?{}:{ticksHint:i}}}function Ll(t,e){let{note:n,...i}=t;return{...i,forKind:e,...t.start==="map"&&e!=="iphone"?{start:"empty"}:{}}}var ms="dialog.lib-new-page";function ys(t){let e=new Set;for(let n of Object.keys(t?.states??{})){if(!Je(t,n))continue;let i=te(t,n);i!==void 0&&e.add(i)}return Object.entries(t?.areas??{}).filter(([n])=>e.has(n)).map(([n,i])=>({id:n,name:typeof i?.name=="string"&&i.name.trim()!==""?i.name.trim():n})).sort((n,i)=>n.name.localeCompare(i.name))}function Xe(t,e){let n={controls:[],more:[]};if(e===void 0)return n;for(let[o,a]of Object.entries(t?.states??{})){if(!Je(t,o)||te(t,o)!==e)continue;let s=a?.attributes?.friendly_name,r=typeof s=="string"&&s.trim()!==""?s.trim():o,d=o.slice(0,o.indexOf("."));(Xt.has(d)?n.controls:n.more).push({entityId:o,name:r})}let i=(o,a)=>o.name.localeCompare(a.name)||o.entityId.localeCompare(a.entityId);return n.controls.sort(i),n.more.sort(i),n}function ye(t,e){let n=[...e.controls,...e.more].map(i=>i.entityId);return t.picked===void 0?e.controls.map(i=>i.entityId):n.filter(i=>t.picked.includes(i))}function Il(t,e,n,i){let o=ye(t,e),a=i?[...o.filter(d=>d!==n),n]:o.filter(d=>d!==n),{note:s,...r}=t;return{...r,picked:a}}var ta=12;function we(t){let e=t.speakers??[],n=e.map(a=>a.entity_id),i=e.filter(a=>a.on===!0).map(a=>a.entity_id),o=i.length===0?n:i;return(t.pickedSpeakers===void 0?o:n.filter(a=>t.pickedSpeakers.includes(a))).slice(0,ta)}function Cl(t,e,n){let i=we(t),{note:o,...a}=t;return{...a,pickedSpeakers:n?[...i.filter(s=>s!==e),e]:i.filter(s=>s!==e)}}var na="wa-new-page-devices",en;function Ol(t){try{let e=(t??globalThis.localStorage)?.getItem(na),n=e?JSON.parse(e):void 0;if(Array.isArray(n))return n.filter(i=>typeof i=="string")}catch{}return en===void 0?void 0:[...en]}function Dl(t,e){en=[...t];try{(e??globalThis.localStorage)?.setItem(na,JSON.stringify(t))}catch{}}function ws(t,e,n){let i=t.filter(o=>n?.(o.ownerId)!==!0);return e===void 0?i.map(o=>o.ownerId):i.filter(o=>e.some(a=>y(a,o.ownerId))).map(o=>o.ownerId)}var Rl="Ticked like your last new page.",Wl="Ticked for the watch you just paired.";function El(t,e,n){return["watch","iphone"].flatMap(i=>{let o=t.filter(a=>a.kind===i);return ws(o,e?.some(a=>o.some(s=>y(a,s.ownerId)))===!0?e:void 0,n)})}function Ml(t,e,n,i){return{name:t,busy:!1,owners:e,start:"empty",...n===void 0?{}:{ticksHint:n},...i===void 0?{}:{forKind:i}}}function Nl(t,e,n,i){let o=i?e.filter(a=>y(a.ownerId,n)||t.owners.some(s=>y(s,a.ownerId))).map(a=>a.ownerId):t.owners.filter(a=>!y(a,n));return{...t,owners:o}}function ia(t,e){return t.start==="ready"?e.ready?.find(n=>n.kind===t.ready):void 0}function tn(t,e,n){let i=ie(t,e,n);return n.filter(o=>i.includes(o.kind)&&t.owners.some(a=>y(a,o.ownerId)))}function Ze(t,e){return t.fromPage===void 0?void 0:e.pages.find(n=>y(n.id,t.fromPage))}function ie(t,e,n){if(t.start==="map")return["iphone"];if(t.forKind!==void 0)return t.forKind==="both"?["iphone","watch"]:[t.forKind];let i=a=>["watch","iphone"].filter(s=>a.some(r=>r.kind===s)),o=i(n.filter(a=>t.owners.some(s=>y(s,a.ownerId))));if(o.length>0)return o;if(t.start==="page"){let a=Ze(t,e)?.deviceKind;if(a!==void 0)return[a]}if(t.start==="shared"){let a=J(t.shared??"");if(a.ok&&a.share.deviceKind!==void 0)return[a.share.deviceKind]}return[i(n)[0]??"watch"]}function _l(t,e,n){if(t.start!=="page")return!1;let i=Ze(t,e)?.deviceKind;return i!==void 0&&i!==n}function et(t,e){if(t.name.trim()==="")return"Type a name to start.";if(t.start==="ready"){let n=ia(t,e);if(n===void 0)return"Pick a ready-made page.";if(!n.ready)return n.why??"Your home has nothing for this page yet.";let i=ro(tn(t,e,e.devices??[]));if(i!==void 0)return i}if(t.start==="room"){if(t.areaId===void 0)return"Pick a room.";if(ye(t,Xe(e.hass,t.areaId)).length===0)return"Tick something in the room."}if(t.start==="music"){if(t.speakers===void 0)return aa(t);if(t.speakers.length===0)return"Home Assistant has no speaker yet.";if(we(t).length===0)return"Tick at least one speaker."}if(t.start==="page"&&(t.fromPage===void 0||Ze(t,e)===void 0))return"Pick a page to start from.";if(t.start==="map"&&e.mapFloorId===void 0)return e.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(t.start==="shared"){let n=J(t.shared??"");if(!n.ok)return n.error}}function Kl(t,e,n,i){if(et(t,e)!==void 0)return;let o={page_id:n.toUpperCase(),name:t.name.trim(),device_kind:i},a=ia(t,e);if(a!==void 0)return{...o,...lo(a,t.readyPicks)};if(t.start==="room"){let s=tn(t,e,e.devices??[]).filter(r=>r.kind===i).every(qe);return{...o,kind:"room",area_id:t.areaId,entity_ids:ye(t,Xe(e.hass,t.areaId)),live:s}}if(t.start==="music")return{...o,kind:"music",entity_ids:we(t)}}function Hl(t,e,n,i,o){if(et(t,e)!==void 0)return;let a=t.name.trim(),s=n.toUpperCase();if(t.start==="map")return{schemaVersion:1,pages:[hi(s,a,e.mapFloorId)]};if(t.start==="shared"){let d=J(t.shared??"");return d.ok?{schemaVersion:1,pages:[st(Go(d.share,t.sharedPicks??{},i),s,a)]}:void 0}if(t.start==="page"){let d=Ze(t,e);return{schemaVersion:1,pages:[st(se(d.item,i),s,a)]}}if(t.start==="room"||t.start==="music"||t.start==="ready"){if(o===void 0)return;let d={states:e.hass?.states??{},...e.hass?.entities===void 0?{}:{entities:e.hass.entities}};return{schemaVersion:1,pages:[Xo(o,d)]}}let r={schemaVersion:1,pages:[yn(s,a)]};return t.start==="auto"?Ci(r,s):r}function vs(t,e,n){let i=et(t,e);if(i!==void 0)return i;let o=t.name.trim(),a=ie(t,e,n),s=tn(t,e,n),r=s.length===0?"on no device yet. Tick a device any time.":s.length===1?`on ${s[0].name}.`:`on ${s.length} devices.`;if(t.start==="room"){let d=ye(t,Xe(e.hass,t.areaId)).length;return`${o}, ${d} ${d===1?"thing":"things"}, ${r}`}if(t.start==="music"){let d=we(t).length;return`${o}, ${d} ${d===1?"speaker":"speakers"}, ${r}`}if(t.start==="shared"){let d=J(t.shared??""),c=d.ok?Yt(d.share,e.hass?.states??{}).tiles:0;return`${o}, ${c} ${c===1?"tile":"tiles"}, ${r}`}return t.start==="ready"?`${o}, ${a.length>1?"a page for each, ":""}filled from your home, ${r}`:t.start==="map"?`${o}, a map page ${r}`:a.length>1?`${o}, a page for the watch and one for the ${R("iphone",n)}, ${r}`:`${o}, ${t.start==="auto"?"an auto page":"a page"} ${r}`}var bs={empty:"Empty",room:"Room",music:"Music",page:"From a page",auto:Pt.kind,map:"Home map",shared:"Paste a page",ready:"Ready-made"};function ea(t,e){switch(t){case"empty":return"Add tiles yourself.";case"room":return"Everything in one room, already in place.";case"music":return"What plays, your speakers and search.";case"page":return"A copy of a page's tiles, to change on its own.";case"auto":return Pt.note;case"map":return e??"On the iPhone the whole page is your home's live map. The watch shows it as one tile.";case"shared":return"A page someone shared with you.";case"ready":return"Filled with your own devices."}}function ks(t){return t==="room"?"home":t==="music"?"music":t==="page"?"duplicate":t==="auto"?"states":t==="map"?"place":t==="shared"?"paste":"grid"}function oa(t,e,n,i,o,a){return l`<label class="np-check" title=${n}>
    ${Xi(t.icons,t.hass?.states??{},n)}
    <span class="np-check-t"><span class="np-check-n">${i}</span><span class="np-check-k">${be(A(n))}</span></span>
    <input type="checkbox" .checked=${G(e)} ?disabled=${o} @change=${s=>a(s.target.checked)} />
    <span class="np-check-m" aria-hidden="true">${v("check")}</span>
  </label>`}function Zt(t,e,n){return l`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${t}</span>
    <span class="new-step-title">${e}</span>
    <span class="new-step-hint">${n}</span>
  </div>`}function xs(t){return t?l`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:l`<span class="pick-tick off" aria-hidden="true"></span>`}function Ps(t,e,n){let i=R("iphone",e.devices),o=[["iphone",i.startsWith("i")?i:"Phone"],["watch","Watch"],["both","Both"]];return l`<div class="np-for">
      <div class="np-seg" role="radiogroup" aria-label="What the page is for">${o.map(([a,s])=>l`<button type="button" role="radio"
        class=${t.forKind===a?"on":""} aria-checked=${t.forKind===a?"true":"false"} data-for=${a} ?disabled=${t.busy}
        @click=${()=>n.onFor(a)}>${s}</button>`)}</div>
      ${t.forKind==="both"?l`<p class="np-none">Both makes two pages, one for each. You can change them apart.</p>`:h}
    </div>`}function $s(t,e,n,i,o,a){return l`<button type="button" class="np-chip ${t?"on":""}" aria-pressed=${t?"true":"false"} data-owner=${e.ownerId}
    title=${a??h} style=${n===void 0?h:`--c:${n}`} ?disabled=${i} @click=${()=>o(!t)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${e.name}</span>
  </button>`}function Ss(t,e,n){let i=t.forKind===void 0?void 0:ie(t,e,e.devices),o=(a,s)=>{let r=i?.includes(a)===!1?[]:e.devices.filter(d=>d.kind===a);return r.length===0?h:l`<div class="np-group" role="group" aria-label=${s}>
      <span class="np-kind">${v(a==="iphone"?"phone":"watch")}<span>${s}</span></span>
      <div class="np-chips">${r.map(d=>{let c=e.locked?.(d.ownerId);return $s(t.owners.some(p=>y(p,d.ownerId)),d,e.colorOf?.(d.ownerId),t.busy||c!==void 0,p=>n.onDevice(d.ownerId,p),c)})}</div>
    </div>`};return l`<div class="np-devices">${o("watch","Watches")}${o("iphone",V("iPhones","Phones"))}</div>`}function Ts(t,e,n){let i=ys(e.hass);if(i.length===0)return l`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let o=Xe(e.hass,t.areaId),a=new Set(ye(t,o)),s=r=>r.map(d=>oa(e,a.has(d.entityId),d.entityId,d.name,t.busy,c=>n.onEntity(d.entityId,c)));return l`<label class="np-area"><span>Room</span>
      <select ?disabled=${t.busy} @change=${r=>n.onArea(r.target.value)}>
        <option value="" ?selected=${t.areaId===void 0} disabled>Pick a room</option>
        ${i.map(r=>l`<option value=${r.id} ?selected=${r.id===t.areaId}>${r.name}</option>`)}
      </select></label>
    ${t.areaId===void 0?h:l`<div class="np-room">
      ${o.controls.length===0?l`<p class="np-none">Nothing to tap in this room.</p>`:s(o.controls)}
      ${o.more.length===0?h:l`<p class="np-more">More in this room</p>${s(o.more)}`}
    </div>`}`}function aa(t){return t.note?.kind==="err"?"Home Assistant did not say which speakers it has. Press Music to ask again.":"Looking for your speakers\u2026"}function As(t,e,n){if(t.speakers===void 0)return l`<p class="np-none" role="status">${aa(t)}</p>`;if(t.speakers.length===0)return l`<p class="np-none">Home Assistant has no speaker yet. Add one there first.</p>`;let i=new Set(we(t)),o=i.size>=ta;return l`<div class="np-room">
    ${t.speakers.map(a=>oa(e,i.has(a.entity_id),a.entity_id,a.name,t.busy||o&&!i.has(a.entity_id),s=>n.onSpeaker(a.entity_id,s)))}
  </div>`}function Ls(t,e){return t.deviceKind===void 0||!Gn(e)?t.name:`${t.name} (${R(t.deviceKind,e)})`}function Is(t,e,n){return e.pages.length===0?l`<p class="np-none">Your home has no page to start from yet.</p>`:l`<label class="np-area"><span>Page</span>
    <select ?disabled=${t.busy} @change=${i=>n.onFromPage(i.target.value)}>
      <option value="" ?selected=${t.fromPage===void 0} disabled>Pick a page</option>
      ${e.pages.map(i=>l`<option value=${i.id} ?selected=${t.fromPage!==void 0&&y(t.fromPage,i.id)}>${Ls(i,e.devices)}</option>`)}
    </select></label>`}function Cs(t,e,n,i){let o=t.name===""?t.entityId:`${t.name} (${t.entityId})`;return l`<label class="np-miss" title=${t.entityId}>
    <span class="np-miss-n">${o}</span>
    <select ?disabled=${n.busy} aria-label=${`Use for ${o}`} @change=${a=>i.onSharedPick(t.entityId,a.target.value)}>
      <option value="" ?selected=${e===""}>Leave it (shows as missing)</option>
      ${t.choices.map(a=>l`<option value=${a.entityId} ?selected=${a.entityId===e}>${a.name}</option>`)}
    </select>
  </label>`}function Os(t,e){let n=J(t.shared??"");return n.ok?ie(t,e,e.devices).flatMap(i=>Q(Qt(n.share,i).leftOut,i,e.devices)):[]}function Ds(t,e,n){let i=t.shared??"",o=i.trim()===""?void 0:J(i),a=e.hass?.states??{},s=o?.ok===!0?Gt(o.share,a):[],r=d=>{let c=d.target,p=c.files?.[0];c.value="",p!==void 0&&p.text().then(u=>n.onShared(u))};return l`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${G(i)} ?disabled=${t.busy} @input=${d=>n.onShared(d.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${t.busy} @change=${r} /></label>
      ${o===void 0?l`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:o.ok?l`<span class="np-none">${[Bo(Yt(o.share,a)),...Os(t,e)].join(" ")}</span>`:l`<span class="np-none np-bad">${o.error}</span>`}
    </div>
    ${s.length===0?h:l`<div class="np-room np-misses">
      ${s.map(d=>Cs(d,t.sharedPicks?.[d.entityId]??"",t,n))}
    </div>`}`}function Fl(t,e,n){let i=et(t,e),o=["empty","room","music","page","shared","auto","map"],a=e.devices.length>0,s=ie(t,e,e.devices).length>1?"Make both pages":"Make the page";return l`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>n.onClose()}
    @cancel=${r=>{r.preventDefault(),t.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${r=>{r.preventDefault(),i===void 0&&!t.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="new-head-note">${a?"Name it, tick its devices, pick a start.":"Name it, pick a start."}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${t.busy} @click=${()=>n.onClose()}>${v("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${Zt(1,"Name it","The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${G(t.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${t.busy} @input=${r=>n.onName(r.target.value)} />
        </section>
        ${a?l`<section class="new-step np-step-devices">
          ${Zt(2,t.forKind===void 0?"Which devices":"What it is for",t.ticksHint??"The devices that show it. Change it any time.")}
          ${t.forKind===void 0?h:Ps(t,e,n)}
          ${Ss(t,e,n)}
          ${e.waitOuts??h}
        </section>`:h}
        <section class="new-step step-shapes">
          ${Zt(a?3:2,"How it starts","Empty, from something you have, or a ready-made page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${o.map(r=>{let d=t.start===r,c=r==="map"&&e.mapFloorId===void 0;return l`<button type="button" class="shape-card np-start ${d?"on":""}" role="radio" aria-checked=${d?"true":"false"}
                data-start=${r} ?disabled=${t.busy||c} title=${ea(r,e.mapRefusal)} @click=${()=>n.onStart(r)}>
                ${r==="map"?yi("ALPHA"):h}
                <span class="shape-arts">${v(ks(r))}</span>
                <span class="shape-card-name">${bs[r]}</span>
                <span class="shape-card-note np-start-n">${ea(r,r==="map"?e.mapRefusal:void 0)}</span>
                ${xs(d)}
              </button>`})}
          </div>
          ${t.start==="room"?Ts(t,e,n):t.start==="music"?As(t,e,n):t.start==="page"?Is(t,e,n):t.start==="shared"?Ds(t,e,n):h}
          ${uo({pages:e.ready,on:t.start==="ready"?t.ready:void 0,picks:t.readyPicks,kinds:ie(t,e,e.devices),busy:t.busy,icons:e.icons,onPage:n.onReady,onPick:n.onReadyPick,...e.readyPicture===void 0?{}:{picture:e.readyPicture}})}
        </section>
        ${t.note===void 0?h:l`<p class="lt-line ${t.note.kind}" role="status">${t.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${vs(t,e,e.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${i!==void 0||t.busy} title=${i??s}>${t.busy?"Making\u2026":s}</button>
      </div>
    </form>
  </dialog>`}function ql(t){let e=t?.querySelector?.(ms);e&&(!e.open&&typeof e.showModal=="function"&&e.showModal(),e.querySelector("input.new-name")?.select())}var jl=T`
  ${Zi}
  ${ho}
  /* Wider than New menu, so the starts sit in one row. */
  dialog.lib-new.lib-new-page { width: min(880px, calc(100vw - 32px)); }
  /* Step 2, the devices, in blue between the name's accent and the start's green. */
  .lib-new .new-step.np-step-devices {
    background: color-mix(in srgb, var(--wa-hue-blue, #5e9beb) 10%, var(--wa-card));
    border-color: color-mix(in srgb, var(--wa-hue-blue, #5e9beb) 30%, var(--wa-line));
  }
  .lib-new .np-step-devices .new-step-num { background: var(--wa-hue-blue, #5e9beb); }
  .np-devices { display: flex; flex-direction: column; gap: 10px; }
  .np-group { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .np-kind { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .np-kind svg { width: 13px; height: 13px; }
  /* iPhone, Watch or Both. */
  .np-for { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .np-seg { display: inline-flex; gap: 2px; padding: 3px; border-radius: 11px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
  .np-seg button {
    height: 28px; padding: 0 14px; border: 0; border-radius: 8px; background: none; color: var(--wa-muted);
    font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  }
  .np-seg button:hover:not(:disabled) { color: var(--wa-ink); }
  .np-seg button.on { background: var(--wa-card); color: var(--wa-ink); font-weight: 600; box-shadow: 0 1px 3px rgb(0 0 0 / .22), inset 0 0 0 1px var(--wa-line); }
  .np-seg button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .np-seg button:disabled { cursor: default; }
  /* A device chip: its dot and name, tinted in its color while ticked. */
  .np-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .np-chip {
    display: inline-flex; align-items: center; gap: 7px; height: 28px; max-width: 100%; box-sizing: border-box; padding: 0 12px 0 10px;
    border-radius: 999px; border: 1px solid var(--wa-line-strong); background: var(--wa-raised, var(--wa-card)); color: var(--wa-muted);
    font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer;
    transition: border-color .12s ease-out, background-color .12s ease-out, color .12s ease-out;
  }
  .np-chip:hover:not(:disabled) { color: var(--wa-ink); border-color: color-mix(in srgb, var(--c, var(--wa-accent)) 55%, var(--wa-line-strong)); }
  .np-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .np-chip.on {
    color: var(--wa-ink);
    background: color-mix(in srgb, var(--c, var(--wa-accent)) 22%, var(--wa-card));
    border-color: color-mix(in srgb, var(--c, var(--wa-accent)) 70%, transparent);
  }
  .np-chip:disabled { opacity: .5; cursor: default; }
  .np-dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--c, var(--wa-muted)); }
  .np-chip:not(.on) .np-dot { opacity: .6; }
  .np-chip-n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* A device to tick, as a row of Add a tile: its symbol, name and kind. */
  .np-check {
    position: relative; display: grid; grid-template-columns: 30px minmax(0, 1fr) 22px; align-items: center; gap: 10px; min-width: 0; min-height: 44px;
    box-sizing: border-box; padding: 5px 8px 5px 6px; border: 1px solid var(--wa-line); border-radius: 12px; background: var(--wa-raised, var(--wa-card));
    color: var(--wa-ink); font-size: 13.5px; cursor: pointer; transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  .np-check:hover { border-color: var(--wa-line-strong); }
  .np-check:has(input:checked) { border-color: color-mix(in srgb, var(--wa-accent) 55%, transparent); background: color-mix(in srgb, var(--wa-accent) 10%, var(--wa-raised, var(--wa-card))); }
  .np-check:has(input:focus-visible) { box-shadow: var(--wa-ring); }
  .np-check:has(input:disabled) { opacity: .5; cursor: default; }
  .np-check input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: inherit; }
  .np-check-t { min-width: 0; display: flex; flex-direction: column; }
  .np-check-n, .np-check-k { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .np-check-n { font-weight: 500; line-height: 1.3; }
  .np-check-k { font-size: 11.5px; line-height: 1.3; color: var(--wa-muted); }
  .np-check-m {
    display: grid; place-items: center; width: 20px; height: 20px; box-sizing: border-box; border-radius: 50%; border: 1.5px solid var(--wa-line-strong); color: transparent;
  }
  .np-check-m > svg.ui-icon { width: 12px; height: 12px; }
  .np-check input:checked + .np-check-m { border-color: transparent; background: var(--wa-accent); color: var(--wa-accent-ink); }
  /* The starts: New menu's kind cards, even across, one height. */
  .np-starts { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
  .lib-new .np-start.shape-card { width: auto; min-width: 0; justify-content: flex-start; padding: 20px 6px 9px; }
  .lib-new .np-start .shape-arts { height: 28px; }
  .lib-new .np-start .shape-arts svg { width: 22px; height: 22px; }
  .lib-new .np-start:disabled { opacity: .5; }
  .np-start-n { display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
  .np-start .beta-pill { position: absolute; top: 5px; left: 6px; margin-left: 0 !important; }
  @media (max-width: 760px) {
    .np-starts { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }
  @media (max-width: 400px) {
    .np-starts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .np-area { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--wa-muted); }
  .np-area select {
    flex: 1; min-width: 0; height: 30px; padding: 0 8px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 13px; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
  .np-room {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); align-content: start; gap: 6px;
    max-height: 300px; overflow-y: auto; margin: -3px; padding: 3px;
  }
  .np-room > :is(.np-more, .np-none) { grid-column: 1 / -1; }
  .np-more { margin: 8px 0 0; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .np-none { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .np-bad { color: var(--wa-danger, #d33); }
  .np-paste {
    width: 100%; box-sizing: border-box; min-height: 96px; max-height: 200px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .np-paste-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .np-file { cursor: pointer; display: inline-flex; align-items: center; }
  .np-misses { grid-template-columns: minmax(0, 1fr); }
  .np-miss { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 8px; font-size: 12.5px; }
  .np-miss-n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .np-miss select {
    min-width: 0; height: 28px; padding: 0 6px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 12.5px; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
`;export{Xi as a,Zi as b,eo as c,Ys as d,to as e,He as f,Qs as g,oo as h,Js as i,Xs as j,Zs as k,er as l,tr as m,nr as n,ir as o,or as p,ar as q,sr as r,rr as s,dr as t,cr as u,lr as v,pr as w,ur as x,hr as y,gr as z,fr as A,mr as B,yr as C,wr as D,vr as E,br as F,kr as G,xr as H,Pr as I,$r as J,Sr as K,Tr as L,ha as M,Er as N,Mr as O,ga as P,Nr as Q,Fe as R,_r as S,ma as T,va as U,Vr as V,Br as W,td as X,lo as Y,Mt as Z,hd as _,ze as $,Ra as aa,xo as ba,$o as ca,_a as da,P as ea,Ud as fa,me as ga,Ro as ha,N as ia,No as ja,ic as ka,Fo as la,pc as ma,Vo as na,bc as oa,kc as pa,J as qa,Gt as ra,xc as sa,Ac as ta,Lc as ua,Ic as va,Nc as wa,_c as xa,Kc as ya,Hc as za,Fc as Aa,qc as Ba,jc as Ca,zc as Da,el as Ea,tl as Fa,fs as Ga,nl as Ha,il as Ia,ol as Ja,al as Ka,sl as La,rl as Ma,Yc as Na,Qc as Oa,Xo as Pa,Al as Qa,Ll as Ra,ys as Sa,Xe as Ta,Il as Ua,Cl as Va,Ol as Wa,Dl as Xa,ws as Ya,Rl as Za,Wl as _a,El as $a,Ml as ab,Nl as bb,ie as cb,_l as db,et as eb,Kl as fb,Hl as gb,Fl as hb,ql as ib,jl as jb};
