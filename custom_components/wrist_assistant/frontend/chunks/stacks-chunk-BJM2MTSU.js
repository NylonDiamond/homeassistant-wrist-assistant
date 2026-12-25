import{v as ao}from"./stacks-chunk-HMZOV4TP.js";import{a as so,c as lo,d as ie,h as co,j as po,k as Et}from"./stacks-chunk-5PJBK5KZ.js";import{Aa as to,Ha as Dt,Ia as je,Ja as no,La as ze,bb as io,cb as oo,db as ro,w as Zi,za as eo}from"./stacks-chunk-O5HGGI3Q.js";import{a as ji,b as Fe,l as He,m as zi,o as Ui}from"./stacks-chunk-F22H26SP.js";import{D as go}from"./stacks-chunk-OX4BMDHY.js";import{r as Wt,u as uo}from"./stacks-chunk-XIMD3GNQ.js";import{e as Hi,g as qi}from"./stacks-chunk-UYLMCXV6.js";import{Fa as Ei,Ga as Wi,Ka as Mi,Na as Ni,Oa as _i,Pa as Ki,S as Ri,Ta as Fi,W as Di,a as _e,h as Ci}from"./stacks-chunk-KCGFLK22.js";import{B as ue,E as Ke,Kd as It,Uj as Xi,ai as Ct,bi as Gi,hj as Rt,jj as Yi,ki as Bi,lj as qe,mj as Qi,nj as Ji,rh as Vi,z as pe}from"./stacks-chunk-GE6N2ETC.js";import{Ia as ho,_a as fo}from"./stacks-chunk-H4NIVUGG.js";import{d as Ii}from"./stacks-chunk-6TGOIEZR.js";import{a as ai}from"./stacks-chunk-VK3J5KGL.js";import{d as Ai,e as Oi,q as Ot}from"./stacks-chunk-26FJGIL4.js";import{A as j,B as Tt,D as Lt,E as Me,L as vi,M as bi,N as ki,O as xi,S as Pi,T as $i,U as Si,aa as Q,b as $t,ba as At,ca as Ti,da as Ne,i as mi,ja as Li,k as yi,m as wi,o as le,u as St,z as ce}from"./stacks-chunk-BBBYKQF4.js";import{k as oi}from"./stacks-chunk-EYJBNZCL.js";import{Bb as Ee,Cb as vt,Db as bt,Eb as si,Fb as di,Hb as kt,Ib as li,Jb as ci,Nb as xt,d as ne,lb as wt,mb as $,yb as Re,zb as De}from"./stacks-chunk-Z5ZKXLCI.js";import{a as Y,j as ri}from"./stacks-chunk-HG7G4FWA.js";import{b as M,c as re}from"./stacks-chunk-IC6NNBQN.js";import{Lh as b,hg as Ie,mg as ti,ng as ni,pf as bn,qf as kn,wg as q,xg as Ce}from"./stacks-chunk-KE44YIOZ.js";import{X as w,aa as ui,da as hi,ea as fi,ga as Pt,la as gi,va as We}from"./stacks-chunk-5TO7LD3W.js";import{d as E,f as pi,g as K}from"./stacks-chunk-NVJUZTQC.js";import{B as xn,Ea as pt,G as ct,H as Pn,I as $n,Jc as Jn,Tc as Xn,Uc as yt,Vc as Zn,Wc as ei,ba as Sn,l as G}from"./stacks-chunk-DNNPUVBD.js";import{b as ii}from"./stacks-chunk-MK36K5LQ.js";import{b as T,f as c,g as yn,h as wn,i as h,l as vn}from"./stacks-chunk-GHN5HH5K.js";import{Gd as Gn,Hd as Bn,Jd as Yn,Kd as Qn,ad as gt,bd as Ae,d as B,ed as Mn,fd as Nn,gd as mt,h as Dn,hd as _n,jd as Kn,md as Fn,nd as Hn,od as qn,pd as jn,qd as zn,rd as Un,sd as Oe,td as de,u as En,ud as Vn,w as Wn,x as ft}from"./stacks-chunk-XRACYBPP.js";import{B as An,I as $e,J as On,L as In,O as Se,R as Cn,S as Rn,T as Te,X as se,Y as Le,j as C,k as Tn,l as ae,m as D,n as ut,o as Pe,v as I,w as L,x as Ln,y as ht}from"./stacks-chunk-AMEPJECS.js";import{a as O}from"./stacks-chunk-2SQX62BC.js";var z=17;function Mt(e,t,n){let i=t===void 0?void 0:e?.render(t,z,"#ffffff");return c`<span class="at-chip" style=${`--k:${Rn(Cn(n),"#8E8E93")}`}>
    <svg width=${z} height=${z} viewBox=${`0 0 ${z} ${z}`} aria-hidden="true">${i??yn`<circle cx=${z/2} cy=${z/2} r=${z/5} fill="#ffffff" />`}</svg>
  </span>`}function mo(e,t,n,i){let o=Re(Ee({states:t},n),i);return Mt(e,o.icon,o.color)}var yo=T`
  .at-chip {
    flex: none; width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--k, #8E8E93) 62%, #17191d);
  }
  .at-chip > svg { width: 17px; height: 17px; display: block; }
`;function Ir(e,t){return e.name.localeCompare(t.name)}function Cr(e){let{hass:t,onPage:n,hidden:i}=e,o={},r=new Map,a=0;for(let[g,u]of Object.entries(t.states??{})){if(u===void 0)continue;let y=De(g);if(y===void 0){a+=1;continue}i?.has(g)===!0&&!n.has(g)||(r.set(g,On(y.domain)),o[g]=u)}let s=_i(t),d=g=>({...g,kind:r.get(g.entityId)??""}),l=Ni(o,void 0,s).map(d),p=new Map;for(let g of l)p.set(g.kind,(p.get(g.kind)??0)+1);let f=[...p].map(([g,u])=>({name:g,count:u})).sort(Ir);return{candidates:l,kinds:f,leftOut:a}}function Ss(e,t,n,i){let o=n===""?e:e.filter(r=>r.kind===n);return Ki(o,t,Number.POSITIVE_INFINITY,i===void 0?void 0:r=>r.area===i)}var wo=class{constructor(){this.ids=[];this.names=[];this.registries=[];this.shownKey=""}poolFor(t){let{hass:n}=t,i=[],o=[];for(let d in n.states)i.push(d),o.push(n.states[d]?.attributes?.friendly_name);let r=[n.entities,n.devices,n.areas],a=[...t.onPage].filter(d=>t.hidden?.has(d)===!0).sort().join(`
`);return this.pool!==void 0&&a===this.shownKey&&t.hidden===this.hidden&&Nt(i,this.ids)&&Nt(o,this.names)&&Nt(r,this.registries)||(this.pool=Cr(t),this.ids=i,this.names=o,this.registries=r,this.shownKey=a,this.hidden=t.hidden),this.pool}};function Nt(e,t){if(e.length!==t.length)return!1;for(let n=0;n<e.length;n+=1)if(e[n]!==t[n])return!1;return!0}var Ve=60;function Ts(e,t,n){let i=Math.max(t,Ve),o=n>=0?Math.ceil((n+1)/Ve)*Ve:0;return Math.min(e,Math.max(i,o))}function Rr(e,t,n){return n===0?-1:Math.max(0,Math.min(n-1,e+t))}function ko(e,t,n){if(n.length===0)return-1;let i=n[t];if(i===void 0)return 0;if(e==="ArrowLeft"||e==="ArrowRight")return Rr(t,e==="ArrowLeft"?-1:1,n.length);let o=e==="ArrowDown",r=p=>o?p>i.top+1:p<i.top-1,a=n.map((p,f)=>({b:p,i:f})).filter(({b:p})=>r(p.top));if(a.length===0)return t;let s=a.reduce((p,f)=>o?Math.min(p,f.b.top):Math.max(p,f.b.top),o?1/0:-1/0),d=p=>p.left+p.width/2,l=p=>Math.abs(d(p)-d(i));return a.filter(({b:p})=>Math.abs(p.top-s)<=1).reduce((p,f)=>l(f.b)<l(p.b)?f:p).i}function Ls(e,t){return e.findIndex(n=>!t.has(n.entityId))}var As={label:Dr("designer"),hint:"Draw the tile yourself in the complication editor: values, gauges, charts, lists and taps"};function Dr(e){return ht[e]??e}var R=e=>ht[e]??e,vo=e=>Re({entityId:e},void 0).icon,Os=[{key:"musicHub",label:R("music_hub"),chip:"Media",icon:$.musicHub.add.icon,hint:"Now playing, on your Music Assistant speakers",done:`Added a ${R("music_hub")} tile.`},{key:"template",label:R("template"),chip:"Others",icon:$.template.add.icon,hint:"Shows text from a Home Assistant template",done:`Added a ${R("template")} tile.`},{key:"assist",label:R("assist"),chip:"Others",icon:vo(vt),hint:"Ask Home Assistant's Assist by voice",done:`Added an ${R("assist")} tile.`},{key:"speak",label:R("speak_message"),chip:"Others",icon:vo(bt),hint:"Says a message out loud on your speakers",done:`Added a ${R("speak_message")} tile. Pick its speakers in the tile's settings before saving.`},{key:"pointControl",label:R("point_control"),chip:"Others",icon:$.pointControl.add.icon,hint:"Aim at a device to control it",done:`Added a ${R("point_control")} tile.`},{key:"leaving",label:$.house.add.leaving.customLabel,chip:"Others",icon:$.house.add.leaving.icon,hint:"Turns off lights, fans and players, with Undo",done:`Added the ${$.house.add.leaving.customLabel} tile.`},{key:"hush",label:$.house.add.hush.customLabel,chip:"Others",icon:$.house.add.hush.icon,hint:"Quiets the players, and plays them again",done:`Added the ${$.house.add.hush.customLabel} tile.`},{key:"lockup",label:$.house.add.lockup.customLabel,chip:"Others",icon:$.house.add.lockup.icon,hint:"Locks up and arms, after a look at what is open",done:`Added the ${$.house.add.lockup.customLabel} tile.`},{key:"check",label:$.house.add.check.customLabel,chip:"Others",icon:$.house.add.check.icon,hint:"Low batteries, offline devices, updates, backups",done:`Added the ${$.house.add.check.customLabel} tile.`}],Is={spacer:{label:R("spacer"),icon:void 0,hint:"Empty space between tiles",also:"spacer"},header:{label:R("divider"),icon:void 0,hint:"A line across the page, with a title if you like"},pageLink:{label:R("page"),icon:wt.pageLink.icon,hint:"Goes to another page"},peekLink:{label:R("show_page"),icon:wt.peekLink.icon,hint:"Opens a page over this one for a quick look"},httpAction:{label:R("http_action"),icon:kt("httpAction").icon,hint:"Runs one of your HTTP actions"},statusPage:{label:R("status_page"),icon:kt("statusPage").icon,hint:"Opens one of your status pages"}};function Cs(e){return e.startsWith("live:")?Nn(e.slice(5)):void 0}var Er="Other tiles",Rs={rooms:"Rooms and scenes",lights:"Lights and shades",doors:"Doors and locks",warm:"Warm and cool",music:"Music and TV",people:"People",safety:"Cameras and safety",energy:"Energy and water",sky:"Sky and weather",time:"Days and time",things:"Things you have",any:"For anything",go:"Go somewhere",layout:"Layout",house:"House buttons",do:"Do something",show:"Show something"},Ge=[{key:"rooms",boards:[1,10,23],faces:["nursery"]},{key:"lights",boards:[31,32,41]},{key:"doors",boards:[35,42]},{key:"warm",boards:[9,34,43]},{key:"music",boards:[36,44,45]},{key:"people",boards:[15,46]},{key:"safety",boards:[7,18,47]},{key:"energy",boards:[21,48]},{key:"sky",boards:[49],faces:["sunpath"]},{key:"time",boards:[37,50]},{key:"things",boards:[22,33,38,51]},{key:"any",boards:[52],faces:["count","head"]}],Ds=Ge.map(e=>e.key);function Wr(e){return(Ge.find(t=>t.faces?.includes(e.id))??Ge.find(t=>e.board!==null&&t.boards.includes(e.board)))?.key??"things"}var Es=4;function Mr(){let e=Hn();return Ge.map(({key:t})=>({key:t,cards:e.filter(n=>Wr(n)===t).map(n=>`live:${n.id}`)}))}var bo=12;function Ws(e,t,n,i){let o=e.trim().toLowerCase().split(/\s+/).filter(a=>a!=="");return o.join("").length<3?[]:Mn.filter(a=>{let s=a.name.toLowerCase();return o.every(d=>s.includes(d))&&!a.fits.some(d=>d.none)&&(i.later||!Oe(a))&&Ke(n,a)}).slice(0,bo).flatMap(a=>{let s=a.fits.some(p=>p.roles!==void 0),d=t.filter(p=>Kn(a,pe(n,p.entityId),s?ue(n,p.entityId):[])),l=[...d.filter(p=>p.area===i.room),...d.filter(p=>p.area!==i.room)].slice(0,bo);return l.length===0?[]:[{face:a,devices:l}]})}var Ms=[...Mr(),{key:"go",cards:["pageLink","peekLink","statusPage"]},{key:"layout",cards:["spacer","header"]},{key:"house",cards:["leaving","hush","lockup","check"]},{key:"do",cards:["assist","speak","httpAction","pointControl"]},{key:"show",cards:["musicHub","template","homeMap","mapPage","designer"]}];function Ns(e,t,n){let i=e.trim().toLowerCase().split(/\s+/).filter(r=>r!=="");if(i.length===0)return!0;let o=`${t.label} ${t.hint} ${t.also??""} ${n}`.toLowerCase();return i.every(r=>o.includes(r))}function _s(e,t){return e<=0?"":t?"On the page":`${e} on the page`}var Ks="On this page",Fs="Added";function Hs(e,t,n){let i=e.trim().toLowerCase();return i===""||!t.some(o=>o.toLowerCase().startsWith(i))?!1:!n.some(o=>o.name.toLowerCase().startsWith(i))}var qs=24,js="addTile:maybe",zs={title:"Add a tile",back:"Page",backTitle:"Back to the page's settings",start:"Click a device to see its looks, or drag it onto the page",startTouch:"Tap a device to see its looks",pickLook:"pick a look",looksOpen:"looks open",addFirst:"Add it",takeOut:"Take it out again",undo:"Undo",done:"Done",devices:"Your devices",all:"Add all",add:"Add",cancel:"Cancel",suggested:"Suggested for this page",others:Er,othersLine:"Rooms, energy, links, house actions and more",looks:"Looks",whichDevice:"Which device should it be for?",whichRoom:"Which room is the tile for?",whichCar:"Which car is the tile for?",search:"Search your home",noKinds:"No tile of that name."};function Us(e,t){switch(e){case"template":case"pointControl":return{kind:e};case"musicHub":return{kind:"musicHub",players:li(t)};case"assist":return{kind:"entity",entityId:vt,picker:$.assist.add.picker};case"speak":return{kind:"entity",entityId:bt,picker:$.speak.add.picker};case"leaving":case"hush":case"lockup":case"check":return{kind:"entity",entityId:si[e]}}}function Vs(e,t){if(e==="musicHub"&&t===!1)return ci}function Gs(){return G("iPhone only","Phone only")}function Bs(){return`Only the ${G("iPhone","phone")} draws these. A watch's page cannot have them.`}var Ue=e=>$.phoneTiles[e]?.add.icon,Ys=[{key:"map",label:"Map",icon:Ue("map"),hint:"Shows people and places on a map",done:"Added a Map tile."},{key:"chart",label:"Chart",icon:Ue("chart"),hint:"Graphs a sensor's history",done:"Added a Chart tile."},{key:"textField",label:"Text field",icon:Ue("textField"),hint:"Sends typed text to a Home Assistant entity",done:"Added a Text field tile."},{key:"web",label:"Web card",icon:Ue("web"),hint:"Shows a web page",done:"Added a Web card tile."}];function Qs(e){return{kind:e}}function Js(e,t){switch(e){case"onPage":return t?`${t} is already on this page.`:"That tile is already on this page.";case"smartPage":return"This page fills itself with tiles, so none can be added by hand.";case"mapPage":return"This is a map page: it holds its Home map tile alone, so no tiles can be added. Press Make it a normal page in its settings to add some.";case"systemPage":return"This page belongs to the app, so no tiles can be added to it.";case"noPage":return"This page is gone. It may have been deleted somewhere else.";case"badItems":return"The tiles on this page could not be read, so adding one would lose them."}}var Xs="Not added: a tile is being moved. Try it again.",Zs="This screen is full, so it was not added.",ed="This screen has no room for all of them, so none were added.";function td(e){return`Add ${e} tiles?`}function nd(e){return e<=0?"":e===1?"1 tile added.":`${e} tiles added.`}function id(e,t="watch"){if(e<=0)return;let n=pt(t);return e===1?`1 entity is left out: the ${n} has no tile for its kind.`:`${e} entities are left out: the ${n} has no tile for their kind.`}function od(e,t=Ve){let n=Math.min(e,t);return n===e?`Show ${e} more`:`Show ${n} more (${e} left)`}function rd(e,t,n,i="watch"){return n===0?`Home Assistant has no entity the ${pt(i)} has a tile for.`:e.trim()!==""?t===""?"Nothing matches that search.":"Nothing of that kind matches the search.":t===""?"Nothing to add.":"There is nothing of that kind."}var _t="Plain",xo=e=>`plain:${e}`;function Nr(e){return{key:e.id,name:e.name,hint:e.for,control:Ae,face:e}}function gd(e,t,n=!0){if(_n(t))return{live:[],plain:[]};let i=_r(Fn(pe(e,t),ue(e,t)).filter(s=>(n||!Oe(s))&&Ke(e,s)).map(Nr)),o=Yi({entityId:t},e.states).filter(s=>s.value!==Ae),a=(o.length>0?o:i.length>0?[{value:Rt,label:"Button"}]:[]).map(s=>({key:xo(s.value),name:s.label,hint:Zi(L(t),s.value),control:s.value}));return{live:i,plain:a}}function _r(e){let t=e[0];if(t===void 0)return[];let n=gt.filter(o=>o!==t.face?.feel).flatMap(o=>e.find(r=>r.face?.feel===o)??[]),i=[t,...n];return[...i,...e.filter(o=>!i.includes(o))]}var Be=6,Po={all:!1},Kr={clear:"Clear",real:"Real",fun:"Fun",scenic:"Scenic",numbers:"Numbers"};function $o(e){return gt.map(t=>({feel:t,label:Kr[t],count:e.filter(n=>n.face?.feel===t).length})).filter(t=>t.count>0)}var Kt=e=>e.live.length>Be;function So(e,t,n){if(!Kt(e))return e;if(t.all){let r=t.feel===void 0?[]:e.live.filter(a=>a.face?.feel===t.feel);return r.length===0?e:{live:r,plain:[]}}let i=e.live.slice(0,Be),o=i.some(r=>r.key===n)?void 0:e.live.find(r=>r.key===n);return{live:o===void 0?i:[...i.slice(0,-1),o],plain:e.plain}}function md(e,t){return e.tileControl===Ae?Un(e,t)?.id:xo(qe(e))}function Fr(e,t,n,i,o){let r=ae(t).find(l=>B(l.id,n)),a=r===void 0?void 0:D(r).find(l=>B(l.id,i));if(a===void 0)return t;if(o.face===void 0)return Qi(t,n,i,o.control);let s=I(a),d=Gn(t,n,i,o.face.id,pe(e,s),ue(e,s));for(let[l,p]of Object.entries(zn(a).with)){let f=Vn(o.face,l);if(f===void 0||p.every(u=>f.domains.includes(L(u))))continue;let g=p.filter(u=>f.domains.includes(L(u)));d=Bn(d,n,i,f,g.length===0?null:g)}return d}function yd(e,t,n){let i=Number(n.colSpan)||1,o=Number(n.rowSpan)||1;if(e.face===void 0?Ji(e.control,i,o):qn(e.face,t,i,o))return;let r=Ye(e,t,L(I(n)));return{id:String(n.id??""),cols:r.colSpan,rows:r.rowSpan}}function Ye(e,t,n){if(e.face!==void 0){let[i,o]=e.face.size[t].first;return{colSpan:i,rowSpan:o}}return Fe({id:"",kind:n,...e.control===Rt?{}:{control:e.control}},t)}function wd(e,t,n,i){let o=typeof t.id=="string"&&t.id!==""?t.id:"T",r={pages:[{id:"P",items:[{...t,id:o}]}]};return{...D(ae(Fr(e,r,"P",o,n))[0])[0],gridCol:0,gridRow:0,...Ye(n,i,L(I(t)))}}function Ft(e,t,n){let{colSpan:i,rowSpan:o}=Ye(e,t,n);return i>=o*1.9}function To(e,t,n){return t==="iphone"&&Ye(e,t,n).colSpan>9&&!Ft(e,t,n)}var Lo="240px",Hr=7,qt=new WeakMap,jt;function qr(e,t){return typeof IntersectionObserver>"u"?!1:(jt??=new IntersectionObserver(n=>{for(let i of n)qt.get(i.target)?.(i.isIntersecting)},{rootMargin:Lo,scrollMargin:Lo}),qt.set(e,t),jt.observe(e),!0)}function jr(e){qt.delete(e),jt?.unobserve(e)}var he=new Set,Ht=0;function zr(e){if(he.add(e),Ht!==0)return;let t=()=>{let n=performance.now()+Hr;for(let i of he)if(he.delete(i),i(),performance.now()>=n)break;Ht=he.size>0?requestAnimationFrame(t):0};Ht=requestAnimationFrame(t)}var zt=class extends ai{constructor(){super(...arguments);this.seen=!1;this.stale=!0;this.job=()=>{!this.isConnected||!this.seen||!this.stale||this.draw===void 0||(this.stale=!1,this.setValue(this.draw()))}}render(n,i){return i()}update(n,[i,o]){let r=this.deps,a=r!==void 0&&r.length===i.length&&i.every((s,d)=>Object.is(s,r[d]));return this.deps=i,this.draw=o,a||(this.stale=!0),this.el===void 0&&n.parentNode instanceof Element&&this.look(n.parentNode),!this.stale||!this.seen&&this.el!==void 0?wn:(this.stale=!1,o())}look(n){qr(n,o=>{this.seen=o,o&&this.stale&&zr(this.job)})&&(this.el=n)}disconnected(){this.el!==void 0&&jr(this.el),this.seen=!1,he.delete(this.job)}reconnected(){this.el!==void 0&&this.look(this.el)}},Qe=ii(zt);var Ur=2.6;function Vr(e,t,n){let i=e?.(t.page),o=i?.layout.tiles??[];if(i===void 0||o.length===0)return;let r=Math.min(...o.map(m=>m.x)),a=Math.min(...o.map(m=>m.y)),s=Math.max(...o.map(m=>m.x+m.width))-r,d=Math.max(...o.map(m=>m.y+m.height))-a;if(!(s>0&&d>0))return;let l=Math.min(n.width/s,n.height/d,Ur),p={...i.input(l),kindOnly:!0},f=t.states??{},g=t.pages??[],u=t.templates??new Map,y=Object.keys(f),v=y.length===0&&u.size===0&&g.length===0?p:{...p,pages:[...p.pages,...g],states:{...p.states,...f},testedIds:new Set([...p.testedIds??[],...y]),templates:new Map([...p.templates??[],...u])},x=m=>Math.round(m*l*100)/100;return c`<span class="at-pic" style=${`width:${x(s)}px;height:${x(d)}px`}>${o.map(m=>c`<span
    class="at-pic-tile ${t.outline===!0&&m.tile.id===t.tile.id?"outline":""}"
    style=${`left:${x(m.x-r)}px;top:${x(m.y-a)}px;width:${x(m.width)}px;height:${x(m.height)}px`}>${Xi(m.tile,{width:m.width,height:m.height},v,i.layout.unit)}</span>`)}</span>`}var Ut={one:{width:112,height:92},wide:{width:244,height:92},big:{width:244,height:158}},Vt={all:"All looks",fewer:"Fewer looks",kinds:"Kinds of look"};function Gr(e,t,n){if(!Kt(e))return{chips:[],foot:void 0};let i=e.live.length;if(!t.all)return{chips:[],foot:{id:`${n}all`,label:Vt.all,count:i,on:!1,to:{all:!0},says:`All ${i} looks`}};let o=$o(e.live),r=o.find(s=>s.feel===t.feel)?.feel,a=(s,d,l)=>({id:`${n}feel-${s??"all"}`,label:d,count:l,on:r===s,to:{all:!0,...s===void 0?{}:{feel:s}},says:`${d}, ${l} ${l===1?"look":"looks"}`});return{chips:o.length<2?[]:[a(void 0,"All",i),...o.map(s=>a(s.feel,s.label,s.count))],foot:{id:`${n}fewer`,label:Vt.fewer,on:!1,to:Po,says:`Show only the first ${Be}`}}}function Br(e,t){return`${t.name}. ${t.hint}${e.role==="option"&&e.on(t)?" Added.":""}`}function Yr(e,t,n){let i=e.on(t),o=To(t,e.device,e.kind),r=o||Ft(t,e.device,e.kind),a=e.events(t),s=e.role==="radio";return c`<button type="button" role=${e.role} id=${e.id?.(t)??h} data-look=${t.key}
    class="tl-card ${i?"on":""} ${r?"wide":""} ${o?"big":""} ${e.lit?.(t)===!0?"hl":""}" ?disabled=${e.disabled===!0}
    tabindex=${s&&n?"0":"-1"} aria-checked=${s?i?"true":"false":h} aria-selected=${s?h:i?"true":"false"}
    aria-label=${Br(e,t)} title=${t.hint}
    @mousedown=${s?void 0:d=>d.preventDefault()}
    @pointerdown=${a.down} @pointermove=${a.move} @pointerleave=${a.leave} @click=${a.click}>
    <span class="tl-well" style=${`--k:${t.face?.color??"#8E8E93"}`}>${Qe([t.key,...e.deps],()=>{let d=e.sample(t);return(d===void 0?void 0:Vr(e.frame,d,o?Ut.big:r?Ut.wide:Ut.one))??c`<span class="tl-none">${b("shape")}</span>`})}</span>
    <span class="tl-name"><span>${t.name}</span>${i?c`<i class="tl-tick" aria-hidden="true">${b("check")}</i>`:h}</span>
  </button>`}function Qr(e,t,n){let i=e==="ArrowLeft"||e==="ArrowUp";if(e==="ArrowLeft"||e==="ArrowRight"){let r=n.map((a,s)=>s).sort((a,s)=>Math.abs(n[a].top-n[s].top)>1?n[a].top-n[s].top:n[a].left-n[s].left);return r[r.indexOf(t)+(i?-1:1)]??(i?-1:n.length)}let o=ko(e,t,n);return o!==t?o:i?-1:n.length}function Gt(e,t){if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key))return;let n=[...e.currentTarget.querySelectorAll(t)],i=n.indexOf(e.target);if(i<0)return;e.preventDefault();let o=n.map(a=>a.getBoundingClientRect()),r=e.key==="Home"?0:e.key==="End"?n.length-1:Qr(e.key,i,o);n[r]?.focus()}function Ed(e){let t=e.open?.now??{all:!0},{live:n,plain:i}=e.open===void 0?e.looks:So(e.looks,t,[...e.looks.live,...e.looks.plain].find(e.on)?.key),{chips:o,foot:r}=e.open===void 0?{chips:[],foot:void 0}:Gr(e.looks,t,e.idStart??"tl-"),a=[...n,...i],s=a.find(e.on)??a[0],d=u=>u.map(y=>Yr(e,y,y===s)),l=e.role==="option",p=n.length>0&&i.length>0,f=(u,y)=>y.length===0?h:c`<div class="tl-grid" role=${l?"group":h} aria-label=${l?u:h}>${d(y)}</div>`,g=(u,y)=>c`<button type="button" class="${y} ${u.on?"on":""} ${e.litId===u.id?"hl":""}" id=${u.id} role=${l?"option":h}
    tabindex=${l?"-1":h} aria-selected=${l?u.on?"true":"false":h} aria-pressed=${!l&&y==="tl-chip"?u.on?"true":"false":h}
    aria-label=${u.says} @mousedown=${l?v=>v.preventDefault():void 0}
    @click=${v=>Jr(v,u,()=>e.open?.to(u.to))}>${u.label}${u.count===void 0?h:c`<i>${u.count}</i>`}</button>`;return c`<div class="tl-all">
    ${o.length===0?h:c`<div class="tl-chips" role="group" aria-label=${Vt.kinds}>${o.map(u=>g(u,"tl-chip"))}</div>`}
    <div class="tl" role=${l?"presentation":"radiogroup"} aria-label=${l?h:e.label} @keydown=${l?void 0:u=>Gt(u,".tl-card:not(:disabled)")}>
      ${f(e.label,n)}
      ${r===void 0?h:g(r,"tl-more")}
      ${p?c`<div class="tl-plain" aria-hidden="true">${_t}</div>`:h}
      ${f(p?`${e.label}, ${_t.toLowerCase()}`:e.label,i)}
    </div>
    ${e.note===void 0?h:c`<div class="tl-note">${e.note}</div>`}
  </div>`}function Jr(e,t,n){let i=e.currentTarget,o=i?.closest?.(".tl-all")??void 0,r=i!==null&&typeof i.matches=="function"&&i.matches(":focus-visible");n(),!(o===void 0||t.to.feel!==void 0)&&(requestAnimationFrame(()=>(t.to.all?o.querySelector(".tl-chip.on")??o:o).scrollIntoView({block:"nearest"})),r&&requestAnimationFrame(()=>(o.querySelector(".tl-chip.on")??o.querySelector(".tl-more"))?.focus()))}var Wd=T`
  .tl { min-width: 0; }
  .tl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(126px, 100%), 1fr)); grid-auto-flow: row dense; gap: 8px; min-width: 0; }
  /* The kinds of look over all of them. */
  .tl-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  button:is(.tl-chip, .tl-more) {
    position: relative; min-height: 30px; padding: 0 11px; border: 1px solid var(--wa-line); border-radius: 15px; background: var(--wa-raised, var(--wa-card));
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-ink); white-space: nowrap; cursor: pointer; scroll-margin: 130px 0 12px;
  }
  /* A finger's worth of room, with the line as low as it is. */
  button:is(.tl-chip, .tl-more)::after { content: ""; position: absolute; inset: -7px -3px; }
  button:is(.tl-chip, .tl-more) > i { margin-left: 6px; font-style: normal; font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  button:is(.tl-chip, .tl-more):hover { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button:is(.tl-chip, .tl-more):focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.tl-chip.on { border-color: var(--wa-ink); background: var(--wa-ink); color: var(--wa-card); }
  button.tl-chip.on > i { color: inherit; opacity: .72; }
  button.tl-more { margin-top: 10px; font-weight: 600; color: var(--wa-hue-green, #1d8455); }
  button:is(.tl-chip, .tl-more).hl { border-color: var(--wa-sel-ring, var(--wa-hue-green, #1d8455)); box-shadow: inset 0 0 0 1.5px var(--wa-sel-ring, var(--wa-hue-green, #1d8455)); }
  .tl-note { margin: 10px 2px 0; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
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
`;function Je(e){return Pn(e.appVersion,e.appBuild)}function Bt(e){return e.some(t=>t.platform!==void 0||xn(t.appVersion,ct))?"a newer HouseLit":`HouseLit ${Sn(ct)}`}function Ud(e){let t=e.filter(n=>!Je(n));if(t.length!==0)return`${K(t.map(n=>n.name))} ${t.length===1?"needs":"need"} ${Bt(t)} for live tiles.`}function Ao(e){return $n(e.appVersion,e.appBuild)}function Vd(e,t="the newer looks"){let n=e.filter(i=>!Ao(i));if(n.length!==0)return`${K(n.map(i=>i.name))} ${n.length===1?"needs":"need"} ${Bt(n)} for ${t}.`}var Xr=41;function Oo(e){return e!==void 0&&(mt(e)?.board??0)>=Xr}function Io(e,t){let n=Oo(t)?Ao:Je,i=e.filter(a=>!n(a));if(i.length===0)return;let o=K(i.map(a=>a.name)),r=i.length===1;return`${o} ${r?"needs":"need"} ${Bt(i)}. Update ${r?"it, or untick it":"them, or untick them"}.`}function Co(e,t){let n=e.ask?.options??[];return n.find(i=>i.id===t?.[e.kind])?.id??n[0]?.id}function Ro(e,t){let n=Co(e,t);return{kind:e.kind,live:!0,...n===void 0?{}:e.ask?.send==="area_id"?{area_id:n}:{entity_ids:[n]}}}var Do=[{key:"home",title:"Around the home",line:"One subject each"},{key:"rooms",title:"Rooms",line:"For the room you are in"},{key:"moments",title:"Moments",line:"For what you are doing"},{key:"glance",title:"At a glance",line:"To be read from across the room"}],Zr={bathroom:"rooms",bedroom:"rooms",living:"rooms",laundry:"rooms",garage:"rooms",hallway:"rooms",movie:"moments",dinner:"moments",game:"moments",focus:"moments",workout:"moments",holidays:"moments"};function Eo(e){return Oo(e.kind)?Zr[e.kind]??"glance":"home"}function ea(e){let t=Do.flatMap(({key:n})=>e.filter(i=>Eo(i)===n));return[...t.filter(n=>n.ready),...t.filter(n=>!n.ready)]}function Wo(e,t){return Mt(e.icons,t.icon,mt(t.kind)?.wash[0])}function ta(e,t,n){let i=e.on===t.kind,o=Co(t,e.picks);return c`<div class="rp-card ${i?"on":""}">
    <button type="button" class="rp-b" role="radio" aria-checked=${i?"true":"false"} data-ready=${t.kind} title=${t.line} tabindex=${n?"0":"-1"}
      ?disabled=${e.busy} @click=${()=>e.onPage(t.kind)}>
      <span class="rp-art ${e.kinds.includes("iphone")?"":"w"}">${Qe([t.kind,o,e.kinds.join(),e.pictureKey?.(t),e.icons,e.picture===void 0],()=>e.kinds.map(r=>e.picture?.(t,r)??c`<span class="rp-wait ${r==="watch"?"":"ph"}"></span>`))}</span>
      <span class="rp-n">${Wo(e,t)}<span>${t.name}</span></span>
      <span class="rp-line">${t.line}</span>
      <span class="pick-tick ${i?"":"off"}" aria-hidden="true">${i?c`<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>`:h}</span>
    </button>
    ${!i||t.ask===void 0?h:c`<label class="rp-ask"><span>${t.ask.words}</span>
      <select ?disabled=${e.busy} @change=${r=>e.onPick(t.kind,r.target.value)}>
        ${t.ask.options.map(r=>c`<option value=${r.id} ?selected=${r.id===o}>${r.name}</option>`)}
      </select></label>`}
  </div>`}function Mo(e){if(e.pages?.length===0)return h;let t=e.pages===void 0?[]:ea(e.pages),n=t.filter(r=>!r.ready),i=t.filter(r=>r.ready),o=i.find(r=>r.kind===e.on)??i[0];return c`<div class="rp" role="radiogroup" aria-label="Ready-made pages" @keydown=${r=>Gt(r,".rp-b:not(:disabled)")}>
    <p class="rp-head"><b>Ready-made pages</b><span>Filled with your own devices. Change anything after.</span></p>
    ${e.pages===void 0?c`<p class="rp-none" role="status">Looking at your home…</p>`:Do.map(r=>{let a=i.filter(d=>Eo(d)===r.key);if(a.length===0)return h;let s=a.length===i.length;return c`${s?h:c`<p class="rp-group"><b>${r.title}</b><span>${r.line}</span></p>`}
          <div class="rp-grid" role="group" aria-label=${s?h:r.title}>${a.map(d=>ta(e,d,d===o))}</div>`})}
    ${n.length===0?h:c`<p class="rp-none">Not for your home yet</p>
      <ul class="rp-no">${n.map(r=>c`<li title=${r.line}>${Wo(e,r)}<span><b>${r.name}</b><i>${r.why??"Nothing for it yet"}</i></span></li>`)}</ul>`}
  </div>`}var No=T`
  .rp { display: flex; flex-direction: column; gap: 9px; margin-top: 5px; }
  .rp p { margin: 0; }
  .rp-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 9px; font-size: 11.5px; line-height: 1.35; color: var(--wa-muted); }
  .rp-head b { font-size: 13px; font-weight: 700; color: var(--wa-ink); }
  .rp p.rp-group { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; margin-top: 7px; font-size: 11.5px; color: var(--wa-muted); }
  .rp-group b { font-size: 12.5px; font-weight: 600; color: var(--wa-ink); }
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
  .rp-n > span:last-child { min-width: 0; line-height: 1.2; overflow-wrap: anywhere; }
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
`;var F=12;function Qt(e){return e==="watch"?"iphone":"watch"}function rl(e,t){return`Copy to my ${E(e,t)}`}function na(e){return e.map(({name:t,reason:n})=>({name:t,why:/\bpage\b/.test(n)?"page":"tile"}))}function J(e,t,n){let i=E(t,n),o=(r,a,s)=>{let d=e.filter(l=>l.why===r).map(l=>l.name);return d.length===0?[]:[`Left out: ${K(d)}. ${d.length===1?a:s}`]};return[...o("tile",`The ${i} cannot show it.`,`The ${i} cannot show them.`),...o("page",`The ${i} does not have the page it opens.`,`The ${i} does not have the pages they open.`)]}var Jt=new Set(["divider","spacer","designer"]),Fo=new Set(["divider","designer"]);function Yt(e,t,n,i){if(Jt.has(L(I(e))))return!0;let o=typeof e.tileControl=="string"?e.tileControl:void 0,r=de(e),a=s=>ji({...o===void 0?{}:{control:o},...s===void 0?{}:{live:s}},t,n,i);return r.length===0?a():r.every(s=>a(s.id))}function ia(e,t,n,i){if(Jt.has(L(I(e))))return{colSpan:t,rowSpan:n};let o=Math.max(t,2),r=Math.max(n,2),a=de(e);if(Yt(e,i,o,r))return{colSpan:o,rowSpan:r};let s=a.length===0?5:Math.max(...a.flatMap(l=>l.size[i].least.map(([,p])=>p))),d;for(let l=o;l<=F;l++)for(let p=r;p<=Math.max(r,s);p++)Yt(e,i,l,p)&&(d===void 0||l*p<d.colSpan*d.rowSpan)&&(d={colSpan:l,rowSpan:p});return d??{colSpan:o,rowSpan:r}}function _o(e,t){return e.row<t.row+t.rowSpan&&t.row<e.row+e.rowSpan&&e.col<t.col+t.colSpan&&t.col<e.col+e.colSpan}function oa(e,t,n){let i={...Te(e)},o=He(e,t),r=ia(o,i.colSpan,i.rowSpan,n),a={...i,...r,col:Math.max(0,Math.min(i.col,F-r.colSpan))};return{tile:e,is:L(I(e)),was:i,size:r,place:a,works:()=>Yt(o,n,a.colSpan,a.rowSpan)}}var H=e=>e.row+e.rowSpan;function ra(e,t,n){let i=e.map(s=>oa(s,t,n)).sort((s,d)=>s.was.row-d.was.row||s.was.col-d.was.col),o=D(t).map(s=>({...Te(s)})),r=e.some(s=>de(He(s,t)).length>0),a=0;for(let[s,d]of r?aa(o):[[0,1/0]]){let l=f=>f.row>=s&&f.row<d,p=i.filter(f=>l(f.was));if(p.length!==0){sa(p,o.filter(l),r);for(let f of p)f.place.row+=a;a=Math.max(...p.map(f=>H(f.place)))}}return i.sort((s,d)=>s.place.row-d.place.row||s.place.col-d.place.col).map(({place:s,tile:d})=>({...d,gridCol:s.col,gridRow:s.row,colSpan:s.colSpan,rowSpan:s.rowSpan}))}function aa(e){let t=[];for(let n of[...e].sort((i,o)=>i.row-o.row)){let i=t.at(-1);i!==void 0&&n.row<i[1]?i[1]=Math.max(i[1],H(n)):t.push([n.row,H(n)])}return t}function sa(e,t,n){let i=[];for(let{place:d}of e){for(;;){let l=i.filter(p=>_o(p,d));if(l.length===0)break;d.row=Math.min(...l.map(H))}i.push(d)}let o=e.every(d=>d.place.row===d.was.row);la(i);let r=t.length>e.length,a=e.some(({was:d,size:l})=>d.colSpan!==l.colSpan||d.rowSpan!==l.rowSpan);if(!n||!(r||a)||o&&!r&&!Ko(t))return;let s=Math.max(...i.map(H));for(let{place:d,is:l}of e)if(!Fo.has(l))for(;H(d)<s&&!i.some(p=>p!==d&&_o(p,{...d,rowSpan:d.rowSpan+1}));)d.rowSpan++;(!Ko(i)||!e.every(d=>d.works()))&&da(e)}function da(e){let t=o=>o.reduce((r,a)=>r+a.place.colSpan,0),n=[];for(let o of e){Object.assign(o.place,o.size,o.is==="divider"?{colSpan:F}:{});let r=n.at(-1);r!==void 0&&t(r)+o.place.colSpan<=F?r.push(o):n.push([o])}let i=0;for(let o of n){let r=o.filter(d=>!Fo.has(d.is));for(let d=r.length===0?0:F-t(o);d>0;d--)r.reduce((l,p)=>p.place.colSpan<l.place.colSpan?p:l).place.colSpan++;let a=Math.max(...o.map(d=>d.place.rowSpan));for(let d=0;d<F;d++){for(let l of r)l.place.rowSpan=a+d;if(r.every(l=>l.works()))break}let s=0;for(let{place:d}of o)d.row=i,d.col=s,s+=d.colSpan;i=Math.max(...o.map(d=>H(d.place)))}}function la(e){let t=new Set(e.flatMap(i=>Array.from({length:i.rowSpan},(o,r)=>i.row+r))),n=new Map([...t].sort((i,o)=>i-o).map((i,o)=>[i,o]));for(let i of e)i.row=n.get(i.row)}function Ko(e){if(e.length===0)return!1;let t=new Set;for(let n of e)for(let i=n.row;i<H(n);i++)for(let o=n.col;o<Math.min(n.col+n.colSpan,F);o++)t.add(i*F+o);return t.size===F*(Math.max(...e.map(H))-Math.min(...e.map(n=>n.row)))}function Ho(e,t,n,i){if(!An(e,t))return"tile";let o=I(e),r=L(o)==="page"||L(o)==="show_page"?Ln(o):void 0;if(!(r===void 0||i!==void 0&&w(r,i)))return n.hasPage?.(r)===!1?"page":void 0}function qo(e,t,n){return Yn(e,i=>t.hasPage?.(i)===!1&&!(n!==void 0&&w(i,n)))}function Xt(e,t){let n=(t.nameOf??(i=>Se(i)))(e).trim();return n===""?$e(L(I(e))):n}function fe(e,t,n={}){if(!Array.isArray(e.items))return{page:e,leftOut:[]};let i=[],o=[];for(let r of D(e)){let a=Ho(r,t,n,ut(e));a===void 0?o.push(qo(r,n,ut(e))):i.push({name:Xt(r,n),why:a})}return{page:{...e,items:ra(o,e,t)},leftOut:i}}function Xe(e,t,n){return t.filter(i=>i.kind===e&&n?.(i.ownerId)!==!0)}function jo(e,t,n){return{what:"page",itemId:e.id,name:e.name,kind:t,owners:n.slice(0,1).map(i=>i.ownerId),busy:!1}}function zo(e,t,n,i){let{note:o,...r}=e;return{...r,owners:t.filter(a=>w(a.ownerId,n)?i:e.owners.some(s=>w(s,a.ownerId))).map(a=>a.ownerId)}}function Zt(e,t,n){if(!(e.owners.length>0||n))return t.length===0?"Only a Home Assistant administrator can make a page no device has.":"Tick a device for the copy."}async function Uo(e,t,n,i){let o=Zt(t,Xe(t.kind,n),i);if(o!==void 0)return{...t,busy:!1,note:{kind:"warn",text:o}};let r=await e.copyToKind(t.itemId,t.kind,{ownerIds:t.owners});if(!r.ok)return{...t,busy:!1,note:{kind:"err",text:`Not copied. ${r.text}`}};let{note:a,...s}=t,d=n.filter(p=>t.owners.some(f=>w(f,p.ownerId))).map(p=>p.name),l=E(t.kind,n);return{...s,busy:!1,done:{itemId:r.reply.id,said:`${t.name} is now ${l==="iPhone"?"an":"a"} ${l} page too${d.length===0?", on no device yet":`, on ${K(d)}`}.`,leftOut:J(na(r.reply.left_out??[]),t.kind,n)}}}function Ze(e,t){return D(e).filter(n=>t.some(i=>B(i,n.id)))}function ca(e,t,n,i,o={}){let r={page:n,added:[],there:0,leftOut:[]};for(let a of Ze(e,t)){let s=Ho(a,i,o);if(s!==void 0){r.leftOut.push({name:Xt(a,o),why:s});continue}if(xt(r.page,I(a))!==void 0){r.there+=1;continue}let{groupId:d,...l}=He(a,e),p=Wn({...qo(l,o),...ua(l,i)});r.page=En(r.page,Ui(p,r.page),!0),r.added.push(String(p.id))}return r}function pa(e){let[t]=de(e);return t===void 0?{}:{live:t.id}}function ua(e,t){let n=Te(e),i=L(I(e));return Jt.has(i)?{colSpan:n.colSpan,rowSpan:n.rowSpan}:Fe({id:"",kind:i,control:qe(e),...pa(e)},t)}function ha(e,t){let n=t.filter(o=>e.some(r=>w(r,o.ownerId)));if(n.length===0)return"Not shown yet";if(n.length===1)return n[0].name;let i=n.every(o=>o.kind==="watch")?"watches":n.every(o=>o.kind==="iphone")?`${E("iphone",n)}s`:"devices";return`On ${n.length} ${i}`}function Vo(e,t,n,i){return hi(e,t).filter(o=>!C(o.item.dynamicConfig)&&o.item.mapPage!==!0).map(o=>{let r=n.length>0&&n.every(a=>xt(o.item,I(a))!==void 0);return{itemId:o.id,name:o.name,off:r,where:r?"Already there":ha(o.owners,i)}})}var fa=4;async function Go(e,t,n,i,o,r={}){try{for(let a=fa;;a--){let s=await e.readItem("pages",i),d=Array.isArray(s.document.pages)?s.document.pages:[],l=d.find(C);if(l===void 0)return{ok:!1,text:"That page is gone."};let p=ca(t,n,l,o,r),f=s.name??(typeof l.name=="string"?l.name:"the page"),g={ok:!0,itemId:i,pageName:f,added:p.added,there:p.there,leftOut:p.leftOut};if(p.added.length===0)return g;try{return await e.saveItem("pages",i,s.revision,{...s.document,pages:d.map(u=>u===l?p.page:u)}),g}catch(u){if(Ce(u)!=="conflict"||a<=1)throw u}}}catch(a){return{ok:!1,text:q(a)}}}function Bo(e,t={}){return e.length===1?Xt(e[0],t):`${e.length} tiles`}function Yo(e,t){let n=e.added.length;return n===0?e.there>0?`${e.pageName} has ${e.there===1?"it":"them"} already.`:`Nothing went to ${e.pageName}.`:e.there>0||e.leftOut.length>0?`${n} ${n===1?"tile is":"tiles are"} on ${e.pageName} too.`:`${t} ${n===1?"is":"are"} on ${e.pageName} too.`}function Qo(e,t){return n=>ui(e,t,n)!==void 0}var ge=236,en=86,Zo={topCenter:-90,topRight:-45,rightCenter:0,bottomRight:45,bottomCenter:90,bottomLeft:135,leftCenter:180,topLeft:-135},et=["topCenter","topRight","rightCenter","bottomRight","bottomCenter","bottomLeft","leftCenter","topLeft"];function ga(e,t){if(Math.hypot(e,t)<44)return;let n=Math.atan2(t,e)*180/Math.PI,i,o=1/0;for(let[r,a]of Object.entries(Zo)){let s=Math.abs((n-a+540)%360-180);s<o&&(o=s,i=r)}return i}function ma(e,t){let n=[];for(let i of t){let o=e===void 0?void 0:gi(e,i)?.menus?.entity,r=e===void 0?void 0:Pt(e,o),a=n.find(s=>s.menuId===void 0?r===void 0:r!==void 0&&w(s.menuId,r.id));a!==void 0?a.owners.push(i):n.push({menuId:r?.id,name:r?.name??"The app's own menu",owners:[i]})}return n}function er(e){let t=le(e);return St(t)===void 0?"all":t}function ya(e){return`${St(er(e))?.label??"All"} menu`}function wa(e){return le(e)!==""}function tn(e,t,n){if(!Q(t).includes(n))return Ne(e,n);let i={list:"entity",entityId:n};return Tt(e,i,structuredClone(ce(t,i)))}function Jo(e,t){if(Q(e).includes(t))return e;let n=structuredClone(At(e,le(t)));return n.length===0?Ti(e,t):Tt(e,{list:"entity",entityId:t},n)}function me(e,t,n){let i=r=>Q(r).includes(n);if(i(e)!==i(t))return!1;if(!i(e))return!0;let o={list:"entity",entityId:n};return JSON.stringify(ce(e,o))===JSON.stringify(ce(t,o))}function tt(e){return e.length<=1?e[0]??"":`${e.slice(0,-1).join(", ")} and ${e[e.length-1]}`}var nn=class e{constructor(){this.held=new Map;this.pending=new Map;this.reading=new Set;this.listeners=new Set;this.saving=!1;this.made=new Map;this.waiting=[];this.making=!1}listen(t){return this.listeners.add(t),()=>this.listeners.delete(t)}changed(){this.making||(this.waiting=this.waiting.filter(t=>!t()));for(let t of[...this.listeners])t()}get dirty(){return this.pending.size>0}static keyOf(t){return t.menuId===void 0?`app:${t.owners.map(n=>n.toUpperCase()).join(",")}`:t.menuId.toUpperCase()}get waits(){return this.making}heldDocument(t){return this.held.get(t.toUpperCase())?.document}documentOf(t){let n=this.pending.get(e.keyOf(t));return n!==void 0?n.document:t.menuId===void 0?$t():this.heldDocument(t.menuId)}follow(t,n,i,o){let r=n.toUpperCase(),a=this.held.get(r);a!==void 0&&(i===void 0||a.revision>=i)||this.pending.has(r)||this.saving||this.reading.has(r)||(this.reading.add(r),Ie(t,"menus",n).then(s=>{this.held.set(r,{revision:s.revision,document:s.document}),this.changed()},s=>o(q(s))).finally(()=>this.reading.delete(r)))}ownElsewhere(t,n,i){let o=this.documentOf(n);if(o===void 0)return[];let r=e.keyOf(n);return t.filter(a=>{if(e.keyOf(a)===r)return!1;let s=this.documentOf(a);return s!==void 0&&Q(s).includes(i)&&!me(s,o,i)})}editEvery(t,n,i,o,r=!1,a){if(this.making)return!1;let s=t.map(g=>this.documentOf(g)),d=t.findIndex(g=>e.keyOf(g)===e.keyOf(n));if(d<0||s.some(g=>g===void 0))return!1;let l=r?new Set:new Set(this.ownElsewhere(t,n,i).map(g=>e.keyOf(g))),p=o(s[d]),f=[];return t.forEach((g,u)=>{if(l.has(e.keyOf(g)))return;let y=s[u],v=u===d?p:tn(y,p,i);u!==d&&me(y,v,i)||this.put(g,i,y,v)&&f.push({set:g,before:y,after:v})}),f.length===0?!1:(this.noteStep(i,f,a),this.changed(),!0)}endRun(){this.run=void 0}noteStep(t,n,i){let o=i===void 0?void 0:`${t}|${i}|${n.map(a=>e.keyOf(a.set)).join("|")}`;if(o!==void 0&&this.run?.key===o){this.run.parts.forEach((a,s)=>{a.after=n[s].after});return}this.run=o===void 0?void 0:{key:o,parts:n};let r=a=>()=>{this.run=void 0;for(let s of n)this.waiting.push(()=>this.restore(s.set,t,s[a]));this.changed()};this.onStep?.({back:r("before"),again:r("after")})}restore(t,n,i){let o=t.menuId===void 0?this.made.get(e.keyOf(t)):void 0,r=o===void 0?t:{...t,menuId:o},a=this.documentOf(r);return a===void 0?!1:(me(a,i,n)||this.put(r,n,a,tn(a,i,n)),!0)}put(t,n,i,o){if(o===i)return!1;let r=e.keyOf(t);t.menuId===void 0&&this.made.delete(r);let a=this.pending.get(r),s=a?.base??(t.menuId===void 0?void 0:this.held.get(r)?.revision);if(t.menuId!==void 0&&s===void 0)return!1;let d=new Set(a?.entities??[]);d.add(n);let l=t.menuId===void 0?$t():this.held.get(r).document;return!this.saving&&[...d].every(p=>me(o,l,p))?(this.pending.delete(r),!0):(this.pending.set(r,{menuId:t.menuId,owners:[...t.owners],document:o,base:s,entities:d}),!0)}discard(){return this.saving||this.pending.size===0?!1:(this.pending.clear(),this.run=void 0,this.waiting=[],this.changed(),!0)}async save(t,n){if(this.saving||this.pending.size===0)return;this.saving=!0,this.changed();let i=[];try{for(let[o,r]of[...this.pending]){this.making=r.menuId===void 0;let a=r.menuId===void 0?await this.makeMenu(t,n,o,r):await this.saveMenu(t,n,o,r);this.making=!1;let s=this.pending.get(o);if(a!==void 0)i.push(a);else if(s===r)this.pending.delete(o);else if(s!==void 0){let d=this.held.get(o);d!==void 0&&this.pending.set(o,{...s,base:d.revision,document:Xo(d.document,s.document,s.entities)})}}}finally{this.making=!1,this.saving=!1,this.changed()}return i.length===0?void 0:`The quick menu was not saved. ${i.join(" ")}`}async saveMenu(t,n,i,o){let r=o.menuId,a=o.document,s=o.base;for(let d=0;d<2;d++)try{let l=await n.saveItem("menus",r,s,Li(a));this.held.set(i,{revision:l.revision,document:a});return}catch(l){if(d>0||Ce(l)!=="conflict")return q(l);try{let p=await Ie(t,"menus",r);a=Xo(p.document,o.document,o.entities),s=p.revision,this.held.set(i,{revision:p.revision,document:p.document})}catch(p){return q(p)}}}async makeMenu(t,n,i,o){let[r,...a]=o.owners;if(r===void 0)return;let s=await n.createMenu("entity","Entity quick menu",ao("entity",o.document),r);if(!s.ok)return s.text;this.made.set(i,s.reply.id),await Ie(t,"menus",s.reply.id).then(d=>{this.held.set(s.reply.id.toUpperCase(),{revision:d.revision,document:d.document})},()=>{});for(let d of a){let l=await n.pickMenu(d,"entity",s.reply.id);if(!l.ok)return l.text}}};function Xo(e,t,n){return[...n].reduce((i,o)=>tn(i,t,o),e)}var P=new nn,S=class extends vn{constructor(){super(...arguments);this.entityId="";this.owners=[];this.devices=[];this.device="";this.targets=wi;this.catalogKnown=!1;this.statusPagesKnown=!1;this.httpLibrary=void 0;this.dragged=!1;this.uiState=new Map;this.symbols=new Ci(()=>this.requestUpdate())}connectedCallback(){super.connectedCallback(),this.unlisten=P.listen(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this.unlisten?.(),this.unlisten=void 0}willUpdate(n){n.has("entityId")&&n.get("entityId")!==void 0&&(this.selected=void 0,this.note=void 0)}updated(){let n=this.hass;if(n!==void 0)for(let i of this.sets()){if(i.menuId===void 0)continue;let o=this.library===void 0?void 0:Pt(this.library,i.menuId)?.revision;P.follow(n,i.menuId,o,r=>{this.note=r})}}sets(){return ma(this.library,this.owners)}shownSet(){let n=this.sets(),i=r=>{let a=P.documentOf(r);return a!==void 0&&Q(a).includes(this.entityId)},o=n.find(r=>r.owners.some(a=>w(a,this.device)));return o!==void 0&&i(o)?o:n.find(i)??o??n[0]}documentOf(n){return P.documentOf(n)}edit(n,i,o=!1,r){return this.note=void 0,P.editEvery(this.sets(),n,this.entityId,i,o,r)}viewHost(n,i){let o=this.hass,r=this.icons;if(!(o===void 0||r===void 0))return{hass:o,icons:r,symbols:this.symbols,document:i,targets:this.targets,catalogKnown:this.catalogKnown,...this.httpLibrary===void 0?{}:{httpLibrary:this.httpLibrary},statusPagesKnown:this.statusPagesKnown,get busy(){return P.waits},uiState:this.uiState,screen:{width:205,height:251},scale:1,switcherPages:[],edit:(a,s)=>this.edit(n,a,!1,s),endCoalesce:()=>P.endRun(),requestUpdate:()=>this.requestUpdate()}}render(){let n=this.entityId;if(!wa(n)||this.hass===void 0)return h;let i=this.sets();if(i.length===0)return c`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;let o=this.shownSet()??i[0],r=this.documentOf(o),a=ya(n);if(r===void 0||i.some(k=>P.documentOf(k)===void 0))return c`<p class="qm-line">Reading the menu…</p>`;let s=Q(r).includes(n),d={list:"entity",entityId:n},l=s?ce(r,d):At(r,le(n)),p=Wi("Which menu",s?"own":"type",[["type",a],["own","Its own menu"]],k=>{k==="own"?this.edit(o,te=>Jo(te,n)):this.edit(o,te=>Ne(te,n)),this.selected=void 0}),f=this.viewHost(o,r),g=s&&this.selected!==void 0?l.find(k=>w(j(k),this.selected)):void 0,u=i.filter(k=>me(P.documentOf(k),r,n)),y=We(u.flatMap(k=>k.owners),this.devices),v=this.entityName(),x=P.ownElsewhere(i,o,n),m=We(x.flatMap(k=>k.owners),this.devices),W=m.length===1,Z=i.filter(k=>!u.includes(k)&&!x.includes(k)),ee=We(Z.flatMap(k=>k.owners),this.devices);return c`
      <div class="qm-mode">${p}</div>
      <div class="qm-grid ${s?"own":"type"}">
        ${this.renderRing(o,r,l,s)}
        ${this.renderList(o,r,l,s)}
      </div>
      ${s?c`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${g!==void 0&&f!==void 0?this.renderSlotCard(f,o,d,g):h}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${v}${y.length===0?"":c`, on ${tt(y)}`}.</p>
          <button type="button" class="pe-btn" @click=${()=>{this.edit(o,k=>Ne(k,n)),this.selected=void 0}}>
            ${b("undo")}<span>Back to the ${a.toLowerCase()}</span></button>
        </div>
        ${Z.length===0?h:c`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${ee.length===0?"Some devices":tt(ee)} still ${ee.length===1?"uses":"use"} the ${a.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>k)}>
            ${b("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(o,x,m,W)}`:c`
        <p class="qm-line">${er(n)==="all"?"This tile uses the All menu":`Every ${a.replace(/ menu$/,"").toLowerCase()} uses the ${a.toLowerCase()}`}.${i.length===1?c` It is part of ${o.name}${y.length===0?"":c`, on ${tt(y)}`}.`:h}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>Jo(k,n))}>
            ${b("plus")}<span>Give it its own menu</span></button>
          ${o.menuId===void 0||i.length>1?h:c`<button type="button" class="pe-btn"
            @click=${()=>{fo(void 0,ho("menus",o.menuId))}}>
            ${b("radial")}<span>Edit the ${a.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(o,x,m,W)}`}
      ${this.note===void 0?h:c`<p class="qm-line warn" role="alert">${this.note}</p>`}`}renderElsewhere(n,i,o,r){if(i.length===0)return h;let a=o.length===0?"Some devices have their":`${tt(o)} ${r?"has its":"have their"}`;return c`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${a} own menu for this. Your edits leave ${r?"it as it is":"them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${()=>this.edit(n,s=>s,!0)}>
        ${b("duplicate")}<span>${r?"Make it the same too":"Make them the same too"}</span></button>
    </div>`}entityName(){let n=this.hass?.states[this.entityId]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:this.entityId}slotName(n,i){let o=this.hass===void 0?void 0:{hass:this.hass,targets:this.targets,document:n};return o===void 0?"":ze(o,i)}pick(n,i,o,r){if(!i)return;if(r!==void 0){let s=j(r);this.selected=w(s,this.selected)?void 0:s;return}let a;this.edit(n,s=>{let d=vi(s,{list:"entity",entityId:this.entityId},{position:o,targets:this.targets});return a=d.id,d.document}),a!==void 0&&(this.selected=a,this.actionsOpen=a)}move(n,i,o){this.edit(n,r=>ki(r,{list:"entity",entityId:this.entityId},i,o))}onDotDown(n,i){if(n.button!==0)return;let o=n.currentTarget.closest(".qm-ring");o!==null&&(this.press={id:i,pointerId:n.pointerId,x:n.clientX,y:n.clientY,ring:o},n.currentTarget.setPointerCapture(n.pointerId))}onDotMove(n){let i=this.press;if(i===void 0||i.pointerId!==n.pointerId||this.drag===void 0&&Math.hypot(n.clientX-i.x,n.clientY-i.y)<5)return;let o=i.ring.getBoundingClientRect(),r=n.clientX-o.left,a=n.clientY-o.top;this.drag={id:i.id,x:r,y:a,to:ga(r-ge/2,a-ge/2)}}onDotUp(n,i){let o=this.press;if(o===void 0||o.pointerId!==n.pointerId)return;let r=this.drag;this.press=void 0,this.drag=void 0,r!==void 0&&(this.dragged=!0,r.to!==void 0&&(this.move(i,r.id,r.to),this.selected=r.id))}onDotCancel(){this.press=void 0,this.drag=void 0}onDotKey(n,i,o){let r=n.key==="ArrowRight"||n.key==="ArrowDown"?1:n.key==="ArrowLeft"||n.key==="ArrowUp"?-1:0;if(r===0||typeof o.position!="string")return;n.preventDefault();let a=et.indexOf(o.position);a<0||this.move(i,j(o),et[(a+r+et.length)%et.length])}renderRing(n,i,o,r){let a=this.icons,s=ge/2,d=r?this.drag:void 0,l=f=>{let g=(Zo[f]??0)*Math.PI/180;return{x:s+en*Math.cos(g),y:s+en*Math.sin(g)}},p=Lt().map(f=>({position:f,slot:o.find(g=>g.position===f)}));return c`<div class="qm-ring ${d===void 0?"":"dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${ge} ${ge}`} aria-hidden="true"><circle cx=${s} cy=${s} r=${en}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${d?.to===void 0?h:c`<span class="qm-drop" style=${`left:${l(d.to).x}px;top:${l(d.to).y}px`} aria-hidden="true"></span>`}
      ${_e(p,f=>f.slot===void 0?`free:${f.position}`:`slot:${j(f.slot)}`,({position:f,slot:g})=>{let{x:u,y}=l(f),v=Me(f).toLowerCase();if(g===void 0)return r?c`<button type="button" class="qm-dot free" style=${`left:${u}px;top:${y}px`}
              title=${`Add a slot at ${v}`} aria-label=${`Add a slot at ${v}`}
              @click=${()=>this.pick(n,r,f,void 0)}>${b("plus")}</button>`:c`<span class="qm-dot empty" style=${`left:${u}px;top:${y}px`} aria-hidden="true"></span>`;let x=je(g),m=j(g),W=r&&w(m,this.selected),Z=this.slotName(i,g),ee=a===void 0?h:Dt({icons:a},x.icon,18,x.color);if(!r)return c`<span class="qm-dot ro" style=${`left:${u}px;top:${y}px;--c:${x.color}`} title=${`${Z}, ${v}`}>${ee}</span>`;let k=d!==void 0&&w(d.id,m),te=k?{x:d.x,y:d.y}:{x:u,y};return c`<button type="button" class="qm-dot ${W?"on":""} ${k?"held":""} ${g.isVisible===!1?"off":""}"
            style=${`left:${te.x}px;top:${te.y}px;--c:${x.color}`}
            title=${`${Z}, ${v}. Drag to move it.`} aria-label=${`${Z}, ${v}. The arrow keys move it.`} aria-pressed=${W?"true":"false"}
            @pointerdown=${V=>this.onDotDown(V,m)} @pointermove=${V=>this.onDotMove(V)}
            @pointerup=${V=>this.onDotUp(V,n)} @pointercancel=${()=>this.onDotCancel()}
            @keydown=${V=>this.onDotKey(V,n,g)}
            @click=${()=>{if(this.dragged){this.dragged=!1;return}this.pick(n,r,f,g)}}>${ee}</button>`})}
    </div>`}renderList(n,i,o,r){let a=Lt().flatMap(s=>{let d=o.find(l=>l.position===s);return d===void 0?[]:[{position:s,slot:d}]});return c`<ul class="qm-list">
      ${a.map(({position:s,slot:d})=>{let l=Me(s),p=l.charAt(0)+l.slice(1).toLowerCase(),f=je(d),g=r&&w(j(d),this.selected),u=c`<i class="qm-c" style=${`--c:${f.color}`}></i><b>${this.slotName(i,d)}</b><small>${p}${d.isVisible===!1?", hidden":""}</small>`;return c`<li>${r?c`<button type="button" class="qm-row ${g?"on":""} ${d.isVisible===!1?"off":""}" aria-pressed=${g?"true":"false"} @click=${()=>this.pick(n,r,s,d)}>${u}</button>`:c`<div class="qm-row ro">${u}</div>`}</li>`})}
      ${a.length===0?c`<li class="qm-line">${r?"No slots yet. Click a + on the ring to add one.":"This menu is empty."}</li>`:h}
    </ul>`}renderSlotCard(n,i,o,r){let a=j(r),s=je(r),d=no(r),l=yi(r),p=r.isVisible!==!1,f=typeof r.position=="string"?Me(r.position):"",g=oo(n,o,r),u=w(this.actionsOpen,a)||!g.known,y=this.icons===void 0?h:Dt({icons:this.icons},s.icon,16,s.color),v=io(n,o,r),x=v.flatMap(m=>m.tiles).find(m=>m.raw===l)?.label??mi(l);return c`<div class="qs" aria-label=${`Slot: ${ze(n,r)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${s.color}`}>${y}</span>
        <span class="qs-title"><b>${ze(n,r)}</b><small>${f.charAt(0)+f.slice(1).toLowerCase()}${p?"":", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${p?"":"off"}" aria-pressed=${p?"false":"true"}
          title=${p?"Shown on the watch. Click to hide it.":"Hidden on the watch. Click to show it."}
          aria-label=${p?"Hide on the watch":"Show on the watch"}
          @click=${()=>this.edit(i,m=>xi(m,o,a,!p))}>${b(p?"show":"hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${()=>{this.edit(i,m=>bi(m,o,a)),this.selected=void 0}}>${b("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${u?c`${g.known?h:c`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${eo(n.icons,l,v,m=>{this.edit(i,W=>Si(W,o,a,m,n.targets)),this.actionsOpen=void 0})}
            <button type="button" class="qs-change" @click=${()=>{this.actionsOpen=void 0}}>Done</button>`:c`<button type="button" class="qs-action" aria-expanded="false" @click=${()=>{this.actionsOpen=a}}>
              <span class="qs-glyph sm" style=${`--c:${s.color}`}>${y}</span><b>${x}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${g.fields}</div>
      </div>
      ${g.voice===void 0?h:c`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${g.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${Fi({icons:n.icons,symbols:n.symbols},typeof r.icon=="string"?r.icon:"",m=>this.edit(i,W=>Pi(W,o,a,m)),`qm:icon:${a}`,{tint:typeof r.color=="string"?r.color:d?.color})}</div>
          <div class="ts-no-alpha ts-stack">${Mi("Color",typeof r.color=="string"?r.color:void 0,m=>{m!==void 0&&this.edit(i,W=>$i(W,o,a,m))},!1,d?.color)}</div>
        </div>
      </div>
    </div>`}static{this.styles=[ri,oi,ro,to,T`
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
  `]}};O([M({attribute:!1})],S.prototype,"hass",2),O([M({attribute:!1})],S.prototype,"icons",2),O([M({attribute:!1})],S.prototype,"entityId",2),O([M({attribute:!1})],S.prototype,"library",2),O([M({attribute:!1})],S.prototype,"store",2),O([M({attribute:!1})],S.prototype,"owners",2),O([M({attribute:!1})],S.prototype,"devices",2),O([M({attribute:!1})],S.prototype,"device",2),O([M({attribute:!1})],S.prototype,"targets",2),O([M({attribute:!1})],S.prototype,"catalogKnown",2),O([M({attribute:!1})],S.prototype,"statusPagesKnown",2),O([M({attribute:!1})],S.prototype,"httpLibrary",2),O([re()],S.prototype,"note",2),O([re()],S.prototype,"selected",2),O([re()],S.prototype,"actionsOpen",2),O([re()],S.prototype,"drag",2);customElements.get("wa-tile-quick-menu")||customElements.define("wa-tile-quick-menu",S);var tr=[2e3,5e3,1e4,2e4,3e4],va={set:(e,t)=>setTimeout(e,t),clear:e=>clearTimeout(e)},ye=class{constructor(t,n=va){this.target=t;this.clock=n;this.at="saved";this.misses=0}get state(){return this.at}get onItsWay(){return this.at==="soon"||this.at==="editing"||this.at==="saving"}changed(){if(this.running===void 0){if(!this.target.dirty()){this.stop(),this.misses=0,this.go("saved");return}this.at!=="offline"&&this.go("soon"),this.later(1e3)}}wake(){this.running!==void 0||this.at!=="offline"&&this.at!=="trouble"||(this.misses=0,this.later(0))}async now(){for(let t=0;t<3;t++)if(this.running!==void 0)await this.running;else if(this.target.dirty()){if(await this.send()!=="saved")return!1}else return this.changed(),!0;return!this.target.dirty()}stop(){this.timer!==void 0&&this.clock.clear(this.timer),this.timer=void 0}later(t){this.stop(),this.timer=this.clock.set(()=>{this.timer=void 0,this.due()},t)}due(){if(this.running===void 0){if(!this.target.dirty()){this.changed();return}if(this.hold?.()===!0){this.go("editing"),this.later(400);return}if(this.ask?.()===!0){this.go("asking");return}this.send()}}send(){this.stop();let t,n=new Promise(i=>{t=i});return this.running=n,this.go("saving"),this.target.send().catch(()=>"trouble").then(i=>{this.running=void 0,this.ended(i),t(i)}),n}ended(t){if(t==="saved"){this.misses=0,this.at="saved",this.target.dirty()?this.changed():this.onState?.();return}if(!this.target.dirty()){this.changed();return}t!=="refused"&&(this.later(tr[Math.min(this.misses,tr.length-1)]),this.misses++),this.go(t)}go(t){t!==this.at&&(this.at=t,this.onState?.())}};var ba=5e3,ka=new Set(["unavailable","conflict","timeout","unknown_command","unknown_error","home_assistant_error","busy","unknown"]);function or(e){return e.ok?"saved":e.code==="offline"?"offline":ka.has(e.code??"unknown")?"trouble":"refused"}function ve(e){return e.connection.connected===!1}var xa="No connection to Home Assistant.",on=class{constructor(t,n,i){this.key=t;this.draft=n;this.env=i;this.auto=new ye({dirty:()=>ie(this.key)===this.draft&&this.draft.dirty,send:()=>this.send()}),n.listen(()=>this.auto.changed()),n.dirty&&this.auto.changed()}flush(){if(this.draft.saving)return this.auto.now();if(!(!this.draft.dirty||this.auto.state==="refused"||ve(this.env.hass)))return this.auto.now()}async send(){let{hass:t,store:n,item:i,kind:o}=this.env,r;if(ve(t))r={ok:!1,revision:this.draft.revision,merged:!1,code:"offline",message:xa};else{let a=uo(t,n,i);r=await lo(this.draft,{prepare:Bi(()=>this.draft.base,()=>this.env.hass.states),...a,fetch:async()=>{let s=await a.fetch(),d=Tn(s.document);return d===void 0?s:{...s,document:Le(d,o)}}})}return this.last=r,this.onEnd?.(r),or(r)}},nt=new WeakMap,U,it,N=new ye({dirty:()=>P.dirty,send:async()=>U===void 0?"trouble":ve(U.hass)?"offline":(it=await P.save(U.hass,U.store),it===void 0?"saved":ve(U.hass)?"offline":"trouble")}),nr=new Set;var we;function Fl(){for(let[,e]of Et())if(e.dirty&&!e.saving&&nt.get(e)?.auto.onItsWay!==!0)return!0;return P.dirty&&!P.saving&&!N.onItsWay}function be(){we?.writeTyped();let e=[];for(let[,t]of Et()){let n=nt.get(t),i=n===void 0?t.saveDone:n.flush();i!==void 0&&e.push(i)}return P.dirty&&(U===void 0||!ve(U.hass))&&e.push(N.now()),e.length===0?void 0:Pa(Promise.allSettled(e))}function Pa(e){return Promise.race([e,new Promise(t=>{setTimeout(t,ba)})])}typeof window<"u"&&(window.document?.addEventListener?.("visibilitychange",()=>{window.document.visibilityState==="hidden"&&be()}),window.addEventListener("beforeunload",e=>{we?.writeTyped(),!(!po()&&!P.dirty)&&(be(),e.preventDefault(),e.returnValue="")}));var $a=new Set(["text","search","url","email","password","number","tel",""]);function Sa(e){let t=e?.activeElement??null;for(;t?.shadowRoot?.activeElement;)t=t.shadowRoot.activeElement;if(t==null)return!1;let n=t.tagName.toUpperCase();return n==="TEXTAREA"||n==="INPUT"&&$a.has(t.type)||t.isContentEditable}var Ta=["refused","asking","offline","trouble","saving","editing","soon","saved"],ir=class{constructor(t){this.host=t;this.said=new Set}follow(){let{draft:t,hass:n,item:i,recordKey:o}=this.host;if(this.stopMenus===void 0&&this.host.isConnected&&(we=this,this.stopMenus=P.listen(()=>N.changed()),P.onStep=s=>this.host.draft?.aside(s),N.hold=()=>this.holding(),N.onState=()=>this.menusMoved()),n!==void 0&&this.host.lib.store!==void 0&&(U={hass:n,store:this.host.lib.store}),t===void 0||n===void 0||i===void 0||o===void 0){this.leavePage();return}let r={hass:n,store:this.host.lib.store,item:i,kind:this.host.previewKind};t.device=r.kind;let a=nt.get(t);a===void 0&&(a=new on(o,t,r),nt.set(t,a)),a.env=r,a!==this.page&&(this.leavePage(),this.said.clear(),this.page=a,a.auto.hold=()=>this.holding(),a.auto.ask=()=>this.mustAsk()&&this.ask(),a.auto.onState=()=>{a.auto.state==="saved"&&this.unsay(),this.host.requestUpdate()},a.onEnd=s=>this.ended(s))}detach(){this.writeTyped(),we===this&&(we=void 0),this.leavePage(),this.after=void 0,this.stopMenus?.(),this.stopMenus!==void 0&&(P.onStep=void 0),this.stopMenus=void 0,N.hold=void 0,N.onState=void 0}writeTyped(){this.host.writeTypedName()}leavePage(){let t=this.page;this.page=void 0,t!==void 0&&(t.auto.hold=void 0,t.auto.ask=void 0,t.auto.onState=void 0,t.onEnd=void 0,t.auto.state==="asking"&&t.auto.changed())}holding(){let{draft:t,gesture:n,scrub:i,selectedTileId:o}=this.host;return n!==void 0||i.active||t?.inRun===!0&&Sa(this.host.renderRoot)?!0:o!==void 0&&this.speakerWarning()?.tiles.some(r=>B(r.tile.id,o))===!0}get state(){let t=this.page?.auto.state??"saved",n=this.host.nameTyped?"editing":"saved";return Ta.find(i=>i===t||i===N.state||i===n)??"saved"}get words(){let t=this.page?.last,n=this.state==="refused"&&t!==void 0?yt(t,this.host.previewKind)?.text:void 0;return Zn(this.state,n)}speakerWarning(){let{draft:t,recordKey:n}=this.host;if(!(t?.dirty!==!0||n===void 0||nr.has(n)))return Vi(t.document,this.host.context.voiceDefaults,t.base)}mustAsk(){return this.speakerWarning()!==void 0}ask(){return this.host.saveAsk=!0,this.host.requestUpdate(),!0}answered(t){let n=this.host.recordKey;n!==void 0&&nr.add(n),this.host.saveAsk=!1;let i=this.after;this.after=void 0,t&&(i===void 0?this.now(!0):this.go(i))}async now(t=!1){if(this.follow(),this.host.writeTypedName(),this.host.gesture!==void 0)return;if(!t&&this.mustAsk()){this.ask();return}this.said.clear();let n=this.page,i=n!==void 0&&(this.host.draft?.dirty===!0||this.host.draft?.saving===!0);return n!==void 0&&i&&await n.auto.now(),P.dirty&&await N.now(),i?n.last:void 0}go(t){if(this.follow(),this.host.writeTypedName(),this.mustAsk()){this.after=t,this.ask();return}let n=be();n===void 0?t():n.then(t,t)}wake(){this.page?.auto.wake(),N.wake()}menusMoved(){this.host.requestUpdate(),N.state==="trouble"&&it!==void 0?this.say({kind:"warn",text:it}):N.state==="saved"&&!P.dirty&&this.host.note===void 0&&this.say({kind:"ok",text:"The quick menu is saved. It reaches its devices the next time they check."})}ended(t){let n=this.host.draft;t.ok&&this.unsay(),this.host.pageSaved(t);let i=this.news(),o=La(t)?void 0:yt(t,this.host.previewKind);o!==void 0&&t.code==="unauthorized"&&(o={...o,action:this.copyAction}),i!==void 0&&this.say(i),o!==void 0&&!(i!==void 0&&o.kind==="ok")&&this.say(i===void 0?o:{...i,kind:o.kind,text:`${i.text} ${o.text}`}),n!==void 0&&this.host.requestUpdate()}unsay(){this.mine!==void 0&&this.host.note===this.mine&&this.mine.kind==="err"&&(this.host.note=void 0)}get copyAction(){return{label:"Make a copy",run:()=>{this.host.note=void 0,this.host.openCopy()}}}notYours(){let t=Xn(this.host.previewKind);this.said.has(t)||this.host.note!==void 0||this.say({kind:"warn",text:t,action:this.copyAction})}say(t){t.action===void 0&&this.said.has(t.text)||(this.said.add(t.text),this.mine=t,this.host.note=t)}cameIn(t){let n=this.news();n!==void 0?this.say(n):t&&this.say({kind:"ok",text:"Changes made somewhere else came in. Yours are kept."})}news(){let t=this.host.draft;if(t===void 0)return;let n=t.takeMergeNews(),i=ei(n,o=>this.nameOf(o));if(i!==void 0)return n.clashes.length===0?{kind:"warn",text:i}:{kind:"warn",text:i,action:{label:"Use theirs",run:()=>this.useTheirs(n.clashes)}}}nameOf(t){let n=ae(this.host.draft?.document??{schemaVersion:1,pages:[]}),i=n.flatMap(r=>D(r)).find(r=>C(r)&&r.id===t),o=i===void 0?"":Se(i,this.host.hass?.states,n);return o===""?"A tile":o}useTheirs(t){let n=this.host.draft;if(n===void 0)return;n.endCoalesce();let i=so(n.document,Jn(n.document,t),n.device);this.host.note=this.host.edit(i)?this.undoable("Theirs is used now."):{kind:"ok",text:"That was changed again meanwhile."}}putBack(){this.host.across("putBack",()=>{this.host.draft?.putBack()===!0&&(this.host.note=this.undoable("Back to how it was when you opened it."),this.host.requestUpdate())})}undoable(t){return{kind:"ok",text:t,action:{label:"Undo",run:()=>{this.host.note=void 0,this.host.undo()}}}}};function La(e){return e.ok?e.alreadySaved===!0:or(e)!=="refused"}var _={title:"Earlier versions",hint:"How this page was before each time it was changed",none:"No earlier versions yet. They appear here after you change the page.",use:"Use this version",back:"The page is back to how it was.",unsaved:"Your last change is not saved yet. Try again when it is.",gone:"This version is not kept any more."};function rr(e,t=Date.now(),n){let i=new Date(e*1e3),o=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),r=Math.round((o(new Date(t))-o(i))/864e5),a=i.getFullYear()===new Date(t).getFullYear();return`Before ${r===0?"today":r===1?"yesterday":i.toLocaleDateString(n,{month:"short",day:"numeric",...a?{}:{year:"numeric"}})}, ${i.toLocaleTimeString(n,{hour:"numeric",minute:"2-digit"}).replace(/\s/g,"\xA0")}`}function ar(e){return e===null||e===""?"Changed in Home Assistant":`Changed on ${e}`}var Aa="dialog.lib-versions",cr={watch:[112,136],iphone:[84,176]},Oa={watch:[220,268],iphone:[188,380]},Ia=3,sr=class{constructor(t,n){this.host=t;this.input=n;t.addController(this)}hostUpdated(){if(this.at===void 0)return;let n=this.host.renderRoot?.querySelector?.(Aa);n&&!n.open&&typeof n.showModal=="function"&&n.showModal(),this.focusNext!==void 0&&(n?.querySelector(this.focusNext)?.focus(),this.focusNext=void 0)}hostDisconnected(){this.at=void 0}get open(){return this.at!==void 0}async openPage(t){let n={page:t,pages:new Map,busy:!1};if(this.set(n),!await lr(t.id))return this.fail(n,_.unsaved);let{hass:i}=this.input();if(i!==void 0)try{let{versions:o}=await ti(i,t.id);if(this.at?.page!==t)return;this.set({...this.at,versions:o}),await Promise.all(o.map(r=>this.read(i,t,r.id)))}catch(o){this.fail(n,q(o))}}async read(t,n,i){let o=null;try{let r=await ni(t,n.id,i);o=dr(r.page,n.kind).pages[0]??null}catch{}this.at?.page===n&&this.set({...this.at,pages:new Map(this.at.pages).set(i,o)})}fail(t,n){this.at?.page===t.page&&this.set({...this.at,busy:!1,problem:n})}close(){this.at===void 0||this.at.busy||(this.at=void 0,this.host.requestUpdate())}show(t){let n=this.at;if(n===void 0||n.busy)return;this.focusNext=t!==void 0?".pv-use":n.large===void 0?void 0:`[data-version="${n.large}"]`;let{large:i,problem:o,...r}=n;this.set(t===void 0?r:{...r,large:t})}async use(){let t=this.at,{store:n}=this.input();if(t===void 0||t.busy||t.large===void 0||n===void 0)return;let{problem:i,...o}=t;this.set({...o,busy:!0});let{page:r,large:a}=t,s=await this.goBack(n,r,a);if(typeof s=="string")return this.fail(t,s);this.at=void 0,this.host.requestUpdate();let{undo:d}=s;if(d===null)return Oi(_.back);Ai({text:_.back,undo:async()=>{if(!await lr(r.id))return Ot(_.unsaved);let l=await this.goBack(n,r,d);return typeof l=="string"?Ot(l):void 0}})}async goBack(t,n,i){let o=Wt({kind:"pages",id:n.id}),r=ie(o)?.base,a=await t.restorePage(n.id,i);if(!a.ok)return a.code==="not_found"?_.gone:a.text;let s=dr(a.reply.page,n.kind),d=co(o,s,a.reply.revision,r);return this.input().wentBack?.(n.id,s,a.reply.revision),d!==void 0&&ie(o)?.apply(d),this.host.requestUpdate(),a.reply}render(){let t=this.at;if(t===void 0)return h;let{title:n}=_,i=t.versions?.find(o=>o.id===t.large);return c`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${n} of ${t.page.name}`} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),i===void 0?this.close():this.show(void 0)}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${n}</h2><span class="pv-name">${t.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>this.close()}>${b("close")}</button></div>
        ${i===void 0?this.renderList(t):this.renderLarge(t,i)}
      </div>
    </dialog>`}renderList(t){let{versions:n}=t,i=Ca(t.page.kind);return t.problem!==void 0&&n===void 0?c`<div class="new-body pv-body pv-empty"><p role="alert">${t.problem}</p></div>`:n?.length===0?c`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${b("undo")}</span><p>${_.none}</p></div>`:c`<div class="new-body pv-body" aria-busy=${n===void 0?"true":"false"}>
      <p class="pv-hint">${_.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${i}>${n===void 0?Array.from({length:Ia},()=>c`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`):_e(n,o=>o.id,o=>{let r=t.pages.get(o.id);return c`<button type="button" class="pv-card" data-version=${o.id} ?disabled=${r===null} title=${r===null?_.gone:h} @click=${()=>this.show(o.id)}>
            <span class="pv-pic ${r===void 0?"waiting":""}" aria-hidden="true">${r===void 0?h:r===null?b("close"):this.picture(t,r,cr)}</span>
            <span class="pv-when">${rr(o.until)}</span><span class="pv-by">${ar(o.by)}</span>
          </button>`})}</div>
    </div>`}renderLarge(t,n){let i=t.pages.get(n.id);return c`<div class="new-body pv-body pv-one">
        <span class="pv-large">${i==null?h:this.picture(t,i,Oa)}</span>
        <div class="pv-words">
          <h3>${rr(n.until)}</h3>
          <p>${ar(n.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${t.problem===void 0?h:c`<p class="lt-line err" role="alert">${t.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${t.busy} @click=${()=>this.show(void 0)}>${b("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${t.busy||!i} @click=${()=>{this.use()}}>${t.busy?"Putting it back\u2026":_.use}</button>
      </div>`}picture(t,n,i){let{kind:o}=t.page,r=this.input().picture(n,o,...i[o]);return c`<span class="pv-screen ${o}">${r}</span>`}set(t){this.at=t,this.host.requestUpdate()}shut(){this.at!==void 0&&(this.at=void 0,this.host.requestUpdate())}};function Ca(e){return`--pv-h:${cr[e][1]}px`}function dr(e,t){return Le({schemaVersion:1,pages:[e]},t)}async function lr(e){let t=()=>ie(Wt({kind:"pages",id:e}))?.dirty===!0;return t()&&await be(),!t()}var Zl=T`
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
`;var Ra="dialog.lib-copy-kind";function Da(e){return`${e==="iPhone"?"an":"a"} ${e}`}var pr=class{constructor(t,n){this.host=t;this.input=n;t.addController(this)}hostUpdated(){if(this.form===void 0)return;let n=this.host.renderRoot?.querySelector?.(Ra);n&&!n.open&&typeof n.showModal=="function"&&n.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(t){let n=this.input(),i=Qt(fi(t,n.devices));this.form=jo(t,i,Xe(i,n.devices,n.locked));let o=fe(t.item,i,this.options(n,i));this.seen={page:o.page,leftOut:J(o.leftOut,i,n.devices)},this.host.requestUpdate()}openTiles(t,n,i){i.length!==0&&(this.form={what:"tiles",page:t,tileIds:[...i],kind:Qt(n),busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let t=this.form;if(t===void 0)return h;let n=this.input(),i=t.what==="page"?`Copy ${t.name} to ${Da(E(t.kind,n.devices))}`:`Copy ${this.tilesName(t,n)} to which ${E(t.kind,n.devices)} page?`;return c`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${i} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${i}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>this.close()}>${b("close")}</button></div>
        ${t.done!==void 0?this.renderDone(t.done,n):t.what==="page"?this.renderPage(t,n):this.renderTiles(t,n)}
      </div>
    </dialog>`}renderPage(t,n){let i=Xe(t.kind,n.devices,n.locked),o=E(t.kind,n.devices),r=Zt(t,i,n.admin),a=t.kind==="watch",s=this.seen===void 0?void 0:n.picture?.(this.seen.page,t.kind,a?132:112);return c`<div class="new-body ck-page">
        ${s===void 0?h:c`<div class="ck-pic ${a?"watch":""}">${s}</div>`}
        <div class="ck-words">
          <p>You get a new ${o} page with the same tiles, arranged for the ${a?"small":"bigger"} screen.</p>
          <p>After that they are two pages. A change to one never touches the other.</p>
          ${(this.seen?.leftOut??[]).map(d=>c`<p class="ck-left">${d}</p>`)}
          ${i.length===0?c`<p class="ck-left">Your home has no ${o} that can take it yet. The copy waits in your pages.</p>`:c`<div class="ck-devs" role="group" aria-label="Show it on">${Hi(i.map(d=>({ownerId:d.ownerId,name:d.name,kind:d.kind,color:n.colorOf?.(d.ownerId),on:t.owners.some(l=>w(l,d.ownerId)),title:`Show the copy on ${d.name}`,busy:t.busy}))).map(d=>qi(d,(l,p)=>this.set(zo(t,i,l,p))))}</div>`}
          ${t.note===void 0?h:c`<p class="lt-line ${t.note.kind}" role="alert">${t.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${r??h}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${t.busy||r!==void 0||n.store===void 0}
          title=${r??"Make the copy"} @click=${()=>{this.makePage(t)}}>${t.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}async makePage(t){let n=this.input();if(n.store===void 0||t.busy)return;let i={...t,busy:!0};this.set(i);let o=await Uo(n.store,t,n.devices,n.admin);this.form===i&&this.set(o)}renderTiles(t,n){let i=E(t.kind,n.devices),o=Ze(t.page,t.tileIds),{leftOut:r}=fe({...t.page,id:"",items:o},t.kind,this.options(n,t.kind)),a=r.length===o.length,s=n.library===void 0||a?[]:Vo(n.library,t.kind,o,n.devices);return c`<div class="new-body">
        ${J(r,t.kind,n.devices).map(d=>c`<p class="ck-left">${d}</p>`)}
        ${a?h:s.length===0?c`<p class="ck-left">Your home has no ${i} page these can go on yet. Make one with New page, or copy the whole page.</p>`:c`<div class="ck-list">${s.map(d=>c`<button type="button" class="ck-to" ?disabled=${d.off||t.busy} @click=${()=>{this.makeTiles(t,d.itemId)}}>
              ${b(t.kind==="watch"?"watch":"phone")}<span>${d.name}</span><small>${d.where}</small></button>`)}</div>`}
        ${t.note===void 0?h:c`<p class="lt-line ${t.note.kind}" role="alert">${t.note.text}</p>`}
      </div>`}async makeTiles(t,n){let i=this.input();if(i.store===void 0||t.busy)return;let{note:o,...r}=t,a={...r,busy:!0};this.set(a);let s=await Go(i.store,t.page,t.tileIds,n,t.kind,this.options(i,t.kind));this.form===a&&this.set(s.ok?{...r,done:{itemId:n,said:Yo(s,this.tilesName(t,i)),leftOut:J(s.leftOut,t.kind,i.devices)}}:{...r,note:{kind:"err",text:`Not copied. ${s.text}`}})}renderDone(t,n){return c`<div class="new-body ck-done" role="status">
        <p>${t.said}</p>
        ${t.leftOut.map(i=>c`<p class="ck-left">${i}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),n.onOpen(t.itemId)}}>Open it</button>
      </div>`}tilesName(t,n){return Bo(Ze(t.page,t.tileIds),this.options(n,t.kind))}options(t,n){return{...t.library===void 0?{}:{hasPage:Qo(t.library,n)},...t.nameOf===void 0?{}:{nameOf:t.nameOf}}}set(t){this.form=t,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},dc=T`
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
`;var rn="houselitPage",hr=1,Ea=2*1024*1024,dn=/^[a-z0-9_]+\.[a-z0-9_]+$/,fr=new Set(["id"]);function gr(e,t){let n=e[t];if(!C(n))return"";let i=n.attributes;return C(i)&&typeof i.friendly_name=="string"?i.friendly_name:""}function an(e,t,n,i=0){if(!(i>64)){if(typeof e=="string"){t(e,n);return}if(Array.isArray(e)){for(let o of e)an(o,t,n,i+1);return}if(C(e))for(let[o,r]of Object.entries(e))an(r,t,o,i+1)}}function sn(e,t,n,i=0){if(i>64)return e;if(typeof e=="string")return n!==void 0&&fr.has(n)?e:t(e);if(Array.isArray(e))return e.map(o=>sn(o,t,n,i+1));if(C(e)){let o={};for(let[r,a]of Object.entries(e))o[r]=sn(a,t,r,i+1);return o}return e}function mr(e,t){let n=new Set,i=[],o=r=>{n.has(r)||!t(r)||(n.add(r),i.push(r))};return an(e,(r,a)=>{if(!(a!==void 0&&fr.has(a)))if(dn.test(r))o(r);else for(let s of bn(r))o(s)}),i}function Wa(e){return Array.isArray(e.items)?{...e,items:e.items.map(t=>C(t)?Qn(t):t)}:e}function wc(e,t,n){let i=Wa(zi(e)),o={};for(let r of mr(i,a=>Object.hasOwn(t,a)))o[r]=gr(t,r);return Ri({[rn]:hr,name:Pe(i),...n===void 0?{}:{device_kind:n},page:i,entities:o})}function vc(e){let t=Pe(e).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);return`houselit-page-${t===""?"page":t}.json`}var ur="This is not a shared page. In Pages, open a page's \xB7\xB7\xB7 and pick Share page, then copy all of the text.";function ot(e){if(C(e)&&!(!Array.isArray(e.items)&&!C(e.dynamicConfig)))return e}function X(e){let t=e.trim();if(t==="")return{ok:!1,error:"Paste the text of a shared page."};if(new TextEncoder().encode(t).length>Ea)return{ok:!1,error:"This text is too big for one page."};let n;try{n=JSON.parse(t)}catch{return{ok:!1,error:"This text is cut short or changed. Copy all of it again."}}if(!C(n))return{ok:!1,error:ur};let i,o={},r;if(rn in n){let a=n[rn];if(typeof a!="number"||a>hr)return{ok:!1,error:"This page was shared from a newer version. Update the integration, then paste it again."};if(i=ot(n.page),(n.device_kind==="watch"||n.device_kind==="iphone")&&(r=n.device_kind),C(n.entities))for(let[s,d]of Object.entries(n.entities))dn.test(s)&&(o[s]=typeof d=="string"?d:"")}else if(Array.isArray(n.pages)){let a=n.pages.filter(s=>ot(s)!==void 0);if(a.length>1)return{ok:!1,error:"This text has more than one page. Share one page at a time."};i=ot(a[0])}else i=ot(n);if(i===void 0)return{ok:!1,error:ur};if(Di(i))return{ok:!1,error:"This page has a color in it that is not a color, so it was not read."};if(Object.keys(o).length===0)for(let a of mr(i,s=>In(s)==="entity"))o[a]="";return{ok:!0,share:{page:i,entities:o,...r===void 0?{}:{deviceKind:r}}}}function ln(e,t){let n=new Map;for(let i of Object.keys(t)){let o=i.split(".")[0]??"",r=n.get(o)??[];r.push({entityId:i,name:gr(t,i)||i}),n.set(o,r)}for(let i of n.values())i.sort((o,r)=>o.name.localeCompare(r.name));return Object.entries(e.entities).filter(([i])=>!Object.hasOwn(t,i)).map(([i,o])=>{let r=i.split(".")[0]??"";return{entityId:i,domain:r,name:o,choices:n.get(r)??[]}})}function bc(e){let t={};for(let n of e){if(n.name==="")continue;let i=n.choices.filter(o=>o.name.toLowerCase()===n.name.toLowerCase());i.length===1&&(t[n.entityId]=i[0].entityId)}return t}function Ma(e){let t=0,n=e.backgroundImageId;typeof n=="string"&&n.trim()!==""&&!It(n)&&(t+=1);for(let i of D(e))typeof i.iconPhotoId=="string"&&i.iconPhotoId.trim()!==""&&(t+=1);return t}function cn(e,t){return{name:Pe(e.page),tiles:D(e.page).length,entities:Object.keys(e.entities).length,missing:ln(e,t).length,photos:Ma(e.page)}}function yr(e){let t=(i,o,r=`${o}s`)=>`${i} ${i===1?o:r}`,n=`${e.name}: ${t(e.tiles,"tile")}, ${t(e.entities,"entity","entities")}.`;return e.missing>0&&(n+=` ${e.missing} ${e.missing===1?"is":"are"} not in this home. Pick yours below, or leave ${e.missing===1?"it":"them"}.`),e.photos>0&&(n+=` ${t(e.photos,"photo")} stay${e.photos===1?"s":""} behind.`),n}function pn(e,t){if(e.deviceKind===t)return{page:se(e.page,t),leftOut:[]};let n=fe(e.page,t);return e.deviceKind===void 0?{page:se(e.page,t),leftOut:n.leftOut}:n}function wr(e,t,n){let i=new Map;for(let[s,d]of Object.entries(t))d!==""&&d!==s&&dn.test(d)&&i.set(s,d);let o=pn(e,n).page,r=i.size===0?structuredClone(o):sn(o,s=>i.get(s)??kn(s,i)),a=r.backgroundImageId;if(typeof a=="string"&&a.trim()!==""&&!It(a)&&delete r.backgroundImageId,Array.isArray(r.items))for(let s of r.items)C(s)&&(delete s.iconPhotoId,delete s.iconPhotoLook);return r}var Na="dialog.lib-share-page";function _a(e,t){try{let n=URL.createObjectURL(new Blob([e],{type:"application/json"})),i=document.createElement("a");return i.href=n,i.download=t,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e4),!0}catch{return!1}}function Tc(e,t){let n=async r=>{let a=r.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),s=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(e.text),s=!0}catch{}if(!s&&a){a.focus(),a.select(),a.setSelectionRange(0,a.value.length);try{s=document.execCommand("copy")}catch{s=!1}}s||(s=await go(e.text)),t.onSaid(s?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},i=()=>{let r=_a(e.text,e.fileName);t.onSaid(r?{kind:"ok",text:`Saved as ${e.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},o=e.entities===1?"1 entity":`${e.entities} entities`;return c`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>t.onClose()}
    @cancel=${r=>{r.preventDefault(),t.onClose()}}>
    <div class="lib-new-form">
      <div class="new-head">
        <h2>Share ${e.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" @click=${()=>t.onClose()}>${b("close")}</button>
      </div>
      <div class="new-body">
        <p class="sp-lead">Send this text or file to the other person. In Pages they pick New page, then Paste a page.</p>
        <textarea class="sp-text" readonly spellcheck="false" aria-label="Shared page text" .value=${e.text}
          @focus=${r=>r.target.select()}></textarea>
        <p class="sp-note">It has the page's tiles and the ids and names of its ${o}. It has no states, no photos and nothing else from your home.</p>
        ${e.said===void 0?h:c`<p class="lt-line ${e.said.kind==="ok"?"ok":"err"}" role="status">${e.said.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${i}>${b("download")} Download</button>
        <button type="button" class="lib-new-btn primary" @click=${r=>{n(r)}}>Copy text</button>
      </div>
    </div>
  </dialog>`}function Lc(e){let t=e?.querySelector?.(Na);t&&!t.open&&typeof t.showModal=="function"&&t.showModal()}var Ac=T`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var Ka="These become two pages. A change to one never reaches the other.",Nc="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",Fa="dialog.lib-copy";function _c(e,t){let n=t.filter(i=>e.some(o=>w(o,i.ownerId)));return[...n.filter(i=>i.kind==="watch"),...n.filter(i=>i.kind==="iphone")]}function Ha(e){return`${e} (copy)`}function Kc(e,t,n,i=[],o=!1){let r=n.filter(a=>i.some(s=>w(s,a.ownerId))).map(a=>a.ownerId);return{itemId:e,name:t,owners:r,busy:!1,copyName:Ha(t),...o?{others:o}:{}}}function Fc(e,t,n,i){let o=i?t.filter(s=>w(s.ownerId,n)||e.owners.some(d=>w(d,s.ownerId))).map(s=>s.ownerId):e.owners.filter(s=>!w(s,n)),{note:r,...a}=e;return{...a,owners:o}}function br(e,t){if(e.owners.length===0)return"Tick the devices that get the copy.";if(e.others!==!0&&t.length>0&&t.every(n=>e.owners.some(i=>w(i,n.ownerId))))return`Leave ${e.name} on at least one device. To change it everywhere, just edit it.`;if(e.copyName.trim()==="")return"Give the copy a name."}function vr(e,t){return(e??[]).map(n=>{let i=t.find(o=>w(o.ownerId,n.owner_id))?.name;return i===void 0?n.what:`${i}: ${n.what}`})}function qa(e,t){return`${e.name} is on ${K(e.devices)} now. ${t} stays on the other devices.`}async function Hc(e,t,n,i){let o=br(t,n);if(o!==void 0)return{...t,note:{kind:"warn",text:o}};let r=t.copyName.trim(),a=await e.forkPage(t.itemId,t.owners,r);if(!a.ok)return{...t,busy:!1,note:{kind:"err",text:`Not copied. ${a.text}`}};let s=a.reply,{note:d,...l}=t;return{...l,busy:!1,done:{itemId:s.item_id,name:r,devices:n.filter(p=>t.owners.some(f=>w(f,p.ownerId))).map(p=>p.name),rewritten:vr(s.rewritten,i),kept:vr(s.kept,i)}}}function ja(e,t,n){let i=(o,r)=>{let a=t.filter(s=>s.kind===o);return a.length===0?h:c`<div class="lib-copy-group" role="group" aria-label=${r}>
      <span class="lib-copy-kind">${b(o==="iphone"?"phone":"watch")}<span>${r}</span></span>
      ${a.map(s=>{let d=e.owners.some(l=>w(l,s.ownerId));return c`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${Y(d)} ?disabled=${e.busy}
            @change=${l=>n.onTick(s.ownerId,l.target.checked)} />
          <span>${s.name}</span>
        </label>`})}
    </div>`};return c`${i("watch","Watches")}${i("iphone",G("iPhones","Phones"))}`}function qc(e,t,n){let i=e.done,o=br(e,t);return c`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>n.onClose()}
    @cancel=${r=>{r.preventDefault(),e.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${r=>{r.preventDefault(),i===void 0&&o===void 0&&!e.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>Make a copy of ${e.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>n.onClose()}>${b("close")}</button>
      </div>
      ${i===void 0?c`<div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">For which devices?</span>
            <span class="new-step-hint">They get the copy. The others keep ${e.name}.</span></div>
          ${ja(e,t,n)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${Y(e.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${e.busy} @input=${r=>n.onName(r.target.value)} />
        </section>
        <p class="lib-copy-warn">${Ka} Anything on those devices that opened ${e.name} (menu slots, complications, page links) opens the copy.</p>
        ${e.note===void 0?h:c`<p class="lt-line ${e.note.kind}" role="status">${e.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${o??`${e.copyName.trim()}, for ${e.owners.length===1?"1 device":`${e.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${o!==void 0||e.busy}
          title=${o??"Make the copy"}>${e.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:c`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${qa(i,e.name)}</p>
        ${i.rewritten.length===0?c`<p class="lib-copy-none">Nothing on those devices opened ${e.name}, so nothing else changed.</p>`:c`<p class="lib-copy-lead">Now open the copy:</p><ul class="lib-copy-list">${i.rewritten.map(r=>c`<li>${r}</li>`)}</ul>`}
        ${i.kept.length===0?h:c`<p class="lib-copy-lead">Still open ${e.name}, because another device shares the page they sit on:</p>
          <ul class="lib-copy-list">${i.kept.map(r=>c`<li>${r}</li>`)}</ul>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        ${n.onOpen===void 0?h:c`<button type="button" class="lib-new-btn lib-copy-open" @click=${()=>n.onOpen?.(i.itemId)}>Open the copy</button>`}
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
`;function zc(e){let t=e?.querySelector?.(Fa);t&&!t.open&&typeof t.showModal=="function"&&t.showModal()}var kr="wrist_assistant/ready_page";async function Qc(e){return e.connection.sendMessagePromise({type:`${kr}/choices`})}async function Jc(e,t){return(await e.connection.sendMessagePromise({type:`${kr}/build`,...t})).page}var za=["id","gridCol","gridRow","colSpan","rowSpan","customLabel","icon","tileControl","live","dress","showWhen","showWhenTemplate"];function xr(e,t){let n=(Array.isArray(e.items)?e.items:[]).map(i=>{let o=I(i);if(!Object.hasOwn(t.states,o)||De(o)===void 0)return i;let r={...di(Ee(t,o),e)};for(let a of za)Object.hasOwn(i,a)&&(r[a]=i[a]);return jn(i)&&!Object.hasOwn(i,"customLabel")&&delete r.customLabel,Object.fromEntries(Object.entries(r).sort(([a],[s])=>a<s?-1:a>s?1:0))});return{...e,items:n}}var hn=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function at(e,t){let n=e?.entities?.[t];return n?.hidden!==!0&&(n?.entity_category??null)===null}function np(e,t,n){return e.rows.filter(i=>hn.has(i.entityId.slice(0,i.entityId.indexOf(".")))&&at(t,i.entityId)&&!n.has(i.entityId))}var Ua="In no room",Va="On no floor",Pr=["light","climate","water_heater","humidifier","cover","valve","media_player","fan","switch","input_boolean","lock","alarm_control_panel","vacuum","lawn_mower","camera","scene","script","button","input_button","remote","siren","person","weather","calendar","todo","input_select","input_number","timer","automation","binary_sensor","sensor"],Ga=new Map(Pr.map((e,t)=>[e,t]));function Ba(e,t){let n=Ga.get(L(e))??Pr.length;return(t.entities?.[e]?.entity_category??null)===null?n:n+1e3}var un=(e,t)=>typeof e=="string"&&e.trim()!==""?e.trim():t;function ip(e,t,n){let i=t.areas??{},o=new Map;for(let u of e){if(t.entities?.[u.entityId]?.hidden===!0)continue;let y=ne(t,u.entityId),v=y!==void 0&&Object.hasOwn(i,y)?y:"",x=o.get(v);x===void 0?o.set(v,[u]):x.push(u)}let r=(u,y)=>{let v=o.get(u);if(v===void 0)return;let x=v.map(m=>({c:m,at:Ba(m.entityId,t)})).sort((m,W)=>m.at-W.at);return{id:u,name:y,rows:x.map(m=>m.c)}},a=Object.entries(i).flatMap(([u,y])=>{let v=r(u,un(y?.name,u));return v===void 0?[]:[{room:v,floor:y?.floor_id??""}]}),s=n===void 0?void 0:a.find(u=>u.room.id===n)?.room,d=a.filter(u=>u.room!==s),l=Object.entries(t.floors??{}).map(([u,y])=>({id:u,name:un(y?.name,u)})),p=new Set(l.map(u=>u.id)),f=l.flatMap(u=>{let y=d.filter(v=>v.floor===u.id).map(v=>v.room);return y.length===0?[]:[{...u,rooms:y}]}),g=d.filter(u=>!p.has(u.floor)).map(u=>u.room);return g.length>0&&f.push({id:"",name:f.length===0?void 0:Va,rooms:g}),{page:s,floors:f,none:r("",Ua)}}var Ya=8,op=24;function rp(e,t=Ya){return e-t<=1?e:t}function ap(e){return[...e.page===void 0?[]:[e.page],...e.floors.flatMap(t=>t.rooms),...e.none===void 0?[]:[e.none]]}var rt=e=>` ${e.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()} `;function sp(e,t){let n=Object.entries(t.areas??{}).map(([d,l])=>({id:d,said:rt(un(l?.name,d))})).filter(d=>d.said.trim()!==""),i=rt(typeof e.name=="string"?e.name:""),o=n.find(d=>d.said===i)??n.filter(d=>i.includes(d.said)).sort((d,l)=>l.said.length-d.said.length)[0];if(o!==void 0)return o.id;let r=new Map,a=0;for(let d of D(e)){let l=ne(t,I(d));l===void 0||!Object.hasOwn(t.areas??{},l)||(a+=1,r.set(l,(r.get(l)??0)+1))}let s=[...r].sort((d,l)=>l[1]-d[1])[0];return s!==void 0&&s[1]>=2&&s[1]*2>a?s[0]:void 0}function dp(e){return e?.state==="unavailable"?"Unavailable":void 0}function lp(e,t,n){let i=(o,r)=>o.trim().toLowerCase()===r.trim().toLowerCase();return n===void 0||!t.some(o=>i(o,e))||rt(e).includes(rt(n))?e:`${n} ${e}`}function Ip(e,t){if(t===e.start)return e;let{ticksBeforePaste:n,ticksHint:i,...o}=e,r=t==="map"&&o.forKind!==void 0?{...o,forKind:"iphone"}:o;return t==="shared"?{...r,start:t,owners:[],ticksBeforePaste:{owners:e.owners,...i===void 0?{}:{hint:i}}}:e.start==="shared"&&n!==void 0&&e.owners.length===0?{...r,start:t,owners:n.owners,...n.hint===void 0?{}:{ticksHint:n.hint}}:{...r,start:t,...i===void 0?{}:{ticksHint:i}}}function Cp(e,t){let{note:n,...i}=e;return{...i,forKind:t,...e.start==="map"&&t!=="iphone"?{start:"empty"}:{}}}var Qa="dialog.lib-new-page";function Ja(e){let t=new Set;for(let n of Object.keys(e?.states??{})){if(!at(e,n))continue;let i=ne(e,n);i!==void 0&&t.add(i)}return Object.entries(e?.areas??{}).filter(([n])=>t.has(n)).map(([n,i])=>({id:n,name:typeof i?.name=="string"&&i.name.trim()!==""?i.name.trim():n})).sort((n,i)=>n.name.localeCompare(i.name))}function st(e,t){let n={controls:[],more:[]};if(t===void 0)return n;for(let[o,r]of Object.entries(e?.states??{})){if(!at(e,o)||ne(e,o)!==t)continue;let a=r?.attributes?.friendly_name,s=typeof a=="string"&&a.trim()!==""?a.trim():o,d=o.slice(0,o.indexOf("."));(hn.has(d)?n.controls:n.more).push({entityId:o,name:s})}let i=(o,r)=>o.name.localeCompare(r.name)||o.entityId.localeCompare(r.entityId);return n.controls.sort(i),n.more.sort(i),n}function ke(e,t){let n=[...t.controls,...t.more].map(i=>i.entityId);return e.picked===void 0?t.controls.map(i=>i.entityId):n.filter(i=>e.picked.includes(i))}function Rp(e,t,n,i){let o=ke(e,t),r=i?[...o.filter(d=>d!==n),n]:o.filter(d=>d!==n),{note:a,...s}=e;return{...s,picked:r}}var Sr=12;function xe(e){let t=e.speakers??[],n=t.map(r=>r.entity_id),i=t.filter(r=>r.on===!0).map(r=>r.entity_id),o=i.length===0?n:i;return(e.pickedSpeakers===void 0?o:n.filter(r=>e.pickedSpeakers.includes(r))).slice(0,Sr)}function Dp(e,t,n){let i=xe(e),{note:o,...r}=e;return{...r,pickedSpeakers:n?[...i.filter(a=>a!==t),t]:i.filter(a=>a!==t)}}var Tr="wa-new-page-devices",gn;function Ep(e){try{let t=(e??globalThis.localStorage)?.getItem(Tr),n=t?JSON.parse(t):void 0;if(Array.isArray(n))return n.filter(i=>typeof i=="string")}catch{}return gn===void 0?void 0:[...gn]}function Wp(e,t){gn=[...e];try{(t??globalThis.localStorage)?.setItem(Tr,JSON.stringify(e))}catch{}}function Xa(e,t,n){let i=e.filter(o=>n?.(o.ownerId)!==!0);return t===void 0?i.map(o=>o.ownerId):i.filter(o=>t.some(r=>w(r,o.ownerId))).map(o=>o.ownerId)}var Mp="Ticked like your last new page.",Np="Ticked for the watch you just paired.";function _p(e,t,n){return["watch","iphone"].flatMap(i=>{let o=e.filter(r=>r.kind===i);return Xa(o,t?.some(r=>o.some(a=>w(r,a.ownerId)))===!0?t:void 0,n)})}function Kp(e,t,n,i){return{name:e,busy:!1,owners:t,start:"empty",...n===void 0?{}:{ticksHint:n},...i===void 0?{}:{forKind:i}}}function Fp(e,t,n,i){let o=i?t.filter(r=>w(r.ownerId,n)||e.owners.some(a=>w(a,r.ownerId))).map(r=>r.ownerId):e.owners.filter(r=>!w(r,n));return{...e,owners:o}}function Lr(e,t){return e.start==="ready"?t.ready?.find(n=>n.kind===e.ready):void 0}function mn(e,t,n){let i=oe(e,t,n);return n.filter(o=>i.includes(o.kind)&&e.owners.some(r=>w(r,o.ownerId)))}function dt(e,t){return e.fromPage===void 0?void 0:t.pages.find(n=>w(n.id,e.fromPage))}function oe(e,t,n){if(e.start==="map")return["iphone"];if(e.forKind!==void 0)return e.forKind==="both"?["iphone","watch"]:[e.forKind];let i=r=>["watch","iphone"].filter(a=>r.some(s=>s.kind===a)),o=i(n.filter(r=>e.owners.some(a=>w(a,r.ownerId))));if(o.length>0)return o;if(e.start==="page"){let r=dt(e,t)?.deviceKind;if(r!==void 0)return[r]}if(e.start==="shared"){let r=X(e.shared??"");if(r.ok&&r.share.deviceKind!==void 0)return[r.share.deviceKind]}return[i(n)[0]??"watch"]}function Hp(e,t,n){if(e.start!=="page")return!1;let i=dt(e,t)?.deviceKind;return i!==void 0&&i!==n}function lt(e,t){if(e.name.trim()==="")return"Type a name to start.";if(e.start==="ready"){let n=Lr(e,t);if(n===void 0)return"Pick a ready-made page.";if(!n.ready)return n.why??"Your home has nothing for this page yet.";let i=Io(mn(e,t,t.devices??[]),n.kind);if(i!==void 0)return i}if(e.start==="room"){if(e.areaId===void 0)return"Pick a room.";if(ke(e,st(t.hass,e.areaId)).length===0)return"Tick something in the room."}if(e.start==="music"){if(e.speakers===void 0)return Or(e);if(e.speakers.length===0)return"Home Assistant has no speaker yet.";if(xe(e).length===0)return"Tick at least one speaker."}if(e.start==="page"&&(e.fromPage===void 0||dt(e,t)===void 0))return"Pick a page to start from.";if(e.start==="map"&&t.mapFloorId===void 0)return t.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(e.start==="shared"){let n=X(e.shared??"");if(!n.ok)return n.error}}function qp(e,t,n,i){if(lt(e,t)!==void 0)return;let o={page_id:n.toUpperCase(),name:e.name.trim(),device_kind:i},r=Lr(e,t);if(r!==void 0)return{...o,...Ro(r,e.readyPicks)};if(e.start==="room"){let a=mn(e,t,t.devices??[]).filter(s=>s.kind===i).every(Je);return{...o,kind:"room",area_id:e.areaId,entity_ids:ke(e,st(t.hass,e.areaId)),live:a}}if(e.start==="music")return{...o,kind:"music",entity_ids:xe(e)}}function jp(e,t,n,i,o){if(lt(e,t)!==void 0)return;let r=e.name.trim(),a=n.toUpperCase();if(e.start==="map")return{schemaVersion:1,pages:[Ii(a,r,t.mapFloorId)]};if(e.start==="shared"){let d=X(e.shared??"");return d.ok?{schemaVersion:1,pages:[ft(wr(d.share,e.sharedPicks??{},i),a,r)]}:void 0}if(e.start==="page"){let d=dt(e,t);return{schemaVersion:1,pages:[ft(se(d.item,i),a,r)]}}if(e.start==="room"||e.start==="music"||e.start==="ready"){if(o===void 0)return;let d={states:t.hass?.states??{},...t.hass?.entities===void 0?{}:{entities:t.hass.entities}};return{schemaVersion:1,pages:[xr(o,d)]}}let s={schemaVersion:1,pages:[Dn(a,r)]};return e.start==="auto"?Gi(s,a):s}function Za(e,t,n){let i=lt(e,t);if(i!==void 0)return i;let o=e.name.trim(),r=oe(e,t,n),a=mn(e,t,n),s=a.length===0?"on no device yet. Tick a device any time.":a.length===1?`on ${a[0].name}.`:`on ${a.length} devices.`;if(e.start==="room"){let d=ke(e,st(t.hass,e.areaId)).length;return`${o}, ${d} ${d===1?"thing":"things"}, ${s}`}if(e.start==="music"){let d=xe(e).length;return`${o}, ${d} ${d===1?"speaker":"speakers"}, ${s}`}if(e.start==="shared"){let d=X(e.shared??""),l=d.ok?cn(d.share,t.hass?.states??{}).tiles:0;return`${o}, ${l} ${l===1?"tile":"tiles"}, ${s}`}return e.start==="ready"?`${o}, ${r.length>1?"a page for each, ":""}filled from your home, ${s}`:e.start==="map"?`${o}, a map page ${s}`:r.length>1?`${o}, a page for the watch and one for the ${E("iphone",n)}, ${s}`:`${o}, ${e.start==="auto"?"an auto page":"a page"} ${s}`}var es={empty:"Empty",room:"Room",music:"Music",page:"From a page",auto:Ct.kind,map:"Home map",shared:"Paste a page",ready:"Ready-made"};function $r(e,t){switch(e){case"empty":return"Add tiles yourself.";case"room":return"Everything in one room, already in place.";case"music":return"What plays, your speakers and search.";case"page":return"A copy of a page's tiles, to change on its own.";case"auto":return Ct.note;case"map":return t??"On the iPhone the whole page is your home's live map. The watch shows it as one tile.";case"shared":return"A page someone shared with you.";case"ready":return"Filled with your own devices."}}function ts(e){return e==="room"?"home":e==="music"?"music":e==="page"?"duplicate":e==="auto"?"states":e==="map"?"place":e==="shared"?"paste":"grid"}function Ar(e,t,n,i,o,r){return c`<label class="np-check" title=${n}>
    ${mo(e.icons,e.hass?.states??{},n)}
    <span class="np-check-t"><span class="np-check-n">${i}</span><span class="np-check-k">${$e(L(n))}</span></span>
    <input type="checkbox" .checked=${Y(t)} ?disabled=${o} @change=${a=>r(a.target.checked)} />
    <span class="np-check-m" aria-hidden="true">${b("check")}</span>
  </label>`}function fn(e,t,n){return c`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${e}</span>
    <span class="new-step-title">${t}</span>
    <span class="new-step-hint">${n}</span>
  </div>`}function ns(e){return e?c`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:c`<span class="pick-tick off" aria-hidden="true"></span>`}function is(e,t,n){let i=E("iphone",t.devices),o=[["iphone",i.startsWith("i")?i:"Phone"],["watch","Watch"],["both","Both"]];return c`<div class="np-for">
      <div class="np-seg" role="radiogroup" aria-label="What the page is for">${o.map(([r,a])=>c`<button type="button" role="radio"
        class=${e.forKind===r?"on":""} aria-checked=${e.forKind===r?"true":"false"} data-for=${r} ?disabled=${e.busy}
        @click=${()=>n.onFor(r)}>${a}</button>`)}</div>
      ${e.forKind==="both"?c`<p class="np-none">Both makes two pages, one for each. You can change them apart.</p>`:h}
    </div>`}function os(e,t,n,i,o,r){return c`<button type="button" class="np-chip ${e?"on":""}" aria-pressed=${e?"true":"false"} data-owner=${t.ownerId}
    title=${r??h} style=${n===void 0?h:`--c:${n}`} ?disabled=${i} @click=${()=>o(!e)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${t.name}</span>
  </button>`}function rs(e,t,n){let i=e.forKind===void 0?void 0:oe(e,t,t.devices),o=(r,a)=>{let s=i?.includes(r)===!1?[]:t.devices.filter(d=>d.kind===r);return s.length===0?h:c`<div class="np-group" role="group" aria-label=${a}>
      <span class="np-kind">${b(r==="iphone"?"phone":"watch")}<span>${a}</span></span>
      <div class="np-chips">${s.map(d=>{let l=t.locked?.(d.ownerId);return os(e.owners.some(p=>w(p,d.ownerId)),d,t.colorOf?.(d.ownerId),e.busy||l!==void 0,p=>n.onDevice(d.ownerId,p),l)})}</div>
    </div>`};return c`<div class="np-devices">${o("watch","Watches")}${o("iphone",G("iPhones","Phones"))}</div>`}function as(e,t,n){let i=Ja(t.hass);if(i.length===0)return c`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let o=st(t.hass,e.areaId),r=new Set(ke(e,o)),a=s=>s.map(d=>Ar(t,r.has(d.entityId),d.entityId,d.name,e.busy,l=>n.onEntity(d.entityId,l)));return c`<label class="np-area"><span>Room</span>
      <select ?disabled=${e.busy} @change=${s=>n.onArea(s.target.value)}>
        <option value="" ?selected=${e.areaId===void 0} disabled>Pick a room</option>
        ${i.map(s=>c`<option value=${s.id} ?selected=${s.id===e.areaId}>${s.name}</option>`)}
      </select></label>
    ${e.areaId===void 0?h:c`<div class="np-room">
      ${o.controls.length===0?c`<p class="np-none">Nothing to tap in this room.</p>`:a(o.controls)}
      ${o.more.length===0?h:c`<p class="np-more">More in this room</p>${a(o.more)}`}
    </div>`}`}function Or(e){return e.note?.kind==="err"?"Home Assistant did not say which speakers it has. Press Music to ask again.":"Looking for your speakers\u2026"}function ss(e,t,n){if(e.speakers===void 0)return c`<p class="np-none" role="status">${Or(e)}</p>`;if(e.speakers.length===0)return c`<p class="np-none">Home Assistant has no speaker yet. Add one there first.</p>`;let i=new Set(xe(e)),o=i.size>=Sr;return c`<div class="np-room">
    ${e.speakers.map(r=>Ar(t,i.has(r.entity_id),r.entity_id,r.name,e.busy||o&&!i.has(r.entity_id),a=>n.onSpeaker(r.entity_id,a)))}
  </div>`}function ds(e,t){return e.deviceKind===void 0||!pi(t)?e.name:`${e.name} (${E(e.deviceKind,t)})`}function ls(e,t,n){return t.pages.length===0?c`<p class="np-none">Your home has no page to start from yet.</p>`:c`<label class="np-area"><span>Page</span>
    <select ?disabled=${e.busy} @change=${i=>n.onFromPage(i.target.value)}>
      <option value="" ?selected=${e.fromPage===void 0} disabled>Pick a page</option>
      ${t.pages.map(i=>c`<option value=${i.id} ?selected=${e.fromPage!==void 0&&w(e.fromPage,i.id)}>${ds(i,t.devices)}</option>`)}
    </select></label>`}function cs(e,t,n,i){let o=e.name===""?e.entityId:`${e.name} (${e.entityId})`;return c`<label class="np-miss" title=${e.entityId}>
    <span class="np-miss-n">${o}</span>
    <select ?disabled=${n.busy} aria-label=${`Use for ${o}`} @change=${r=>i.onSharedPick(e.entityId,r.target.value)}>
      <option value="" ?selected=${t===""}>Leave it (shows as missing)</option>
      ${e.choices.map(r=>c`<option value=${r.entityId} ?selected=${r.entityId===t}>${r.name}</option>`)}
    </select>
  </label>`}function ps(e,t){let n=X(e.shared??"");return n.ok?oe(e,t,t.devices).flatMap(i=>J(pn(n.share,i).leftOut,i,t.devices)):[]}function us(e,t,n){let i=e.shared??"",o=i.trim()===""?void 0:X(i),r=t.hass?.states??{},a=o?.ok===!0?ln(o.share,r):[],s=d=>{let l=d.target,p=l.files?.[0];l.value="",p!==void 0&&p.text().then(f=>n.onShared(f))};return c`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${Y(i)} ?disabled=${e.busy} @input=${d=>n.onShared(d.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${e.busy} @change=${s} /></label>
      ${o===void 0?c`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:o.ok?c`<span class="np-none">${[yr(cn(o.share,r)),...ps(e,t)].join(" ")}</span>`:c`<span class="np-none np-bad">${o.error}</span>`}
    </div>
    ${a.length===0?h:c`<div class="np-room np-misses">
      ${a.map(d=>cs(d,e.sharedPicks?.[d.entityId]??"",e,n))}
    </div>`}`}function zp(e,t,n){let i=lt(e,t),o=["empty","room","music","page","shared","auto","map"],r=t.devices.length>0,a=oe(e,t,t.devices).length>1?"Make both pages":"Make the page";return c`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>n.onClose()}
    @cancel=${s=>{s.preventDefault(),e.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${s=>{s.preventDefault(),i===void 0&&!e.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="new-head-note">${r?"Name it, tick its devices, pick a start.":"Name it, pick a start."}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${e.busy} @click=${()=>n.onClose()}>${b("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${fn(1,"Name it","The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${Y(e.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${e.busy} @input=${s=>n.onName(s.target.value)} />
        </section>
        ${r?c`<section class="new-step np-step-devices">
          ${fn(2,e.forKind===void 0?"Which devices":"What it is for",e.ticksHint??"The devices that show it. Change it any time.")}
          ${e.forKind===void 0?h:is(e,t,n)}
          ${rs(e,t,n)}
          ${t.waitOuts??h}
        </section>`:h}
        <section class="new-step step-shapes">
          ${fn(r?3:2,"How it starts","Empty, from something you have, or a ready-made page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${o.map(s=>{let d=e.start===s,l=s==="map"&&t.mapFloorId===void 0;return c`<button type="button" class="shape-card np-start ${d?"on":""}" role="radio" aria-checked=${d?"true":"false"}
                data-start=${s} ?disabled=${e.busy||l} title=${$r(s,t.mapRefusal)} @click=${()=>n.onStart(s)}>
                ${s==="map"?Ei("ALPHA"):h}
                <span class="shape-arts">${b(ts(s))}</span>
                <span class="shape-card-name">${es[s]}</span>
                <span class="shape-card-note np-start-n">${$r(s,s==="map"?t.mapRefusal:void 0)}</span>
                ${ns(d)}
              </button>`})}
          </div>
          ${e.start==="room"?as(e,t,n):e.start==="music"?ss(e,t,n):e.start==="page"?ls(e,t,n):e.start==="shared"?us(e,t,n):h}
          ${Mo({pages:t.ready,on:e.start==="ready"?e.ready:void 0,picks:e.readyPicks,kinds:oe(e,t,t.devices),busy:e.busy,icons:t.icons,onPage:n.onReady,onPick:n.onReadyPick,...t.readyPicture===void 0?{}:{picture:t.readyPicture},...t.readyPictureKey===void 0?{}:{pictureKey:t.readyPictureKey}})}
        </section>
        ${e.note===void 0?h:c`<p class="lt-line ${e.note.kind}" role="status">${e.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${Za(e,t,t.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${i!==void 0||e.busy} title=${i??a}>${e.busy?"Making\u2026":a}</button>
      </div>
    </form>
  </dialog>`}function Up(e){let t=e?.querySelector?.(Qa);t&&(!t.open&&typeof t.showModal=="function"&&t.showModal(),t.querySelector("input.new-name")?.select())}var Vp=T`
  ${yo}
  ${No}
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
`;export{mo as a,yo as b,Ss as c,wo as d,Ve as e,Ts as f,ko as g,Ls as h,As as i,Os as j,Is as k,Cs as l,Rs as m,Ds as n,Es as o,Ws as p,Ms as q,Ns as r,_s as s,Ks as t,Fs as u,Hs as v,qs as w,js as x,zs as y,Us as z,Vs as A,Gs as B,Bs as C,Ys as D,Qs as E,Js as F,Xs as G,Zs as H,ed as I,td as J,nd as K,id as L,od as M,rd as N,Nr as O,gd as P,Po as Q,So as R,md as S,Fr as T,yd as U,Ye as V,wd as W,Qe as X,Vr as Y,Gr as Z,Qr as _,Gt as $,Ed as aa,Wd as ba,Ud as ca,Vd as da,Co as ea,Ro as fa,ea as ga,Qt as ha,rl as ia,Ze as ja,ha as ka,Vo as la,Bo as ma,wa as na,P as oa,Fl as pa,be as qa,ir as ra,_ as sa,sr as ta,Zl as ua,pr as va,dc as wa,mr as xa,wc as ya,vc as za,X as Aa,ln as Ba,bc as Ca,Tc as Da,Lc as Ea,Ac as Fa,Nc as Ga,_c as Ha,Kc as Ia,Fc as Ja,Hc as Ka,qc as La,jc as Ma,zc as Na,np as Oa,ip as Pa,Ya as Qa,op as Ra,rp as Sa,ap as Ta,sp as Ua,dp as Va,lp as Wa,Qc as Xa,Jc as Ya,xr as Za,Ip as _a,Cp as $a,Ja as ab,st as bb,Rp as cb,Dp as db,Ep as eb,Wp as fb,Xa as gb,Mp as hb,Np as ib,_p as jb,Kp as kb,Fp as lb,oe as mb,Hp as nb,lt as ob,qp as pb,jp as qb,zp as rb,Up as sb,Vp as tb};
