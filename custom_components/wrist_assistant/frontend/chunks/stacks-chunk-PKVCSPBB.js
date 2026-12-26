import{v as po}from"./stacks-chunk-TJAWOXME.js";import{a as uo,c as ho,d as re,h as fo,j as go,k as Nt}from"./stacks-chunk-GTTODKP4.js";import{Aa as ro,Ha as Mt,Ia as Be,Ja as ao,La as Ye,bb as so,cb as lo,db as co,w as io,za as oo}from"./stacks-chunk-N3UCAEZO.js";import{a as Ui,b as ze,l as Ve,m as Bi,o as Yi}from"./stacks-chunk-M64UFXZI.js";import{D as vo}from"./stacks-chunk-6YSDSYAR.js";import{r as _t,u as mo}from"./stacks-chunk-BH47FZTU.js";import{e as ji,g as zi}from"./stacks-chunk-UTJ56PHO.js";import{Fa as Mi,Ga as Ni,Ka as _i,Na as Ki,Oa as Fi,Pa as Hi,S as Ei,Ta as qi,W as Wi,a as qe,h as Ri}from"./stacks-chunk-TVAZM7FB.js";import{B as he,E as je,Md as Rt,Q as Ue,R as Vi,U as Gi,Wj as no,ci as Et,di as Ji,jj as Wt,lj as Zi,mi as Xi,nj as Ge,oj as eo,pj as to,th as Qi,z as ue}from"./stacks-chunk-XGHPS46Q.js";import{Ia as yo,_a as wo}from"./stacks-chunk-KIFIQZN7.js";import{d as Di}from"./stacks-chunk-OQMEYGK3.js";import{a as di}from"./stacks-chunk-VK3J5KGL.js";import{d as Ii,e as Ci,q as Dt}from"./stacks-chunk-V3CT5JOP.js";import{A as j,B as Ot,D as It,E as Fe,L as ki,M as xi,N as Pi,O as $i,S as Si,T as Ti,U as Li,aa as X,b as Lt,ba as Ct,ca as Ai,da as He,i as wi,ja as Oi,k as vi,m as bi,o as ce,u as At,z as pe}from"./stacks-chunk-KDUPRFTD.js";import{k as ai}from"./stacks-chunk-A4C5OZBB.js";import{Bb as _e,Cb as xt,Db as Pt,Eb as li,Fb as ci,Hb as $t,Ib as pi,Jb as ui,Nb as St,d as oe,lb as kt,mb as $,yb as Me,zb as Ne}from"./stacks-chunk-TL7QLCPS.js";import{a as J,j as si}from"./stacks-chunk-HG7G4FWA.js";import{b as M,c as se}from"./stacks-chunk-IC6NNBQN.js";import{Lh as b,hg as Ee,mg as ii,ng as oi,pf as xn,qf as Pn,wg as q,xg as We}from"./stacks-chunk-3NWE7HTO.js";import{X as w,aa as fi,da as gi,ea as mi,ga as Tt,la as yi,va as Ke}from"./stacks-chunk-TB62MNFX.js";import{d as E,f as hi,g as K}from"./stacks-chunk-GQGGOYSE.js";import{B as $n,Ea as ft,G as ht,H as Sn,I as Tn,Jc as Zn,Tc as ei,Uc as bt,Vc as ti,Wc as ni,ba as Ln,l as B}from"./stacks-chunk-HA2F4GQH.js";import{b as ri}from"./stacks-chunk-MK36K5LQ.js";import{b as T,f as c,g as vn,h as bn,i as h,l as kn}from"./stacks-chunk-GHN5HH5K.js";import{Gd as Yn,Hd as Qn,Jd as Jn,Kd as Xn,ad as wt,bd as Re,d as Y,ed as _n,fd as Kn,gd as vt,h as Wn,hd as Fn,jd as Hn,md as qn,nd as jn,od as zn,pd as Un,qd as Vn,rd as Gn,sd as ie,td as Q,u as Mn,ud as Bn,w as Nn,x as yt}from"./stacks-chunk-XRACYBPP.js";import{B as In,I as Oe,J as Cn,L as Dn,O as Ie,R as Rn,S as En,T as Ce,X as le,Y as De,j as C,k as An,l as de,m as D,n as gt,o as Ae,v as I,w as L,x as On,y as mt}from"./stacks-chunk-AMEPJECS.js";import{a as O}from"./stacks-chunk-2SQX62BC.js";var z=17;function Kt(e,t,n){let i=t===void 0?void 0:e?.render(t,z,"#ffffff");return c`<span class="at-chip" style=${`--k:${En(Rn(n),"#8E8E93")}`}>
    <svg width=${z} height=${z} viewBox=${`0 0 ${z} ${z}`} aria-hidden="true">${i??vn`<circle cx=${z/2} cy=${z/2} r=${z/5} fill="#ffffff" />`}</svg>
  </span>`}function bo(e,t,n,i){let o=Me(_e({states:t},n),i);return Kt(e,o.icon,o.color)}var ko=T`
  .at-chip {
    flex: none; width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--k, #8E8E93) 62%, #17191d);
  }
  .at-chip > svg { width: 17px; height: 17px; display: block; }
`;function Mr(e,t){return e.name.localeCompare(t.name)}function Nr(e){let{hass:t,onPage:n,hidden:i}=e,o={},r=new Map,a=0;for(let[g,u]of Object.entries(t.states??{})){if(u===void 0)continue;let y=Ne(g);if(y===void 0){a+=1;continue}i?.has(g)===!0&&!n.has(g)||(r.set(g,Cn(y.domain)),o[g]=u)}let s=Fi(t),d=g=>({...g,kind:r.get(g.entityId)??""}),l=Ki(o,void 0,s).map(d),p=new Map;for(let g of l)p.set(g.kind,(p.get(g.kind)??0)+1);let f=[...p].map(([g,u])=>({name:g,count:u})).sort(Mr);return{candidates:l,kinds:f,leftOut:a}}function Es(e,t,n,i){let o=n===""?e:e.filter(r=>r.kind===n);return Hi(o,t,Number.POSITIVE_INFINITY,i===void 0?void 0:r=>r.area===i)}var xo=class{constructor(){this.ids=[];this.names=[];this.registries=[];this.shownKey=""}poolFor(t){let{hass:n}=t,i=[],o=[];for(let d in n.states)i.push(d),o.push(n.states[d]?.attributes?.friendly_name);let r=[n.entities,n.devices,n.areas],a=[...t.onPage].filter(d=>t.hidden?.has(d)===!0).sort().join(`
`);return this.pool!==void 0&&a===this.shownKey&&t.hidden===this.hidden&&Ft(i,this.ids)&&Ft(o,this.names)&&Ft(r,this.registries)||(this.pool=Nr(t),this.ids=i,this.names=o,this.registries=r,this.shownKey=a,this.hidden=t.hidden),this.pool}};function Ft(e,t){if(e.length!==t.length)return!1;for(let n=0;n<e.length;n+=1)if(e[n]!==t[n])return!1;return!0}var Je=60;function Ws(e,t,n){let i=Math.max(t,Je),o=n>=0?Math.ceil((n+1)/Je)*Je:0;return Math.min(e,Math.max(i,o))}function _r(e,t,n){return n===0?-1:Math.max(0,Math.min(n-1,e+t))}function So(e,t,n){if(n.length===0)return-1;let i=n[t];if(i===void 0)return 0;if(e==="ArrowLeft"||e==="ArrowRight")return _r(t,e==="ArrowLeft"?-1:1,n.length);let o=e==="ArrowDown",r=p=>o?p>i.top+1:p<i.top-1,a=n.map((p,f)=>({b:p,i:f})).filter(({b:p})=>r(p.top));if(a.length===0)return t;let s=a.reduce((p,f)=>o?Math.min(p,f.b.top):Math.max(p,f.b.top),o?1/0:-1/0),d=p=>p.left+p.width/2,l=p=>Math.abs(d(p)-d(i));return a.filter(({b:p})=>Math.abs(p.top-s)<=1).reduce((p,f)=>l(f.b)<l(p.b)?f:p).i}function Ms(e,t){return e.findIndex(n=>!t.has(n.entityId))}var Ns={label:Kr("designer"),hint:"Draw the tile yourself in the complication editor: values, gauges, charts, lists and taps"};function Kr(e){return mt[e]??e}var R=e=>mt[e]??e,Po=e=>Me({entityId:e},void 0).icon,_s=[{key:"musicHub",label:R("music_hub"),chip:"Media",icon:$.musicHub.add.icon,hint:"Now playing, on your Music Assistant speakers",done:`Added a ${R("music_hub")} tile.`},{key:"template",label:R("template"),chip:"Others",icon:$.template.add.icon,hint:"Shows text from a Home Assistant template",done:`Added a ${R("template")} tile.`},{key:"assist",label:R("assist"),chip:"Others",icon:Po(xt),hint:"Ask Home Assistant's Assist by voice",done:`Added an ${R("assist")} tile.`},{key:"speak",label:R("speak_message"),chip:"Others",icon:Po(Pt),hint:"Says a message out loud on your speakers",done:`Added a ${R("speak_message")} tile. Pick its speakers in the tile's settings before saving.`},{key:"pointControl",label:R("point_control"),chip:"Others",icon:$.pointControl.add.icon,hint:"Aim at a device to control it",done:`Added a ${R("point_control")} tile.`},{key:"leaving",label:$.house.add.leaving.customLabel,chip:"Others",icon:$.house.add.leaving.icon,hint:"Turns off lights, fans and players, with Undo",done:`Added the ${$.house.add.leaving.customLabel} tile.`},{key:"hush",label:$.house.add.hush.customLabel,chip:"Others",icon:$.house.add.hush.icon,hint:"Quiets the players, and plays them again",done:`Added the ${$.house.add.hush.customLabel} tile.`},{key:"lockup",label:$.house.add.lockup.customLabel,chip:"Others",icon:$.house.add.lockup.icon,hint:"Locks up and arms, after a look at what is open",done:`Added the ${$.house.add.lockup.customLabel} tile.`},{key:"check",label:$.house.add.check.customLabel,chip:"Others",icon:$.house.add.check.icon,hint:"Low batteries, offline devices, updates, backups",done:`Added the ${$.house.add.check.customLabel} tile.`}],Ks={spacer:{label:R("spacer"),icon:void 0,hint:"Empty space between tiles",also:"spacer"},header:{label:R("divider"),icon:void 0,hint:"A line across the page, with a title if you like"},pageLink:{label:R("page"),icon:kt.pageLink.icon,hint:"Goes to another page"},peekLink:{label:R("show_page"),icon:kt.peekLink.icon,hint:"Opens a page over this one for a quick look"},httpAction:{label:R("http_action"),icon:$t("httpAction").icon,hint:"Runs one of your HTTP actions"},statusPage:{label:R("status_page"),icon:$t("statusPage").icon,hint:"Opens one of your status pages"}};function Fs(e){return e.startsWith("live:")?Kn(e.slice(5)):void 0}var Fr="Other tiles",Hs={rooms:"Rooms and scenes",lights:"Lights and shades",doors:"Doors and locks",warm:"Warm and cool",music:"Music and TV",people:"People",safety:"Cameras and safety",energy:"Energy and water",sky:"Sky and weather",time:"Days and time",things:"Things you have",any:"For anything",go:"Go somewhere",layout:"Layout",house:"House buttons",do:"Do something",show:"Show something"},Xe=[{key:"rooms",boards:[1,10,23],faces:["nursery"]},{key:"lights",boards:[31,32,41]},{key:"doors",boards:[35,42]},{key:"warm",boards:[9,34,43]},{key:"music",boards:[36,44,45]},{key:"people",boards:[15,46]},{key:"safety",boards:[7,18,47]},{key:"energy",boards:[21,48]},{key:"sky",boards:[49],faces:["sunpath"]},{key:"time",boards:[37,50]},{key:"things",boards:[22,33,38,51]},{key:"any",boards:[52],faces:["count","head"]}],qs=Xe.map(e=>e.key);function Hr(e){return(Xe.find(t=>t.faces?.includes(e.id))??Xe.find(t=>e.board!==null&&t.boards.includes(e.board)))?.key??"things"}var js=4;function qr(){let e=jn();return Xe.map(({key:t})=>({key:t,cards:e.filter(n=>Hr(n)===t).map(n=>`live:${n.id}`)}))}var $o=12;function zs(e,t,n,i){let o=e.trim().toLowerCase().split(/\s+/).filter(a=>a!=="");return o.join("").length<3?[]:_n.filter(a=>{let s=a.name.toLowerCase();return o.every(d=>s.includes(d))&&!a.fits.some(d=>d.none)&&(i.later||!ie(a))&&je(n,a)}).slice(0,$o).flatMap(a=>{let s=a.fits.some(p=>p.roles!==void 0),d=t.filter(p=>Hn(a,ue(n,p.entityId),s?he(n,p.entityId):[])),l=[...d.filter(p=>p.area===i.room),...d.filter(p=>p.area!==i.room)].slice(0,$o);return l.length===0?[]:[{face:a,devices:l}]})}var Us=[...qr(),{key:"go",cards:["pageLink","peekLink","statusPage"]},{key:"layout",cards:["spacer","header"]},{key:"house",cards:["leaving","hush","lockup","check"]},{key:"do",cards:["assist","speak","httpAction","pointControl"]},{key:"show",cards:["musicHub","template","homeMap","mapPage","designer"]}];function Vs(e,t,n){let i=e.trim().toLowerCase().split(/\s+/).filter(r=>r!=="");if(i.length===0)return!0;let o=`${t.label} ${t.hint} ${t.also??""} ${n}`.toLowerCase();return i.every(r=>o.includes(r))}function Gs(e,t){return e<=0?"":t?"On the page":`${e} on the page`}var Bs="On this page",Ys="Added";function Qs(e,t,n){let i=e.trim().toLowerCase();return i===""||!t.some(o=>o.toLowerCase().startsWith(i))?!1:!n.some(o=>o.name.toLowerCase().startsWith(i))}var Js=24,Xs="addTile:maybe",Zs={title:"Add a tile",back:"Page",backTitle:"Back to the page's settings",start:"Click a device to see its looks, or drag it onto the page",startTouch:"Tap a device to see its looks",pickLook:"pick a look",looksOpen:"looks open",addFirst:"Add it",takeOut:"Take it out again",undo:"Undo",done:"Done",devices:"Your devices",all:"Add all",add:"Add",cancel:"Cancel",suggested:"Suggested for this page",others:Fr,othersLine:"Rooms, energy, links, house actions and more",looks:"Looks",whichDevice:"Which device should it be for?",whichRoom:"Which room is the tile for?",whichCar:"Which car is the tile for?",search:"Search your home",noKinds:"No tile of that name."};function ed(e,t){switch(e){case"template":case"pointControl":return{kind:e};case"musicHub":return{kind:"musicHub",players:pi(t)};case"assist":return{kind:"entity",entityId:xt,picker:$.assist.add.picker};case"speak":return{kind:"entity",entityId:Pt,picker:$.speak.add.picker};case"leaving":case"hush":case"lockup":case"check":return{kind:"entity",entityId:li[e]}}}function td(e,t){if(e==="musicHub"&&t===!1)return ui}function nd(){return B("iPhone only","Phone only")}function id(){return`Only the ${B("iPhone","phone")} draws these. A watch's page cannot have them.`}var Qe=e=>$.phoneTiles[e]?.add.icon,od=[{key:"map",label:"Map",icon:Qe("map"),hint:"Shows people and places on a map",done:"Added a Map tile."},{key:"chart",label:"Chart",icon:Qe("chart"),hint:"Graphs a sensor's history",done:"Added a Chart tile."},{key:"textField",label:"Text field",icon:Qe("textField"),hint:"Sends typed text to a Home Assistant entity",done:"Added a Text field tile."},{key:"web",label:"Web card",icon:Qe("web"),hint:"Shows a web page",done:"Added a Web card tile."}];function rd(e){return{kind:e}}function ad(e,t){switch(e){case"onPage":return t?`${t} is already on this page.`:"That tile is already on this page.";case"smartPage":return"This page fills itself with tiles, so none can be added by hand.";case"mapPage":return"This is a map page: it holds its Home map tile alone, so no tiles can be added. Press Make it a normal page in its settings to add some.";case"systemPage":return"This page belongs to the app, so no tiles can be added to it.";case"noPage":return"This page is gone. It may have been deleted somewhere else.";case"badItems":return"The tiles on this page could not be read, so adding one would lose them."}}var sd="Not added: a tile is being moved. Try it again.",dd="This screen is full, so it was not added.",ld="This screen has no room for all of them, so none were added.";function cd(e){return`Add ${e} tiles?`}function pd(e){return e<=0?"":e===1?"1 tile added.":`${e} tiles added.`}function ud(e,t="watch"){if(e<=0)return;let n=ft(t);return e===1?`1 entity is left out: the ${n} has no tile for its kind.`:`${e} entities are left out: the ${n} has no tile for their kind.`}function hd(e,t=Je){let n=Math.min(e,t);return n===e?`Show ${e} more`:`Show ${n} more (${e} left)`}function fd(e,t,n,i="watch"){return n===0?`Home Assistant has no entity the ${ft(i)} has a tile for.`:e.trim()!==""?t===""?"Nothing matches that search.":"Nothing of that kind matches the search.":t===""?"Nothing to add.":"There is nothing of that kind."}var Ht="Plain",To=e=>`plain:${e}`;function jr(e){return{key:e.id,name:e.name,hint:e.for,control:Re,face:e}}function $d(e,t,n=!0){if(Fn(t))return{live:[],plain:[]};let i=zr(qn(ue(e,t),he(e,t)).filter(s=>(n||!ie(s))&&je(e,s)).map(jr)),o=Zi({entityId:t},e.states).filter(s=>s.value!==Re),a=(o.length>0?o:i.length>0?[{value:Wt,label:"Button"}]:[]).map(s=>({key:To(s.value),name:s.label,hint:io(L(t),s.value),control:s.value}));return{live:i,plain:a}}function zr(e){let t=e[0];if(t===void 0)return[];let n=wt.filter(o=>o!==t.face?.feel).flatMap(o=>e.find(r=>r.face?.feel===o)??[]),i=[t,...n];return[...i,...e.filter(o=>!i.includes(o))]}var Ze=6,Lo={all:!1},Ur={clear:"Clear",real:"Real",fun:"Fun",scenic:"Scenic",numbers:"Numbers"};function Ao(e){return wt.map(t=>({feel:t,label:Ur[t],count:e.filter(n=>n.face?.feel===t).length})).filter(t=>t.count>0)}var qt=e=>e.live.length>Ze;function Oo(e,t,n){if(!qt(e))return e;if(t.all){let r=t.feel===void 0?[]:e.live.filter(a=>a.face?.feel===t.feel);return r.length===0?e:{live:r,plain:[]}}let i=e.live.slice(0,Ze),o=i.some(r=>r.key===n)?void 0:e.live.find(r=>r.key===n);return{live:o===void 0?i:[...i.slice(0,-1),o],plain:e.plain}}function Sd(e,t){return e.tileControl===Re?Gn(e,t)?.id:To(Ge(e))}function Vr(e,t,n,i,o){let r=de(t).find(l=>Y(l.id,n)),a=r===void 0?void 0:D(r).find(l=>Y(l.id,i));if(a===void 0)return t;if(o.face===void 0)return eo(t,n,i,o.control);let s=I(a),d=Yn(t,n,i,o.face.id,ue(e,s),he(e,s));for(let[l,p]of Object.entries(Vn(a).with)){let f=Bn(o.face,l);if(f===void 0||p.every(u=>f.domains.includes(L(u))))continue;let g=p.filter(u=>f.domains.includes(L(u)));d=Qn(d,n,i,f,g.length===0?null:g)}return d}function Td(e,t,n){let i=Number(n.colSpan)||1,o=Number(n.rowSpan)||1;if(e.face===void 0?to(e.control,i,o):zn(e.face,t,i,o))return;let r=et(e,t,L(I(n)));return{id:String(n.id??""),cols:r.colSpan,rows:r.rowSpan}}function et(e,t,n){if(e.face!==void 0){let[i,o]=e.face.size[t].first;return{colSpan:i,rowSpan:o}}return ze({id:"",kind:n,...e.control===Wt?{}:{control:e.control}},t)}function Ld(e,t,n,i){let o=typeof t.id=="string"&&t.id!==""?t.id:"T",r={pages:[{id:"P",items:[{...t,id:o}]}]};return{...D(de(Vr(e,r,"P",o,n))[0])[0],gridCol:0,gridRow:0,...et(n,i,L(I(t)))}}function jt(e,t,n){let{colSpan:i,rowSpan:o}=et(e,t,n);return i>=o*1.9}function Io(e,t,n){return t==="iphone"&&et(e,t,n).colSpan>9&&!jt(e,t,n)}var Co="240px",Gr=7,Ut=new WeakMap,Vt;function Br(e,t){return typeof IntersectionObserver>"u"?!1:(Vt??=new IntersectionObserver(n=>{for(let i of n)Ut.get(i.target)?.(i.isIntersecting)},{rootMargin:Co,scrollMargin:Co}),Ut.set(e,t),Vt.observe(e),!0)}function Yr(e){Ut.delete(e),Vt?.unobserve(e)}var fe=new Set,zt=0;function Qr(e){if(fe.add(e),zt!==0)return;let t=()=>{let n=performance.now()+Gr;for(let i of fe)if(fe.delete(i),i(),performance.now()>=n)break;zt=fe.size>0?requestAnimationFrame(t):0};zt=requestAnimationFrame(t)}var Gt=class extends di{constructor(){super(...arguments);this.seen=!1;this.stale=!0;this.job=()=>{!this.isConnected||!this.seen||!this.stale||this.draw===void 0||(this.stale=!1,this.setValue(this.draw()))}}render(n,i){return i()}update(n,[i,o]){let r=this.deps,a=r!==void 0&&r.length===i.length&&i.every((s,d)=>Object.is(s,r[d]));return this.deps=i,this.draw=o,a||(this.stale=!0),this.el===void 0&&n.parentNode instanceof Element&&this.look(n.parentNode),!this.stale||!this.seen&&this.el!==void 0?bn:(this.stale=!1,o())}look(n){Br(n,o=>{this.seen=o,o&&this.stale&&Qr(this.job)})&&(this.el=n)}disconnected(){this.el!==void 0&&Yr(this.el),this.seen=!1,fe.delete(this.job)}reconnected(){this.el!==void 0&&this.look(this.el)}},tt=ri(Gt);var Jr=2.6;function Xr(e,t,n){let i=e?.(t.page),o=i?.layout.tiles??[];if(i===void 0||o.length===0)return;let r=Math.min(...o.map(m=>m.x)),a=Math.min(...o.map(m=>m.y)),s=Math.max(...o.map(m=>m.x+m.width))-r,d=Math.max(...o.map(m=>m.y+m.height))-a;if(!(s>0&&d>0))return;let l=Math.min(n.width/s,n.height/d,Jr),p={...i.input(l),kindOnly:!0},f=t.states??{},g=t.pages??[],u=t.templates??new Map,y=Object.keys(f),v=y.length===0&&u.size===0&&g.length===0?p:{...p,pages:[...p.pages,...g],states:{...p.states,...f},testedIds:new Set([...p.testedIds??[],...y]),templates:new Map([...p.templates??[],...u])},x=m=>Math.round(m*l*100)/100;return c`<span class="at-pic" style=${`width:${x(s)}px;height:${x(d)}px`}>${o.map(m=>c`<span
    class="at-pic-tile ${t.outline===!0&&m.tile.id===t.tile.id?"outline":""}"
    style=${`left:${x(m.x-r)}px;top:${x(m.y-a)}px;width:${x(m.width)}px;height:${x(m.height)}px`}>${no(m.tile,{width:m.width,height:m.height},v,i.layout.unit)}</span>`)}</span>`}var Bt={one:{width:112,height:92},wide:{width:244,height:92},big:{width:244,height:158}},Yt={all:"All looks",fewer:"Fewer looks",kinds:"Kinds of look"};function Zr(e,t,n){if(!qt(e))return{chips:[],foot:void 0};let i=e.live.length;if(!t.all)return{chips:[],foot:{id:`${n}all`,label:Yt.all,count:i,on:!1,to:{all:!0},says:`All ${i} looks`}};let o=Ao(e.live),r=o.find(s=>s.feel===t.feel)?.feel,a=(s,d,l)=>({id:`${n}feel-${s??"all"}`,label:d,count:l,on:r===s,to:{all:!0,...s===void 0?{}:{feel:s}},says:`${d}, ${l} ${l===1?"look":"looks"}`});return{chips:o.length<2?[]:[a(void 0,"All",i),...o.map(s=>a(s.feel,s.label,s.count))],foot:{id:`${n}fewer`,label:Yt.fewer,on:!1,to:Lo,says:`Show only the first ${Ze}`}}}function ea(e,t){return`${t.name}. ${t.hint}${e.role==="option"&&e.on(t)?" Added.":""}`}function ta(e,t,n){let i=e.on(t),o=Io(t,e.device,e.kind),r=o||jt(t,e.device,e.kind),a=e.events(t),s=e.role==="radio";return c`<button type="button" role=${e.role} id=${e.id?.(t)??h} data-look=${t.key}
    class="tl-card ${i?"on":""} ${r?"wide":""} ${o?"big":""} ${e.lit?.(t)===!0?"hl":""}" ?disabled=${e.disabled===!0}
    tabindex=${s&&n?"0":"-1"} aria-checked=${s?i?"true":"false":h} aria-selected=${s?h:i?"true":"false"}
    aria-label=${ea(e,t)} title=${t.hint}
    @mousedown=${s?void 0:d=>d.preventDefault()}
    @pointerdown=${a.down} @pointermove=${a.move} @pointerleave=${a.leave} @click=${a.click}>
    <span class="tl-well" style=${`--k:${t.face?.color??"#8E8E93"}`}>${tt([t.key,...e.deps],()=>{let d=e.sample(t);return(d===void 0?void 0:Xr(e.frame,d,o?Bt.big:r?Bt.wide:Bt.one))??c`<span class="tl-none">${b("shape")}</span>`})}</span>
    <span class="tl-name"><span>${t.name}</span>${i?c`<i class="tl-tick" aria-hidden="true">${b("check")}</i>`:h}</span>
  </button>`}function na(e,t,n){let i=e==="ArrowLeft"||e==="ArrowUp";if(e==="ArrowLeft"||e==="ArrowRight"){let r=n.map((a,s)=>s).sort((a,s)=>Math.abs(n[a].top-n[s].top)>1?n[a].top-n[s].top:n[a].left-n[s].left);return r[r.indexOf(t)+(i?-1:1)]??(i?-1:n.length)}let o=So(e,t,n);return o!==t?o:i?-1:n.length}function Qt(e,t){if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key))return;let n=[...e.currentTarget.querySelectorAll(t)],i=n.indexOf(e.target);if(i<0)return;e.preventDefault();let o=n.map(a=>a.getBoundingClientRect()),r=e.key==="Home"?0:e.key==="End"?n.length-1:na(e.key,i,o);n[r]?.focus()}function jd(e){let t=e.open?.now??{all:!0},{live:n,plain:i}=e.open===void 0?e.looks:Oo(e.looks,t,[...e.looks.live,...e.looks.plain].find(e.on)?.key),{chips:o,foot:r}=e.open===void 0?{chips:[],foot:void 0}:Zr(e.looks,t,e.idStart??"tl-"),a=[...n,...i],s=a.find(e.on)??a[0],d=u=>u.map(y=>ta(e,y,y===s)),l=e.role==="option",p=n.length>0&&i.length>0,f=(u,y)=>y.length===0?h:c`<div class="tl-grid" role=${l?"group":h} aria-label=${l?u:h}>${d(y)}</div>`,g=(u,y)=>c`<button type="button" class="${y} ${u.on?"on":""} ${e.litId===u.id?"hl":""}" id=${u.id} role=${l?"option":h}
    tabindex=${l?"-1":h} aria-selected=${l?u.on?"true":"false":h} aria-pressed=${!l&&y==="tl-chip"?u.on?"true":"false":h}
    aria-label=${u.says} @mousedown=${l?v=>v.preventDefault():void 0}
    @click=${v=>ia(v,u,()=>e.open?.to(u.to))}>${u.label}${u.count===void 0?h:c`<i>${u.count}</i>`}</button>`;return c`<div class="tl-all">
    ${o.length===0?h:c`<div class="tl-chips" role="group" aria-label=${Yt.kinds}>${o.map(u=>g(u,"tl-chip"))}</div>`}
    <div class="tl" role=${l?"presentation":"radiogroup"} aria-label=${l?h:e.label} @keydown=${l?void 0:u=>Qt(u,".tl-card:not(:disabled)")}>
      ${f(e.label,n)}
      ${r===void 0?h:g(r,"tl-more")}
      ${p?c`<div class="tl-plain" aria-hidden="true">${Ht}</div>`:h}
      ${f(p?`${e.label}, ${Ht.toLowerCase()}`:e.label,i)}
    </div>
    ${e.note===void 0?h:c`<div class="tl-note">${e.note}</div>`}
  </div>`}function ia(e,t,n){let i=e.currentTarget,o=i?.closest?.(".tl-all")??void 0,r=i!==null&&typeof i.matches=="function"&&i.matches(":focus-visible");n(),!(o===void 0||t.to.feel!==void 0)&&(requestAnimationFrame(()=>(t.to.all?o.querySelector(".tl-chip.on")??o:o).scrollIntoView({block:"nearest"})),r&&requestAnimationFrame(()=>(o.querySelector(".tl-chip.on")??o.querySelector(".tl-more"))?.focus()))}var zd=T`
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
`;function ge(e){return Sn(e.appVersion,e.appBuild)}function Jt(e){return e.some(t=>t.platform!==void 0||$n(t.appVersion,ht))?"a newer HouseLit":`HouseLit ${Ln(ht)}`}function oa(e){let t=e.filter(n=>!ge(n));if(t.length!==0)return`${K(t.map(n=>n.name))} ${t.length===1?"needs":"need"} ${Jt(t)} for live tiles.`}function Ro(e){return Tn(e.appVersion,e.appBuild)}function Do(e,t="the newer looks"){let n=e.filter(i=>!Ro(i));if(n.length!==0)return`${K(n.map(i=>i.name))} ${n.length===1?"needs":"need"} ${Jt(n)} for ${t}.`}function me(e,t){let n=D(e),i=n.map(Q).filter(d=>d.length>0),o=i.length===0?void 0:oa(t),r=i.some(d=>d.every(ie))?Do(t.filter(ge)):void 0,s=[e,...n].some(d=>typeof d[Ue]=="string"&&d[Ue]!==""&&d[Ue]!==Vi)?Do(t,"the style"):void 0;return[...o===void 0?[]:[`${o} Live tiles are buttons there.`],...r===void 0?[]:[`${r} Those tiles are buttons there.`],...s===void 0?[]:[`${s} The app's own look is drawn there.`]]}var ra=41;function Eo(e){return e!==void 0&&(vt(e)?.board??0)>=ra}function Wo(e,t){let n=Eo(t)?Ro:ge,i=e.filter(a=>!n(a));if(i.length===0)return;let o=K(i.map(a=>a.name)),r=i.length===1;return`${o} ${r?"needs":"need"} ${Jt(i)}. Update ${r?"it, or untick it":"them, or untick them"}.`}function Mo(e,t){let n=e.ask?.options??[];return n.find(i=>i.id===t?.[e.kind])?.id??n[0]?.id}function No(e,t){let n=Mo(e,t);return{kind:e.kind,live:!0,...n===void 0?{}:e.ask?.send==="area_id"?{area_id:n}:{entity_ids:[n]}}}var _o=[{key:"home",title:"Around the home",line:"One subject each"},{key:"rooms",title:"Rooms",line:"For the room you are in"},{key:"moments",title:"Moments",line:"For what you are doing"},{key:"glance",title:"At a glance",line:"To be read from across the room"}],aa={bathroom:"rooms",bedroom:"rooms",living:"rooms",laundry:"rooms",garage:"rooms",hallway:"rooms",movie:"moments",dinner:"moments",game:"moments",focus:"moments",workout:"moments",holidays:"moments"};function Ko(e){return Eo(e.kind)?aa[e.kind]??"glance":"home"}function sa(e){let t=_o.flatMap(({key:n})=>e.filter(i=>Ko(i)===n));return[...t.filter(n=>n.ready),...t.filter(n=>!n.ready)]}function Fo(e,t){return Kt(e.icons,t.icon,vt(t.kind)?.wash[0])}function da(e,t,n){let i=e.on===t.kind,o=Mo(t,e.picks);return c`<div class="rp-card ${i?"on":""}">
    <button type="button" class="rp-b" role="radio" aria-checked=${i?"true":"false"} data-ready=${t.kind} title=${t.line} tabindex=${n?"0":"-1"}
      ?disabled=${e.busy} @click=${()=>e.onPage(t.kind)}>
      <span class="rp-art ${e.kinds.includes("iphone")?"":"w"}">${tt([t.kind,o,e.kinds.join(),e.pictureKey?.(t),e.icons,e.picture===void 0],()=>e.kinds.map(r=>e.picture?.(t,r)??c`<span class="rp-wait ${r==="watch"?"":"ph"}"></span>`))}</span>
      <span class="rp-n">${Fo(e,t)}<span>${t.name}</span></span>
      <span class="rp-line">${t.line}</span>
      <span class="pick-tick ${i?"":"off"}" aria-hidden="true">${i?c`<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>`:h}</span>
    </button>
    ${!i||t.ask===void 0?h:c`<label class="rp-ask"><span>${t.ask.words}</span>
      <select ?disabled=${e.busy} @change=${r=>e.onPick(t.kind,r.target.value)}>
        ${t.ask.options.map(r=>c`<option value=${r.id} ?selected=${r.id===o}>${r.name}</option>`)}
      </select></label>`}
  </div>`}function Ho(e){if(e.pages?.length===0)return h;let t=e.pages===void 0?[]:sa(e.pages),n=t.filter(r=>!r.ready),i=t.filter(r=>r.ready),o=i.find(r=>r.kind===e.on)??i[0];return c`<div class="rp" role="radiogroup" aria-label="Ready-made pages" @keydown=${r=>Qt(r,".rp-b:not(:disabled)")}>
    <p class="rp-head"><b>Ready-made pages</b><span>Filled with your own devices. Change anything after.</span></p>
    ${e.pages===void 0?c`<p class="rp-none" role="status">Looking at your home…</p>`:_o.map(r=>{let a=i.filter(d=>Ko(d)===r.key);if(a.length===0)return h;let s=a.length===i.length;return c`${s?h:c`<p class="rp-group"><b>${r.title}</b><span>${r.line}</span></p>`}
          <div class="rp-grid" role="group" aria-label=${s?h:r.title}>${a.map(d=>da(e,d,d===o))}</div>`})}
    ${n.length===0?h:c`<p class="rp-none">Not for your home yet</p>
      <ul class="rp-no">${n.map(r=>c`<li title=${r.line}>${Fo(e,r)}<span><b>${r.name}</b><i>${r.why??"Nothing for it yet"}</i></span></li>`)}</ul>`}
  </div>`}var qo=T`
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
`;var F=12;function Zt(e){return e==="watch"?"iphone":"watch"}function gl(e,t){return`Copy to my ${E(e,t)}`}function la(e){return e.map(({name:t,reason:n})=>({name:t,why:/\bpage\b/.test(n)?"page":"tile"}))}function Z(e,t,n){let i=E(t,n),o=(r,a,s)=>{let d=e.filter(l=>l.why===r).map(l=>l.name);return d.length===0?[]:[`Left out: ${K(d)}. ${d.length===1?a:s}`]};return[...o("tile",`The ${i} cannot show it.`,`The ${i} cannot show them.`),...o("page",`The ${i} does not have the page it opens.`,`The ${i} does not have the pages they open.`)]}var en=new Set(["divider","spacer","designer"]),Uo=new Set(["divider","designer"]);function Xt(e,t,n,i){if(en.has(L(I(e))))return!0;let o=typeof e.tileControl=="string"?e.tileControl:void 0,r=Q(e),a=s=>Ui({...o===void 0?{}:{control:o},...s===void 0?{}:{live:s}},t,n,i);return r.length===0?a():r.every(s=>a(s.id))}function ca(e,t,n,i){if(en.has(L(I(e))))return{colSpan:t,rowSpan:n};let o=Math.max(t,2),r=Math.max(n,2),a=Q(e);if(Xt(e,i,o,r))return{colSpan:o,rowSpan:r};let s=a.length===0?5:Math.max(...a.flatMap(l=>l.size[i].least.map(([,p])=>p))),d;for(let l=o;l<=F;l++)for(let p=r;p<=Math.max(r,s);p++)Xt(e,i,l,p)&&(d===void 0||l*p<d.colSpan*d.rowSpan)&&(d={colSpan:l,rowSpan:p});return d??{colSpan:o,rowSpan:r}}function jo(e,t){return e.row<t.row+t.rowSpan&&t.row<e.row+e.rowSpan&&e.col<t.col+t.colSpan&&t.col<e.col+e.colSpan}function pa(e,t,n){let i={...Ce(e)},o=Ve(e,t),r=ca(o,i.colSpan,i.rowSpan,n),a={...i,...r,col:Math.max(0,Math.min(i.col,F-r.colSpan))};return{tile:e,is:L(I(e)),was:i,size:r,place:a,works:()=>Xt(o,n,a.colSpan,a.rowSpan)}}var H=e=>e.row+e.rowSpan;function ua(e,t,n){let i=e.map(s=>pa(s,t,n)).sort((s,d)=>s.was.row-d.was.row||s.was.col-d.was.col),o=D(t).map(s=>({...Ce(s)})),r=e.some(s=>Q(Ve(s,t)).length>0),a=0;for(let[s,d]of r?ha(o):[[0,1/0]]){let l=f=>f.row>=s&&f.row<d,p=i.filter(f=>l(f.was));if(p.length!==0){fa(p,o.filter(l),r);for(let f of p)f.place.row+=a;a=Math.max(...p.map(f=>H(f.place)))}}return i.sort((s,d)=>s.place.row-d.place.row||s.place.col-d.place.col).map(({place:s,tile:d})=>({...d,gridCol:s.col,gridRow:s.row,colSpan:s.colSpan,rowSpan:s.rowSpan}))}function ha(e){let t=[];for(let n of[...e].sort((i,o)=>i.row-o.row)){let i=t.at(-1);i!==void 0&&n.row<i[1]?i[1]=Math.max(i[1],H(n)):t.push([n.row,H(n)])}return t}function fa(e,t,n){let i=[];for(let{place:d}of e){for(;;){let l=i.filter(p=>jo(p,d));if(l.length===0)break;d.row=Math.min(...l.map(H))}i.push(d)}let o=e.every(d=>d.place.row===d.was.row);ma(i);let r=t.length>e.length,a=e.some(({was:d,size:l})=>d.colSpan!==l.colSpan||d.rowSpan!==l.rowSpan);if(!n||!(r||a)||o&&!r&&!zo(t))return;let s=Math.max(...i.map(H));for(let{place:d,is:l}of e)if(!Uo.has(l))for(;H(d)<s&&!i.some(p=>p!==d&&jo(p,{...d,rowSpan:d.rowSpan+1}));)d.rowSpan++;(!zo(i)||!e.every(d=>d.works()))&&ga(e)}function ga(e){let t=o=>o.reduce((r,a)=>r+a.place.colSpan,0),n=[];for(let o of e){Object.assign(o.place,o.size,o.is==="divider"?{colSpan:F}:{});let r=n.at(-1);r!==void 0&&t(r)+o.place.colSpan<=F?r.push(o):n.push([o])}let i=0;for(let o of n){let r=o.filter(d=>!Uo.has(d.is));for(let d=r.length===0?0:F-t(o);d>0;d--)r.reduce((l,p)=>p.place.colSpan<l.place.colSpan?p:l).place.colSpan++;let a=Math.max(...o.map(d=>d.place.rowSpan));for(let d=0;d<F;d++){for(let l of r)l.place.rowSpan=a+d;if(r.every(l=>l.works()))break}let s=0;for(let{place:d}of o)d.row=i,d.col=s,s+=d.colSpan;i=Math.max(...o.map(d=>H(d.place)))}}function ma(e){let t=new Set(e.flatMap(i=>Array.from({length:i.rowSpan},(o,r)=>i.row+r))),n=new Map([...t].sort((i,o)=>i-o).map((i,o)=>[i,o]));for(let i of e)i.row=n.get(i.row)}function zo(e){if(e.length===0)return!1;let t=new Set;for(let n of e)for(let i=n.row;i<H(n);i++)for(let o=n.col;o<Math.min(n.col+n.colSpan,F);o++)t.add(i*F+o);return t.size===F*(Math.max(...e.map(H))-Math.min(...e.map(n=>n.row)))}function Vo(e,t,n,i){if(!In(e,t))return"tile";let o=I(e),r=L(o)==="page"||L(o)==="show_page"?On(o):void 0;if(!(r===void 0||i!==void 0&&w(r,i)))return n.hasPage?.(r)===!1?"page":void 0}function Go(e,t,n){return Jn(e,i=>t.hasPage?.(i)===!1&&!(n!==void 0&&w(i,n)))}function tn(e,t){let n=(t.nameOf??(i=>Ie(i)))(e).trim();return n===""?Oe(L(I(e))):n}function ye(e,t,n={}){if(!Array.isArray(e.items))return{page:e,leftOut:[]};let i=[],o=[];for(let r of D(e)){let a=Vo(r,t,n,gt(e));a===void 0?o.push(Go(r,n,gt(e))):i.push({name:tn(r,n),why:a})}return{page:{...e,items:ua(o,e,t)},leftOut:i}}function nt(e,t,n){return t.filter(i=>i.kind===e&&n?.(i.ownerId)!==!0)}function Bo(e,t,n){return{what:"page",itemId:e.id,name:e.name,kind:t,owners:n.slice(0,1).map(i=>i.ownerId),busy:!1}}function Yo(e,t,n,i){let{note:o,...r}=e;return{...r,owners:t.filter(a=>w(a.ownerId,n)?i:e.owners.some(s=>w(s,a.ownerId))).map(a=>a.ownerId)}}function nn(e,t,n){if(!(e.owners.length>0||n))return t.length===0?"Only a Home Assistant administrator can make a page no device has.":"Tick a device for the copy."}async function Qo(e,t,n,i){let o=nn(t,nt(t.kind,n),i);if(o!==void 0)return{...t,busy:!1,note:{kind:"warn",text:o}};let r=await e.copyToKind(t.itemId,t.kind,{ownerIds:t.owners});if(!r.ok)return{...t,busy:!1,note:{kind:"err",text:`Not copied. ${r.text}`}};let{note:a,...s}=t,d=n.filter(p=>t.owners.some(f=>w(f,p.ownerId))).map(p=>p.name),l=E(t.kind,n);return{...s,busy:!1,done:{itemId:r.reply.id,said:`${t.name} is now ${l==="iPhone"?"an":"a"} ${l} page too${d.length===0?", on no device yet":`, on ${K(d)}`}.`,leftOut:Z(la(r.reply.left_out??[]),t.kind,n)}}}function we(e,t){return D(e).filter(n=>t.some(i=>Y(i,n.id)))}function ya(e,t,n,i,o={}){let r={page:n,added:[],there:0,leftOut:[]};for(let a of we(e,t)){let s=Vo(a,i,o);if(s!==void 0){r.leftOut.push({name:tn(a,o),why:s});continue}if(St(r.page,I(a))!==void 0){r.there+=1;continue}let{groupId:d,...l}=Ve(a,e),p=Nn({...Go(l,o),...va(l,i)});r.page=Mn(r.page,Yi(Gi(p,e,r.page),r.page),!0),r.added.push(String(p.id))}return r}function wa(e){let[t]=Q(e);return t===void 0?{}:{live:t.id}}function va(e,t){let n=Ce(e),i=L(I(e));return en.has(i)?{colSpan:n.colSpan,rowSpan:n.rowSpan}:ze({id:"",kind:i,control:Ge(e),...wa(e)},t)}function ba(e,t){let n=t.filter(o=>e.some(r=>w(r,o.ownerId)));if(n.length===0)return"Not shown yet";if(n.length===1)return n[0].name;let i=n.every(o=>o.kind==="watch")?"watches":n.every(o=>o.kind==="iphone")?`${E("iphone",n)}s`:"devices";return`On ${n.length} ${i}`}function Jo(e,t,n,i){return gi(e,t).filter(o=>!C(o.item.dynamicConfig)&&o.item.mapPage!==!0).map(o=>{let r=n.length>0&&n.every(a=>St(o.item,I(a))!==void 0);return{itemId:o.id,name:o.name,off:r,where:r?"Already there":ba(o.owners,i)}})}var ka=4;async function Xo(e,t,n,i,o,r={}){try{for(let a=ka;;a--){let s=await e.readItem("pages",i),d=Array.isArray(s.document.pages)?s.document.pages:[],l=d.find(C);if(l===void 0)return{ok:!1,text:"That page is gone."};let p=ya(t,n,l,o,r),f=s.name??(typeof l.name=="string"?l.name:"the page"),g={ok:!0,itemId:i,pageName:f,added:p.added,there:p.there,leftOut:p.leftOut};if(p.added.length===0)return g;try{return await e.saveItem("pages",i,s.revision,{...s.document,pages:d.map(u=>u===l?p.page:u)}),g}catch(u){if(We(u)!=="conflict"||a<=1)throw u}}}catch(a){return{ok:!1,text:q(a)}}}function Zo(e,t={}){return e.length===1?tn(e[0],t):`${e.length} tiles`}function er(e,t){let n=e.added.length;return n===0?e.there>0?`${e.pageName} has ${e.there===1?"it":"them"} already.`:`Nothing went to ${e.pageName}.`:e.there>0||e.leftOut.length>0?`${n} ${n===1?"tile is":"tiles are"} on ${e.pageName} too.`:`${t} ${n===1?"is":"are"} on ${e.pageName} too.`}function tr(e,t){return n=>fi(e,t,n)!==void 0}var xa="dialog.lib-copy-kind";function Pa(e){return`${e==="iPhone"?"an":"a"} ${e}`}var nr=e=>c`<p class="lt-line warn" role="status">${e}</p>`;function $a(e,t,n,i,o){let r=i.flatMap(a=>a.off?[]:n?.pages.find(s=>w(s.id,a.itemId))?.owners??[]);return me({...e,items:we(e,t)},o.filter(a=>r.some(s=>w(s,a.ownerId))))}var ir=class{constructor(t,n){this.host=t;this.input=n;t.addController(this)}hostUpdated(){if(this.form===void 0)return;let n=this.host.renderRoot?.querySelector?.(xa);n&&!n.open&&typeof n.showModal=="function"&&n.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(t){let n=this.input(),i=Zt(mi(t,n.devices));this.form=Bo(t,i,nt(i,n.devices,n.locked));let o=ye(t.item,i,this.options(n,i));this.seen={page:o.page,leftOut:Z(o.leftOut,i,n.devices)},this.host.requestUpdate()}openTiles(t,n,i){i.length!==0&&(this.form={what:"tiles",page:t,tileIds:[...i],kind:Zt(n),busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let t=this.form;if(t===void 0)return h;let n=this.input(),i=t.what==="page"?`Copy ${t.name} to ${Pa(E(t.kind,n.devices))}`:`Copy ${this.tilesName(t,n)} to which ${E(t.kind,n.devices)} page?`;return c`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${i} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${i}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>this.close()}>${b("close")}</button></div>
        ${t.done!==void 0?this.renderDone(t.done,n):t.what==="page"?this.renderPage(t,n):this.renderTiles(t,n)}
      </div>
    </dialog>`}renderPage(t,n){let i=nt(t.kind,n.devices,n.locked),o=E(t.kind,n.devices),r=nn(t,i,n.admin),a=t.kind==="watch",s=this.seen===void 0?void 0:n.picture?.(this.seen.page,t.kind,a?132:112);return c`<div class="new-body ck-page">
        ${s===void 0?h:c`<div class="ck-pic ${a?"watch":""}">${s}</div>`}
        <div class="ck-words">
          <p>You get a new ${o} page with the same tiles, arranged for the ${a?"small":"bigger"} screen.</p>
          <p>After that they are two pages. A change to one never touches the other.</p>
          ${(this.seen?.leftOut??[]).map(d=>c`<p class="ck-left">${d}</p>`)}
          ${i.length===0?c`<p class="ck-left">Your home has no ${o} that can take it yet. The copy waits in your pages.</p>`:c`<div class="ck-devs" role="group" aria-label="Show it on">${ji(i.map(d=>({ownerId:d.ownerId,name:d.name,kind:d.kind,color:n.colorOf?.(d.ownerId),on:t.owners.some(l=>w(l,d.ownerId)),title:`Show the copy on ${d.name}`,busy:t.busy}))).map(d=>zi(d,(l,p)=>this.set(Yo(t,i,l,p))))}</div>`}
          ${this.pageOff(t,n).map(nr)}
          ${t.note===void 0?h:c`<p class="lt-line ${t.note.kind}" role="alert">${t.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${r??h}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${t.busy||r!==void 0||n.store===void 0}
          title=${r??"Make the copy"} @click=${()=>{this.makePage(t)}}>${t.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}pageOff(t,n){return this.seen===void 0?[]:me(this.seen.page,n.devices.filter(i=>t.owners.some(o=>w(o,i.ownerId))))}async makePage(t){let n=this.input();if(n.store===void 0||t.busy)return;let i={...t,busy:!0};this.set(i);let o=await Qo(n.store,t,n.devices,n.admin),r=this.pageOff(t,n);this.form===i&&this.set(o.done===void 0?o:{...o,done:{...o.done,leftOut:[...o.done.leftOut,...r]}})}renderTiles(t,n){let i=E(t.kind,n.devices),o=we(t.page,t.tileIds),{leftOut:r}=ye({...t.page,id:"",items:o},t.kind,this.options(n,t.kind)),a=r.length===o.length,s=n.library===void 0||a?[]:Jo(n.library,t.kind,o,n.devices);return c`<div class="new-body">
        ${Z(r,t.kind,n.devices).map(d=>c`<p class="ck-left">${d}</p>`)}
        ${a?h:s.length===0?c`<p class="ck-left">Your home has no ${i} page these can go on yet. Make one with New page, or copy the whole page.</p>`:c`<div class="ck-list">${s.map(d=>c`<button type="button" class="ck-to" ?disabled=${d.off||t.busy} @click=${()=>{this.makeTiles(t,d.itemId)}}>
              ${b(t.kind==="watch"?"watch":"phone")}<span>${d.name}</span><small>${d.where}</small></button>`)}</div>
            ${$a(t.page,t.tileIds,n.library,s,n.devices).map(nr)}`}
        ${t.note===void 0?h:c`<p class="lt-line ${t.note.kind}" role="alert">${t.note.text}</p>`}
      </div>`}async makeTiles(t,n){let i=this.input();if(i.store===void 0||t.busy)return;let{note:o,...r}=t,a={...r,busy:!0};this.set(a);let s=await Xo(i.store,t.page,t.tileIds,n,t.kind,this.options(i,t.kind));this.form===a&&this.set(s.ok?{...r,done:{itemId:n,said:er(s,this.tilesName(t,i)),leftOut:Z(s.leftOut,t.kind,i.devices)}}:{...r,note:{kind:"err",text:`Not copied. ${s.text}`}})}renderDone(t,n){return c`<div class="new-body ck-done" role="status">
        <p>${t.said}</p>
        ${t.leftOut.map(i=>c`<p class="ck-left">${i}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),n.onOpen(t.itemId)}}>Open it</button>
      </div>`}tilesName(t,n){return Zo(we(t.page,t.tileIds),this.options(n,t.kind))}options(t,n){return{...t.library===void 0?{}:{hasPage:tr(t.library,n)},...t.nameOf===void 0?{}:{nameOf:t.nameOf}}}set(t){this.form=t,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},Sl=T`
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
`;var ve=236,on=86,ar={topCenter:-90,topRight:-45,rightCenter:0,bottomRight:45,bottomCenter:90,bottomLeft:135,leftCenter:180,topLeft:-135},it=["topCenter","topRight","rightCenter","bottomRight","bottomCenter","bottomLeft","leftCenter","topLeft"];function Sa(e,t){if(Math.hypot(e,t)<44)return;let n=Math.atan2(t,e)*180/Math.PI,i,o=1/0;for(let[r,a]of Object.entries(ar)){let s=Math.abs((n-a+540)%360-180);s<o&&(o=s,i=r)}return i}function Ta(e,t){let n=[];for(let i of t){let o=e===void 0?void 0:yi(e,i)?.menus?.entity,r=e===void 0?void 0:Tt(e,o),a=n.find(s=>s.menuId===void 0?r===void 0:r!==void 0&&w(s.menuId,r.id));a!==void 0?a.owners.push(i):n.push({menuId:r?.id,name:r?.name??"The app's own menu",owners:[i]})}return n}function sr(e){let t=ce(e);return At(t)===void 0?"all":t}function La(e){return`${At(sr(e))?.label??"All"} menu`}function Aa(e){return ce(e)!==""}function rn(e,t,n){if(!X(t).includes(n))return He(e,n);let i={list:"entity",entityId:n};return Ot(e,i,structuredClone(pe(t,i)))}function or(e,t){if(X(e).includes(t))return e;let n=structuredClone(Ct(e,ce(t)));return n.length===0?Ai(e,t):Ot(e,{list:"entity",entityId:t},n)}function be(e,t,n){let i=r=>X(r).includes(n);if(i(e)!==i(t))return!1;if(!i(e))return!0;let o={list:"entity",entityId:n};return JSON.stringify(pe(e,o))===JSON.stringify(pe(t,o))}function ot(e){return e.length<=1?e[0]??"":`${e.slice(0,-1).join(", ")} and ${e[e.length-1]}`}var an=class e{constructor(){this.held=new Map;this.pending=new Map;this.reading=new Set;this.listeners=new Set;this.saving=!1;this.made=new Map;this.waiting=[];this.making=!1}listen(t){return this.listeners.add(t),()=>this.listeners.delete(t)}changed(){this.making||(this.waiting=this.waiting.filter(t=>!t()));for(let t of[...this.listeners])t()}get dirty(){return this.pending.size>0}static keyOf(t){return t.menuId===void 0?`app:${t.owners.map(n=>n.toUpperCase()).join(",")}`:t.menuId.toUpperCase()}get waits(){return this.making}heldDocument(t){return this.held.get(t.toUpperCase())?.document}documentOf(t){let n=this.pending.get(e.keyOf(t));return n!==void 0?n.document:t.menuId===void 0?Lt():this.heldDocument(t.menuId)}follow(t,n,i,o){let r=n.toUpperCase(),a=this.held.get(r);a!==void 0&&(i===void 0||a.revision>=i)||this.pending.has(r)||this.saving||this.reading.has(r)||(this.reading.add(r),Ee(t,"menus",n).then(s=>{this.held.set(r,{revision:s.revision,document:s.document}),this.changed()},s=>o(q(s))).finally(()=>this.reading.delete(r)))}ownElsewhere(t,n,i){let o=this.documentOf(n);if(o===void 0)return[];let r=e.keyOf(n);return t.filter(a=>{if(e.keyOf(a)===r)return!1;let s=this.documentOf(a);return s!==void 0&&X(s).includes(i)&&!be(s,o,i)})}editEvery(t,n,i,o,r=!1,a){if(this.making)return!1;let s=t.map(g=>this.documentOf(g)),d=t.findIndex(g=>e.keyOf(g)===e.keyOf(n));if(d<0||s.some(g=>g===void 0))return!1;let l=r?new Set:new Set(this.ownElsewhere(t,n,i).map(g=>e.keyOf(g))),p=o(s[d]),f=[];return t.forEach((g,u)=>{if(l.has(e.keyOf(g)))return;let y=s[u],v=u===d?p:rn(y,p,i);u!==d&&be(y,v,i)||this.put(g,i,y,v)&&f.push({set:g,before:y,after:v})}),f.length===0?!1:(this.noteStep(i,f,a),this.changed(),!0)}endRun(){this.run=void 0}noteStep(t,n,i){let o=i===void 0?void 0:`${t}|${i}|${n.map(a=>e.keyOf(a.set)).join("|")}`;if(o!==void 0&&this.run?.key===o){this.run.parts.forEach((a,s)=>{a.after=n[s].after});return}this.run=o===void 0?void 0:{key:o,parts:n};let r=a=>()=>{this.run=void 0;for(let s of n)this.waiting.push(()=>this.restore(s.set,t,s[a]));this.changed()};this.onStep?.({back:r("before"),again:r("after")})}restore(t,n,i){let o=t.menuId===void 0?this.made.get(e.keyOf(t)):void 0,r=o===void 0?t:{...t,menuId:o},a=this.documentOf(r);return a===void 0?!1:(be(a,i,n)||this.put(r,n,a,rn(a,i,n)),!0)}put(t,n,i,o){if(o===i)return!1;let r=e.keyOf(t);t.menuId===void 0&&this.made.delete(r);let a=this.pending.get(r),s=a?.base??(t.menuId===void 0?void 0:this.held.get(r)?.revision);if(t.menuId!==void 0&&s===void 0)return!1;let d=new Set(a?.entities??[]);d.add(n);let l=t.menuId===void 0?Lt():this.held.get(r).document;return!this.saving&&[...d].every(p=>be(o,l,p))?(this.pending.delete(r),!0):(this.pending.set(r,{menuId:t.menuId,owners:[...t.owners],document:o,base:s,entities:d}),!0)}discard(){return this.saving||this.pending.size===0?!1:(this.pending.clear(),this.run=void 0,this.waiting=[],this.changed(),!0)}async save(t,n){if(this.saving||this.pending.size===0)return;this.saving=!0,this.changed();let i=[];try{for(let[o,r]of[...this.pending]){this.making=r.menuId===void 0;let a=r.menuId===void 0?await this.makeMenu(t,n,o,r):await this.saveMenu(t,n,o,r);this.making=!1;let s=this.pending.get(o);if(a!==void 0)i.push(a);else if(s===r)this.pending.delete(o);else if(s!==void 0){let d=this.held.get(o);d!==void 0&&this.pending.set(o,{...s,base:d.revision,document:rr(d.document,s.document,s.entities)})}}}finally{this.making=!1,this.saving=!1,this.changed()}return i.length===0?void 0:`The quick menu was not saved. ${i.join(" ")}`}async saveMenu(t,n,i,o){let r=o.menuId,a=o.document,s=o.base;for(let d=0;d<2;d++)try{let l=await n.saveItem("menus",r,s,Oi(a));this.held.set(i,{revision:l.revision,document:a});return}catch(l){if(d>0||We(l)!=="conflict")return q(l);try{let p=await Ee(t,"menus",r);a=rr(p.document,o.document,o.entities),s=p.revision,this.held.set(i,{revision:p.revision,document:p.document})}catch(p){return q(p)}}}async makeMenu(t,n,i,o){let[r,...a]=o.owners;if(r===void 0)return;let s=await n.createMenu("entity","Entity quick menu",po("entity",o.document),r);if(!s.ok)return s.text;this.made.set(i,s.reply.id),await Ee(t,"menus",s.reply.id).then(d=>{this.held.set(s.reply.id.toUpperCase(),{revision:d.revision,document:d.document})},()=>{});for(let d of a){let l=await n.pickMenu(d,"entity",s.reply.id);if(!l.ok)return l.text}}};function rr(e,t,n){return[...n].reduce((i,o)=>rn(i,t,o),e)}var P=new an,S=class extends kn{constructor(){super(...arguments);this.entityId="";this.owners=[];this.devices=[];this.device="";this.targets=bi;this.catalogKnown=!1;this.statusPagesKnown=!1;this.httpLibrary=void 0;this.dragged=!1;this.uiState=new Map;this.symbols=new Ri(()=>this.requestUpdate())}connectedCallback(){super.connectedCallback(),this.unlisten=P.listen(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this.unlisten?.(),this.unlisten=void 0}willUpdate(n){n.has("entityId")&&n.get("entityId")!==void 0&&(this.selected=void 0,this.note=void 0)}updated(){let n=this.hass;if(n!==void 0)for(let i of this.sets()){if(i.menuId===void 0)continue;let o=this.library===void 0?void 0:Tt(this.library,i.menuId)?.revision;P.follow(n,i.menuId,o,r=>{this.note=r})}}sets(){return Ta(this.library,this.owners)}shownSet(){let n=this.sets(),i=r=>{let a=P.documentOf(r);return a!==void 0&&X(a).includes(this.entityId)},o=n.find(r=>r.owners.some(a=>w(a,this.device)));return o!==void 0&&i(o)?o:n.find(i)??o??n[0]}documentOf(n){return P.documentOf(n)}edit(n,i,o=!1,r){return this.note=void 0,P.editEvery(this.sets(),n,this.entityId,i,o,r)}viewHost(n,i){let o=this.hass,r=this.icons;if(!(o===void 0||r===void 0))return{hass:o,icons:r,symbols:this.symbols,document:i,targets:this.targets,catalogKnown:this.catalogKnown,...this.httpLibrary===void 0?{}:{httpLibrary:this.httpLibrary},statusPagesKnown:this.statusPagesKnown,get busy(){return P.waits},uiState:this.uiState,screen:{width:205,height:251},scale:1,switcherPages:[],edit:(a,s)=>this.edit(n,a,!1,s),endCoalesce:()=>P.endRun(),requestUpdate:()=>this.requestUpdate()}}render(){let n=this.entityId;if(!Aa(n)||this.hass===void 0)return h;let i=this.sets();if(i.length===0)return c`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;let o=this.shownSet()??i[0],r=this.documentOf(o),a=La(n);if(r===void 0||i.some(k=>P.documentOf(k)===void 0))return c`<p class="qm-line">Reading the menu…</p>`;let s=X(r).includes(n),d={list:"entity",entityId:n},l=s?pe(r,d):Ct(r,ce(n)),p=Ni("Which menu",s?"own":"type",[["type",a],["own","Its own menu"]],k=>{k==="own"?this.edit(o,ne=>or(ne,n)):this.edit(o,ne=>He(ne,n)),this.selected=void 0}),f=this.viewHost(o,r),g=s&&this.selected!==void 0?l.find(k=>w(j(k),this.selected)):void 0,u=i.filter(k=>be(P.documentOf(k),r,n)),y=Ke(u.flatMap(k=>k.owners),this.devices),v=this.entityName(),x=P.ownElsewhere(i,o,n),m=Ke(x.flatMap(k=>k.owners),this.devices),W=m.length===1,ee=i.filter(k=>!u.includes(k)&&!x.includes(k)),te=Ke(ee.flatMap(k=>k.owners),this.devices);return c`
      <div class="qm-mode">${p}</div>
      <div class="qm-grid ${s?"own":"type"}">
        ${this.renderRing(o,r,l,s)}
        ${this.renderList(o,r,l,s)}
      </div>
      ${s?c`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${g!==void 0&&f!==void 0?this.renderSlotCard(f,o,d,g):h}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${v}${y.length===0?"":c`, on ${ot(y)}`}.</p>
          <button type="button" class="pe-btn" @click=${()=>{this.edit(o,k=>He(k,n)),this.selected=void 0}}>
            ${b("undo")}<span>Back to the ${a.toLowerCase()}</span></button>
        </div>
        ${ee.length===0?h:c`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${te.length===0?"Some devices":ot(te)} still ${te.length===1?"uses":"use"} the ${a.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>k)}>
            ${b("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(o,x,m,W)}`:c`
        <p class="qm-line">${sr(n)==="all"?"This tile uses the All menu":`Every ${a.replace(/ menu$/,"").toLowerCase()} uses the ${a.toLowerCase()}`}.${i.length===1?c` It is part of ${o.name}${y.length===0?"":c`, on ${ot(y)}`}.`:h}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>or(k,n))}>
            ${b("plus")}<span>Give it its own menu</span></button>
          ${o.menuId===void 0||i.length>1?h:c`<button type="button" class="pe-btn"
            @click=${()=>{wo(void 0,yo("menus",o.menuId))}}>
            ${b("radial")}<span>Edit the ${a.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(o,x,m,W)}`}
      ${this.note===void 0?h:c`<p class="qm-line warn" role="alert">${this.note}</p>`}`}renderElsewhere(n,i,o,r){if(i.length===0)return h;let a=o.length===0?"Some devices have their":`${ot(o)} ${r?"has its":"have their"}`;return c`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${a} own menu for this. Your edits leave ${r?"it as it is":"them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${()=>this.edit(n,s=>s,!0)}>
        ${b("duplicate")}<span>${r?"Make it the same too":"Make them the same too"}</span></button>
    </div>`}entityName(){let n=this.hass?.states[this.entityId]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:this.entityId}slotName(n,i){let o=this.hass===void 0?void 0:{hass:this.hass,targets:this.targets,document:n};return o===void 0?"":Ye(o,i)}pick(n,i,o,r){if(!i)return;if(r!==void 0){let s=j(r);this.selected=w(s,this.selected)?void 0:s;return}let a;this.edit(n,s=>{let d=ki(s,{list:"entity",entityId:this.entityId},{position:o,targets:this.targets});return a=d.id,d.document}),a!==void 0&&(this.selected=a,this.actionsOpen=a)}move(n,i,o){this.edit(n,r=>Pi(r,{list:"entity",entityId:this.entityId},i,o))}onDotDown(n,i){if(n.button!==0)return;let o=n.currentTarget.closest(".qm-ring");o!==null&&(this.press={id:i,pointerId:n.pointerId,x:n.clientX,y:n.clientY,ring:o},n.currentTarget.setPointerCapture(n.pointerId))}onDotMove(n){let i=this.press;if(i===void 0||i.pointerId!==n.pointerId||this.drag===void 0&&Math.hypot(n.clientX-i.x,n.clientY-i.y)<5)return;let o=i.ring.getBoundingClientRect(),r=n.clientX-o.left,a=n.clientY-o.top;this.drag={id:i.id,x:r,y:a,to:Sa(r-ve/2,a-ve/2)}}onDotUp(n,i){let o=this.press;if(o===void 0||o.pointerId!==n.pointerId)return;let r=this.drag;this.press=void 0,this.drag=void 0,r!==void 0&&(this.dragged=!0,r.to!==void 0&&(this.move(i,r.id,r.to),this.selected=r.id))}onDotCancel(){this.press=void 0,this.drag=void 0}onDotKey(n,i,o){let r=n.key==="ArrowRight"||n.key==="ArrowDown"?1:n.key==="ArrowLeft"||n.key==="ArrowUp"?-1:0;if(r===0||typeof o.position!="string")return;n.preventDefault();let a=it.indexOf(o.position);a<0||this.move(i,j(o),it[(a+r+it.length)%it.length])}renderRing(n,i,o,r){let a=this.icons,s=ve/2,d=r?this.drag:void 0,l=f=>{let g=(ar[f]??0)*Math.PI/180;return{x:s+on*Math.cos(g),y:s+on*Math.sin(g)}},p=It().map(f=>({position:f,slot:o.find(g=>g.position===f)}));return c`<div class="qm-ring ${d===void 0?"":"dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${ve} ${ve}`} aria-hidden="true"><circle cx=${s} cy=${s} r=${on}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${d?.to===void 0?h:c`<span class="qm-drop" style=${`left:${l(d.to).x}px;top:${l(d.to).y}px`} aria-hidden="true"></span>`}
      ${qe(p,f=>f.slot===void 0?`free:${f.position}`:`slot:${j(f.slot)}`,({position:f,slot:g})=>{let{x:u,y}=l(f),v=Fe(f).toLowerCase();if(g===void 0)return r?c`<button type="button" class="qm-dot free" style=${`left:${u}px;top:${y}px`}
              title=${`Add a slot at ${v}`} aria-label=${`Add a slot at ${v}`}
              @click=${()=>this.pick(n,r,f,void 0)}>${b("plus")}</button>`:c`<span class="qm-dot empty" style=${`left:${u}px;top:${y}px`} aria-hidden="true"></span>`;let x=Be(g),m=j(g),W=r&&w(m,this.selected),ee=this.slotName(i,g),te=a===void 0?h:Mt({icons:a},x.icon,18,x.color);if(!r)return c`<span class="qm-dot ro" style=${`left:${u}px;top:${y}px;--c:${x.color}`} title=${`${ee}, ${v}`}>${te}</span>`;let k=d!==void 0&&w(d.id,m),ne=k?{x:d.x,y:d.y}:{x:u,y};return c`<button type="button" class="qm-dot ${W?"on":""} ${k?"held":""} ${g.isVisible===!1?"off":""}"
            style=${`left:${ne.x}px;top:${ne.y}px;--c:${x.color}`}
            title=${`${ee}, ${v}. Drag to move it.`} aria-label=${`${ee}, ${v}. The arrow keys move it.`} aria-pressed=${W?"true":"false"}
            @pointerdown=${G=>this.onDotDown(G,m)} @pointermove=${G=>this.onDotMove(G)}
            @pointerup=${G=>this.onDotUp(G,n)} @pointercancel=${()=>this.onDotCancel()}
            @keydown=${G=>this.onDotKey(G,n,g)}
            @click=${()=>{if(this.dragged){this.dragged=!1;return}this.pick(n,r,f,g)}}>${te}</button>`})}
    </div>`}renderList(n,i,o,r){let a=It().flatMap(s=>{let d=o.find(l=>l.position===s);return d===void 0?[]:[{position:s,slot:d}]});return c`<ul class="qm-list">
      ${a.map(({position:s,slot:d})=>{let l=Fe(s),p=l.charAt(0)+l.slice(1).toLowerCase(),f=Be(d),g=r&&w(j(d),this.selected),u=c`<i class="qm-c" style=${`--c:${f.color}`}></i><b>${this.slotName(i,d)}</b><small>${p}${d.isVisible===!1?", hidden":""}</small>`;return c`<li>${r?c`<button type="button" class="qm-row ${g?"on":""} ${d.isVisible===!1?"off":""}" aria-pressed=${g?"true":"false"} @click=${()=>this.pick(n,r,s,d)}>${u}</button>`:c`<div class="qm-row ro">${u}</div>`}</li>`})}
      ${a.length===0?c`<li class="qm-line">${r?"No slots yet. Click a + on the ring to add one.":"This menu is empty."}</li>`:h}
    </ul>`}renderSlotCard(n,i,o,r){let a=j(r),s=Be(r),d=ao(r),l=vi(r),p=r.isVisible!==!1,f=typeof r.position=="string"?Fe(r.position):"",g=lo(n,o,r),u=w(this.actionsOpen,a)||!g.known,y=this.icons===void 0?h:Mt({icons:this.icons},s.icon,16,s.color),v=so(n,o,r),x=v.flatMap(m=>m.tiles).find(m=>m.raw===l)?.label??wi(l);return c`<div class="qs" aria-label=${`Slot: ${Ye(n,r)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${s.color}`}>${y}</span>
        <span class="qs-title"><b>${Ye(n,r)}</b><small>${f.charAt(0)+f.slice(1).toLowerCase()}${p?"":", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${p?"":"off"}" aria-pressed=${p?"false":"true"}
          title=${p?"Shown on the watch. Click to hide it.":"Hidden on the watch. Click to show it."}
          aria-label=${p?"Hide on the watch":"Show on the watch"}
          @click=${()=>this.edit(i,m=>$i(m,o,a,!p))}>${b(p?"show":"hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${()=>{this.edit(i,m=>xi(m,o,a)),this.selected=void 0}}>${b("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${u?c`${g.known?h:c`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${oo(n.icons,l,v,m=>{this.edit(i,W=>Li(W,o,a,m,n.targets)),this.actionsOpen=void 0})}
            <button type="button" class="qs-change" @click=${()=>{this.actionsOpen=void 0}}>Done</button>`:c`<button type="button" class="qs-action" aria-expanded="false" @click=${()=>{this.actionsOpen=a}}>
              <span class="qs-glyph sm" style=${`--c:${s.color}`}>${y}</span><b>${x}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${g.fields}</div>
      </div>
      ${g.voice===void 0?h:c`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${g.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${qi({icons:n.icons,symbols:n.symbols},typeof r.icon=="string"?r.icon:"",m=>this.edit(i,W=>Si(W,o,a,m)),`qm:icon:${a}`,{tint:typeof r.color=="string"?r.color:d?.color})}</div>
          <div class="ts-no-alpha ts-stack">${_i("Color",typeof r.color=="string"?r.color:void 0,m=>{m!==void 0&&this.edit(i,W=>Ti(W,o,a,m))},!1,d?.color)}</div>
        </div>
      </div>
    </div>`}static{this.styles=[si,ai,co,ro,T`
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
  `]}};O([M({attribute:!1})],S.prototype,"hass",2),O([M({attribute:!1})],S.prototype,"icons",2),O([M({attribute:!1})],S.prototype,"entityId",2),O([M({attribute:!1})],S.prototype,"library",2),O([M({attribute:!1})],S.prototype,"store",2),O([M({attribute:!1})],S.prototype,"owners",2),O([M({attribute:!1})],S.prototype,"devices",2),O([M({attribute:!1})],S.prototype,"device",2),O([M({attribute:!1})],S.prototype,"targets",2),O([M({attribute:!1})],S.prototype,"catalogKnown",2),O([M({attribute:!1})],S.prototype,"statusPagesKnown",2),O([M({attribute:!1})],S.prototype,"httpLibrary",2),O([se()],S.prototype,"note",2),O([se()],S.prototype,"selected",2),O([se()],S.prototype,"actionsOpen",2),O([se()],S.prototype,"drag",2);customElements.get("wa-tile-quick-menu")||customElements.define("wa-tile-quick-menu",S);var dr=[2e3,5e3,1e4,2e4,3e4],Oa={set:(e,t)=>setTimeout(e,t),clear:e=>clearTimeout(e)},ke=class{constructor(t,n=Oa){this.target=t;this.clock=n;this.at="saved";this.misses=0}get state(){return this.at}get onItsWay(){return this.at==="soon"||this.at==="editing"||this.at==="saving"}changed(){if(this.running===void 0){if(!this.target.dirty()){this.stop(),this.misses=0,this.go("saved");return}this.at!=="offline"&&this.go("soon"),this.later(1e3)}}wake(){this.running!==void 0||this.at!=="offline"&&this.at!=="trouble"||(this.misses=0,this.later(0))}async now(){for(let t=0;t<3;t++)if(this.running!==void 0)await this.running;else if(this.target.dirty()){if(await this.send()!=="saved")return!1}else return this.changed(),!0;return!this.target.dirty()}stop(){this.timer!==void 0&&this.clock.clear(this.timer),this.timer=void 0}later(t){this.stop(),this.timer=this.clock.set(()=>{this.timer=void 0,this.due()},t)}due(){if(this.running===void 0){if(!this.target.dirty()){this.changed();return}if(this.hold?.()===!0){this.go("editing"),this.later(400);return}if(this.ask?.()===!0){this.go("asking");return}this.send()}}send(){this.stop();let t,n=new Promise(i=>{t=i});return this.running=n,this.go("saving"),this.target.send().catch(()=>"trouble").then(i=>{this.running=void 0,this.ended(i),t(i)}),n}ended(t){if(t==="saved"){this.misses=0,this.at="saved",this.target.dirty()?this.changed():this.onState?.();return}if(!this.target.dirty()){this.changed();return}t!=="refused"&&(this.later(dr[Math.min(this.misses,dr.length-1)]),this.misses++),this.go(t)}go(t){t!==this.at&&(this.at=t,this.onState?.())}};var Ia=5e3,Ca=new Set(["unavailable","conflict","timeout","unknown_command","unknown_error","home_assistant_error","busy","unknown"]);function pr(e){return e.ok?"saved":e.code==="offline"?"offline":Ca.has(e.code??"unknown")?"trouble":"refused"}function Pe(e){return e.connection.connected===!1}var Da="No connection to Home Assistant.",sn=class{constructor(t,n,i){this.key=t;this.draft=n;this.env=i;this.auto=new ke({dirty:()=>re(this.key)===this.draft&&this.draft.dirty,send:()=>this.send()}),n.listen(()=>this.auto.changed()),n.dirty&&this.auto.changed()}flush(){if(this.draft.saving)return this.auto.now();if(!(!this.draft.dirty||this.auto.state==="refused"||Pe(this.env.hass)))return this.auto.now()}async send(){let{hass:t,store:n,item:i,kind:o}=this.env,r;if(Pe(t))r={ok:!1,revision:this.draft.revision,merged:!1,code:"offline",message:Da};else{let a=mo(t,n,i);r=await ho(this.draft,{prepare:Xi(()=>this.draft.base,()=>this.env.hass.states),...a,fetch:async()=>{let s=await a.fetch(),d=An(s.document);return d===void 0?s:{...s,document:De(d,o)}}})}return this.last=r,this.onEnd?.(r),pr(r)}},rt=new WeakMap,U,at,N=new ke({dirty:()=>P.dirty,send:async()=>U===void 0?"trouble":Pe(U.hass)?"offline":(at=await P.save(U.hass,U.store),at===void 0?"saved":Pe(U.hass)?"offline":"trouble")}),lr=new Set;var xe;function ac(){for(let[,e]of Nt())if(e.dirty&&!e.saving&&rt.get(e)?.auto.onItsWay!==!0)return!0;return P.dirty&&!P.saving&&!N.onItsWay}function $e(){xe?.writeTyped();let e=[];for(let[,t]of Nt()){let n=rt.get(t),i=n===void 0?t.saveDone:n.flush();i!==void 0&&e.push(i)}return P.dirty&&(U===void 0||!Pe(U.hass))&&e.push(N.now()),e.length===0?void 0:Ra(Promise.allSettled(e))}function Ra(e){return Promise.race([e,new Promise(t=>{setTimeout(t,Ia)})])}typeof window<"u"&&(window.document?.addEventListener?.("visibilitychange",()=>{window.document.visibilityState==="hidden"&&$e()}),window.addEventListener("beforeunload",e=>{xe?.writeTyped(),!(!go()&&!P.dirty)&&($e(),e.preventDefault(),e.returnValue="")}));var Ea=new Set(["text","search","url","email","password","number","tel",""]);function Wa(e){let t=e?.activeElement??null;for(;t?.shadowRoot?.activeElement;)t=t.shadowRoot.activeElement;if(t==null)return!1;let n=t.tagName.toUpperCase();return n==="TEXTAREA"||n==="INPUT"&&Ea.has(t.type)||t.isContentEditable}var Ma=["refused","asking","offline","trouble","saving","editing","soon","saved"],cr=class{constructor(t){this.host=t;this.said=new Set}follow(){let{draft:t,hass:n,item:i,recordKey:o}=this.host;if(this.stopMenus===void 0&&this.host.isConnected&&(xe=this,this.stopMenus=P.listen(()=>N.changed()),P.onStep=s=>this.host.draft?.aside(s),N.hold=()=>this.holding(),N.onState=()=>this.menusMoved()),n!==void 0&&this.host.lib.store!==void 0&&(U={hass:n,store:this.host.lib.store}),t===void 0||n===void 0||i===void 0||o===void 0){this.leavePage();return}let r={hass:n,store:this.host.lib.store,item:i,kind:this.host.previewKind};t.device=r.kind;let a=rt.get(t);a===void 0&&(a=new sn(o,t,r),rt.set(t,a)),a.env=r,a!==this.page&&(this.leavePage(),this.said.clear(),this.page=a,a.auto.hold=()=>this.holding(),a.auto.ask=()=>this.mustAsk()&&this.ask(),a.auto.onState=()=>{a.auto.state==="saved"&&this.unsay(),this.host.requestUpdate()},a.onEnd=s=>this.ended(s))}detach(){this.writeTyped(),xe===this&&(xe=void 0),this.leavePage(),this.after=void 0,this.stopMenus?.(),this.stopMenus!==void 0&&(P.onStep=void 0),this.stopMenus=void 0,N.hold=void 0,N.onState=void 0}writeTyped(){this.host.writeTypedName()}leavePage(){let t=this.page;this.page=void 0,t!==void 0&&(t.auto.hold=void 0,t.auto.ask=void 0,t.auto.onState=void 0,t.onEnd=void 0,t.auto.state==="asking"&&t.auto.changed())}holding(){let{draft:t,gesture:n,scrub:i,selectedTileId:o}=this.host;return n!==void 0||i.active||t?.inRun===!0&&Wa(this.host.renderRoot)?!0:o!==void 0&&this.speakerWarning()?.tiles.some(r=>Y(r.tile.id,o))===!0}get state(){let t=this.page?.auto.state??"saved",n=this.host.nameTyped?"editing":"saved";return Ma.find(i=>i===t||i===N.state||i===n)??"saved"}get words(){let t=this.page?.last,n=this.state==="refused"&&t!==void 0?bt(t,this.host.previewKind)?.text:void 0;return ti(this.state,n)}speakerWarning(){let{draft:t,recordKey:n}=this.host;if(!(t?.dirty!==!0||n===void 0||lr.has(n)))return Qi(t.document,this.host.context.voiceDefaults,t.base)}mustAsk(){return this.speakerWarning()!==void 0}ask(){return this.host.saveAsk=!0,this.host.requestUpdate(),!0}answered(t){let n=this.host.recordKey;n!==void 0&&lr.add(n),this.host.saveAsk=!1;let i=this.after;this.after=void 0,t&&(i===void 0?this.now(!0):this.go(i))}async now(t=!1){if(this.follow(),this.host.writeTypedName(),this.host.gesture!==void 0)return;if(!t&&this.mustAsk()){this.ask();return}this.said.clear();let n=this.page,i=n!==void 0&&(this.host.draft?.dirty===!0||this.host.draft?.saving===!0);return n!==void 0&&i&&await n.auto.now(),P.dirty&&await N.now(),i?n.last:void 0}go(t){if(this.follow(),this.host.writeTypedName(),this.mustAsk()){this.after=t,this.ask();return}let n=$e();n===void 0?t():n.then(t,t)}wake(){this.page?.auto.wake(),N.wake()}menusMoved(){this.host.requestUpdate(),N.state==="trouble"&&at!==void 0?this.say({kind:"warn",text:at}):N.state==="saved"&&!P.dirty&&this.host.note===void 0&&this.say({kind:"ok",text:"The quick menu is saved. It reaches its devices the next time they check."})}ended(t){let n=this.host.draft;t.ok&&this.unsay(),this.host.pageSaved(t);let i=this.news(),o=Na(t)?void 0:bt(t,this.host.previewKind);o!==void 0&&t.code==="unauthorized"&&(o={...o,action:this.copyAction}),i!==void 0&&this.say(i),o!==void 0&&!(i!==void 0&&o.kind==="ok")&&this.say(i===void 0?o:{...i,kind:o.kind,text:`${i.text} ${o.text}`}),n!==void 0&&this.host.requestUpdate()}unsay(){this.mine!==void 0&&this.host.note===this.mine&&this.mine.kind==="err"&&(this.host.note=void 0)}get copyAction(){return{label:"Make a copy",run:()=>{this.host.note=void 0,this.host.openCopy()}}}notYours(){let t=ei(this.host.previewKind);this.said.has(t)||this.host.note!==void 0||this.say({kind:"warn",text:t,action:this.copyAction})}say(t){t.action===void 0&&this.said.has(t.text)||(this.said.add(t.text),this.mine=t,this.host.note=t)}cameIn(t){let n=this.news();n!==void 0?this.say(n):t&&this.say({kind:"ok",text:"Changes made somewhere else came in. Yours are kept."})}news(){let t=this.host.draft;if(t===void 0)return;let n=t.takeMergeNews(),i=ni(n,o=>this.nameOf(o));if(i!==void 0)return n.clashes.length===0?{kind:"warn",text:i}:{kind:"warn",text:i,action:{label:"Use theirs",run:()=>this.useTheirs(n.clashes)}}}nameOf(t){let n=de(this.host.draft?.document??{schemaVersion:1,pages:[]}),i=n.flatMap(r=>D(r)).find(r=>C(r)&&r.id===t),o=i===void 0?"":Ie(i,this.host.hass?.states,n);return o===""?"A tile":o}useTheirs(t){let n=this.host.draft;if(n===void 0)return;n.endCoalesce();let i=uo(n.document,Zn(n.document,t),n.device);this.host.note=this.host.edit(i)?this.undoable("Theirs is used now."):{kind:"ok",text:"That was changed again meanwhile."}}putBack(){this.host.across("putBack",()=>{this.host.draft?.putBack()===!0&&(this.host.note=this.undoable("Back to how it was when you opened it."),this.host.requestUpdate())})}undoable(t){return{kind:"ok",text:t,action:{label:"Undo",run:()=>{this.host.note=void 0,this.host.undo()}}}}};function Na(e){return e.ok?e.alreadySaved===!0:pr(e)!=="refused"}var _={title:"Earlier versions",hint:"How this page was before each time it was changed",none:"No earlier versions yet. They appear here after you change the page.",use:"Use this version",back:"The page is back to how it was.",unsaved:"Your last change is not saved yet. Try again when it is.",gone:"This version is not kept any more."};function ur(e,t=Date.now(),n){let i=new Date(e*1e3),o=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),r=Math.round((o(new Date(t))-o(i))/864e5),a=i.getFullYear()===new Date(t).getFullYear();return`Before ${r===0?"today":r===1?"yesterday":i.toLocaleDateString(n,{month:"short",day:"numeric",...a?{}:{year:"numeric"}})}, ${i.toLocaleTimeString(n,{hour:"numeric",minute:"2-digit"}).replace(/\s/g,"\xA0")}`}function hr(e){return e===null||e===""?"Changed in Home Assistant":`Changed on ${e}`}var _a="dialog.lib-versions",yr={watch:[112,136],iphone:[84,176]},Ka={watch:[220,268],iphone:[188,380]},Fa=3,fr=class{constructor(t,n){this.host=t;this.input=n;t.addController(this)}hostUpdated(){if(this.at===void 0)return;let n=this.host.renderRoot?.querySelector?.(_a);n&&!n.open&&typeof n.showModal=="function"&&n.showModal(),this.focusNext!==void 0&&(n?.querySelector(this.focusNext)?.focus(),this.focusNext=void 0)}hostDisconnected(){this.at=void 0}get open(){return this.at!==void 0}async openPage(t){let n={page:t,pages:new Map,busy:!1};if(this.set(n),!await mr(t.id))return this.fail(n,_.unsaved);let{hass:i}=this.input();if(i!==void 0)try{let{versions:o}=await ii(i,t.id);if(this.at?.page!==t)return;this.set({...this.at,versions:o}),await Promise.all(o.map(r=>this.read(i,t,r.id)))}catch(o){this.fail(n,q(o))}}async read(t,n,i){let o=null;try{let r=await oi(t,n.id,i);o=gr(r.page,n.kind).pages[0]??null}catch{}this.at?.page===n&&this.set({...this.at,pages:new Map(this.at.pages).set(i,o)})}fail(t,n){this.at?.page===t.page&&this.set({...this.at,busy:!1,problem:n})}close(){this.at===void 0||this.at.busy||(this.at=void 0,this.host.requestUpdate())}show(t){let n=this.at;if(n===void 0||n.busy)return;this.focusNext=t!==void 0?".pv-use":n.large===void 0?void 0:`[data-version="${n.large}"]`;let{large:i,problem:o,...r}=n;this.set(t===void 0?r:{...r,large:t})}async use(){let t=this.at,{store:n}=this.input();if(t===void 0||t.busy||t.large===void 0||n===void 0)return;let{problem:i,...o}=t;this.set({...o,busy:!0});let{page:r,large:a}=t,s=await this.goBack(n,r,a);if(typeof s=="string")return this.fail(t,s);this.at=void 0,this.host.requestUpdate();let{undo:d}=s;if(d===null)return Ci(_.back);Ii({text:_.back,undo:async()=>{if(!await mr(r.id))return Dt(_.unsaved);let l=await this.goBack(n,r,d);return typeof l=="string"?Dt(l):void 0}})}async goBack(t,n,i){let o=_t({kind:"pages",id:n.id}),r=re(o)?.base,a=await t.restorePage(n.id,i);if(!a.ok)return a.code==="not_found"?_.gone:a.text;let s=gr(a.reply.page,n.kind),d=fo(o,s,a.reply.revision,r);return this.input().wentBack?.(n.id,s,a.reply.revision),d!==void 0&&re(o)?.apply(d),this.host.requestUpdate(),a.reply}render(){let t=this.at;if(t===void 0)return h;let{title:n}=_,i=t.versions?.find(o=>o.id===t.large);return c`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${n} of ${t.page.name}`} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),i===void 0?this.close():this.show(void 0)}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${n}</h2><span class="pv-name">${t.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>this.close()}>${b("close")}</button></div>
        ${i===void 0?this.renderList(t):this.renderLarge(t,i)}
      </div>
    </dialog>`}renderList(t){let{versions:n}=t,i=Ha(t.page.kind);return t.problem!==void 0&&n===void 0?c`<div class="new-body pv-body pv-empty"><p role="alert">${t.problem}</p></div>`:n?.length===0?c`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${b("undo")}</span><p>${_.none}</p></div>`:c`<div class="new-body pv-body" aria-busy=${n===void 0?"true":"false"}>
      <p class="pv-hint">${_.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${i}>${n===void 0?Array.from({length:Fa},()=>c`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`):qe(n,o=>o.id,o=>{let r=t.pages.get(o.id);return c`<button type="button" class="pv-card" data-version=${o.id} ?disabled=${r===null} title=${r===null?_.gone:h} @click=${()=>this.show(o.id)}>
            <span class="pv-pic ${r===void 0?"waiting":""}" aria-hidden="true">${r===void 0?h:r===null?b("close"):this.picture(t,r,yr)}</span>
            <span class="pv-when">${ur(o.until)}</span><span class="pv-by">${hr(o.by)}</span>
          </button>`})}</div>
    </div>`}renderLarge(t,n){let i=t.pages.get(n.id);return c`<div class="new-body pv-body pv-one">
        <span class="pv-large">${i==null?h:this.picture(t,i,Ka)}</span>
        <div class="pv-words">
          <h3>${ur(n.until)}</h3>
          <p>${hr(n.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${t.problem===void 0?h:c`<p class="lt-line err" role="alert">${t.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${t.busy} @click=${()=>this.show(void 0)}>${b("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${t.busy||!i} @click=${()=>{this.use()}}>${t.busy?"Putting it back\u2026":_.use}</button>
      </div>`}picture(t,n,i){let{kind:o}=t.page,r=this.input().picture(n,o,...i[o]);return c`<span class="pv-screen ${o}">${r}</span>`}set(t){this.at=t,this.host.requestUpdate()}shut(){this.at!==void 0&&(this.at=void 0,this.host.requestUpdate())}};function Ha(e){return`--pv-h:${yr[e][1]}px`}function gr(e,t){return De({schemaVersion:1,pages:[e]},t)}async function mr(e){let t=()=>re(_t({kind:"pages",id:e}))?.dirty===!0;return t()&&await $e(),!t()}var vc=T`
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
`;var dn="houselitPage",vr=1,qa=2*1024*1024,pn=/^[a-z0-9_]+\.[a-z0-9_]+$/,br=new Set(["id"]);function kr(e,t){let n=e[t];if(!C(n))return"";let i=n.attributes;return C(i)&&typeof i.friendly_name=="string"?i.friendly_name:""}function ln(e,t,n,i=0){if(!(i>64)){if(typeof e=="string"){t(e,n);return}if(Array.isArray(e)){for(let o of e)ln(o,t,n,i+1);return}if(C(e))for(let[o,r]of Object.entries(e))ln(r,t,o,i+1)}}function cn(e,t,n,i=0){if(i>64)return e;if(typeof e=="string")return n!==void 0&&br.has(n)?e:t(e);if(Array.isArray(e))return e.map(o=>cn(o,t,n,i+1));if(C(e)){let o={};for(let[r,a]of Object.entries(e))o[r]=cn(a,t,r,i+1);return o}return e}function xr(e,t){let n=new Set,i=[],o=r=>{n.has(r)||!t(r)||(n.add(r),i.push(r))};return ln(e,(r,a)=>{if(!(a!==void 0&&br.has(a)))if(pn.test(r))o(r);else for(let s of xn(r))o(s)}),i}function ja(e){return Array.isArray(e.items)?{...e,items:e.items.map(t=>C(t)?Xn(t):t)}:e}function Oc(e,t,n){let i=ja(Bi(e)),o={};for(let r of xr(i,a=>Object.hasOwn(t,a)))o[r]=kr(t,r);return Ei({[dn]:vr,name:Ae(i),...n===void 0?{}:{device_kind:n},page:i,entities:o})}function Ic(e){let t=Ae(e).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);return`houselit-page-${t===""?"page":t}.json`}var wr="This is not a shared page. In Pages, open a page's \xB7\xB7\xB7 and pick Share page, then copy all of the text.";function st(e){if(C(e)&&!(!Array.isArray(e.items)&&!C(e.dynamicConfig)))return e}function V(e){let t=e.trim();if(t==="")return{ok:!1,error:"Paste the text of a shared page."};if(new TextEncoder().encode(t).length>qa)return{ok:!1,error:"This text is too big for one page."};let n;try{n=JSON.parse(t)}catch{return{ok:!1,error:"This text is cut short or changed. Copy all of it again."}}if(!C(n))return{ok:!1,error:wr};let i,o={},r;if(dn in n){let a=n[dn];if(typeof a!="number"||a>vr)return{ok:!1,error:"This page was shared from a newer version. Update the integration, then paste it again."};if(i=st(n.page),(n.device_kind==="watch"||n.device_kind==="iphone")&&(r=n.device_kind),C(n.entities))for(let[s,d]of Object.entries(n.entities))pn.test(s)&&(o[s]=typeof d=="string"?d:"")}else if(Array.isArray(n.pages)){let a=n.pages.filter(s=>st(s)!==void 0);if(a.length>1)return{ok:!1,error:"This text has more than one page. Share one page at a time."};i=st(a[0])}else i=st(n);if(i===void 0)return{ok:!1,error:wr};if(Wi(i))return{ok:!1,error:"This page has a color in it that is not a color, so it was not read."};if(Object.keys(o).length===0)for(let a of xr(i,s=>Dn(s)==="entity"))o[a]="";return{ok:!0,share:{page:i,entities:o,...r===void 0?{}:{deviceKind:r}}}}function un(e,t){let n=new Map;for(let i of Object.keys(t)){let o=i.split(".")[0]??"",r=n.get(o)??[];r.push({entityId:i,name:kr(t,i)||i}),n.set(o,r)}for(let i of n.values())i.sort((o,r)=>o.name.localeCompare(r.name));return Object.entries(e.entities).filter(([i])=>!Object.hasOwn(t,i)).map(([i,o])=>{let r=i.split(".")[0]??"";return{entityId:i,domain:r,name:o,choices:n.get(r)??[]}})}function Cc(e){let t={};for(let n of e){if(n.name==="")continue;let i=n.choices.filter(o=>o.name.toLowerCase()===n.name.toLowerCase());i.length===1&&(t[n.entityId]=i[0].entityId)}return t}function za(e){let t=0,n=e.backgroundImageId;typeof n=="string"&&n.trim()!==""&&!Rt(n)&&(t+=1);for(let i of D(e))typeof i.iconPhotoId=="string"&&i.iconPhotoId.trim()!==""&&(t+=1);return t}function hn(e,t){return{name:Ae(e.page),tiles:D(e.page).length,entities:Object.keys(e.entities).length,missing:un(e,t).length,photos:za(e.page)}}function Pr(e){let t=(i,o,r=`${o}s`)=>`${i} ${i===1?o:r}`,n=`${e.name}: ${t(e.tiles,"tile")}, ${t(e.entities,"entity","entities")}.`;return e.missing>0&&(n+=` ${e.missing} ${e.missing===1?"is":"are"} not in this home. Pick yours below, or leave ${e.missing===1?"it":"them"}.`),e.photos>0&&(n+=` ${t(e.photos,"photo")} stay${e.photos===1?"s":""} behind.`),n}function fn(e,t){if(e.deviceKind===t)return{page:le(e.page,t),leftOut:[]};let n=ye(e.page,t);return e.deviceKind===void 0?{page:le(e.page,t),leftOut:n.leftOut}:n}function $r(e,t,n){let i=new Map;for(let[s,d]of Object.entries(t))d!==""&&d!==s&&pn.test(d)&&i.set(s,d);let o=fn(e,n).page,r=i.size===0?structuredClone(o):cn(o,s=>i.get(s)??Pn(s,i)),a=r.backgroundImageId;if(typeof a=="string"&&a.trim()!==""&&!Rt(a)&&delete r.backgroundImageId,Array.isArray(r.items))for(let s of r.items)C(s)&&(delete s.iconPhotoId,delete s.iconPhotoLook);return r}var Ua="dialog.lib-share-page";function Va(e,t){try{let n=URL.createObjectURL(new Blob([e],{type:"application/json"})),i=document.createElement("a");return i.href=n,i.download=t,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e4),!0}catch{return!1}}function Nc(e,t){let n=async r=>{let a=r.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),s=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(e.text),s=!0}catch{}if(!s&&a){a.focus(),a.select(),a.setSelectionRange(0,a.value.length);try{s=document.execCommand("copy")}catch{s=!1}}s||(s=await vo(e.text)),t.onSaid(s?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},i=()=>{let r=Va(e.text,e.fileName);t.onSaid(r?{kind:"ok",text:`Saved as ${e.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},o=e.entities===1?"1 entity":`${e.entities} entities`;return c`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>t.onClose()}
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
  </dialog>`}function _c(e){let t=e?.querySelector?.(Ua);t&&!t.open&&typeof t.showModal=="function"&&t.showModal()}var Kc=T`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var Ga="These become two pages. A change to one never reaches the other.",Bc="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",Ba="dialog.lib-copy";function Yc(e,t){let n=t.filter(i=>e.some(o=>w(o,i.ownerId)));return[...n.filter(i=>i.kind==="watch"),...n.filter(i=>i.kind==="iphone")]}function Ya(e){return`${e} (copy)`}function Qc(e,t,n,i=[],o=!1){let r=n.filter(a=>i.some(s=>w(s,a.ownerId))).map(a=>a.ownerId);return{itemId:e,name:t,owners:r,busy:!1,copyName:Ya(t),...o?{others:o}:{}}}function Jc(e,t,n,i){let o=i?t.filter(s=>w(s.ownerId,n)||e.owners.some(d=>w(d,s.ownerId))).map(s=>s.ownerId):e.owners.filter(s=>!w(s,n)),{note:r,...a}=e;return{...a,owners:o}}function Tr(e,t){if(e.owners.length===0)return"Tick the devices that get the copy.";if(e.others!==!0&&t.length>0&&t.every(n=>e.owners.some(i=>w(i,n.ownerId))))return`Leave ${e.name} on at least one device. To change it everywhere, just edit it.`;if(e.copyName.trim()==="")return"Give the copy a name."}function Sr(e,t){return(e??[]).map(n=>{let i=t.find(o=>w(o.ownerId,n.owner_id))?.name;return i===void 0?n.what:`${i}: ${n.what}`})}function Qa(e,t){return`${e.name} is on ${K(e.devices)} now. ${t} stays on the other devices.`}async function Xc(e,t,n,i){let o=Tr(t,n);if(o!==void 0)return{...t,note:{kind:"warn",text:o}};let r=t.copyName.trim(),a=await e.forkPage(t.itemId,t.owners,r);if(!a.ok)return{...t,busy:!1,note:{kind:"err",text:`Not copied. ${a.text}`}};let s=a.reply,{note:d,...l}=t;return{...l,busy:!1,done:{itemId:s.item_id,name:r,devices:n.filter(p=>t.owners.some(f=>w(f,p.ownerId))).map(p=>p.name),rewritten:Sr(s.rewritten,i),kept:Sr(s.kept,i)}}}function Ja(e,t,n){let i=(o,r)=>{let a=t.filter(s=>s.kind===o);return a.length===0?h:c`<div class="lib-copy-group" role="group" aria-label=${r}>
      <span class="lib-copy-kind">${b(o==="iphone"?"phone":"watch")}<span>${r}</span></span>
      ${a.map(s=>{let d=e.owners.some(l=>w(l,s.ownerId));return c`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${J(d)} ?disabled=${e.busy}
            @change=${l=>n.onTick(s.ownerId,l.target.checked)} />
          <span>${s.name}</span>
        </label>`})}
    </div>`};return c`${i("watch","Watches")}${i("iphone",B("iPhones","Phones"))}`}function Zc(e,t,n){let i=e.done,o=Tr(e,t);return c`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>n.onClose()}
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
          ${Ja(e,t,n)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${J(e.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${e.busy} @input=${r=>n.onName(r.target.value)} />
        </section>
        <p class="lib-copy-warn">${Ga} Anything on those devices that opened ${e.name} (menu slots, complications, page links) opens the copy.</p>
        ${e.note===void 0?h:c`<p class="lt-line ${e.note.kind}" role="status">${e.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${o??`${e.copyName.trim()}, for ${e.owners.length===1?"1 device":`${e.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${o!==void 0||e.busy}
          title=${o??"Make the copy"}>${e.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:c`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${Qa(i,e.name)}</p>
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
  </dialog>`}var ep=T`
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
`;function tp(e){let t=e?.querySelector?.(Ba);t&&!t.open&&typeof t.showModal=="function"&&t.showModal()}var Lr="wrist_assistant/ready_page";async function sp(e){return e.connection.sendMessagePromise({type:`${Lr}/choices`})}async function dp(e,t){return(await e.connection.sendMessagePromise({type:`${Lr}/build`,...t})).page}var Xa=["id","gridCol","gridRow","colSpan","rowSpan","customLabel","icon","tileControl","live","dress","showWhen","showWhenTemplate"];function Ar(e,t){let n=(Array.isArray(e.items)?e.items:[]).map(i=>{let o=I(i);if(!Object.hasOwn(t.states,o)||Ne(o)===void 0)return i;let r={...ci(_e(t,o),e)};for(let a of Xa)Object.hasOwn(i,a)&&(r[a]=i[a]);return Un(i)&&!Object.hasOwn(i,"customLabel")&&delete r.customLabel,Object.fromEntries(Object.entries(r).sort(([a],[s])=>a<s?-1:a>s?1:0))});return{...e,items:n}}var mn=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function lt(e,t){let n=e?.entities?.[t];return n?.hidden!==!0&&(n?.entity_category??null)===null}function hp(e,t,n){return e.rows.filter(i=>mn.has(i.entityId.slice(0,i.entityId.indexOf(".")))&&lt(t,i.entityId)&&!n.has(i.entityId))}var Za="In no room",es="On no floor",Or=["light","climate","water_heater","humidifier","cover","valve","media_player","fan","switch","input_boolean","lock","alarm_control_panel","vacuum","lawn_mower","camera","scene","script","button","input_button","remote","siren","person","weather","calendar","todo","input_select","input_number","timer","automation","binary_sensor","sensor"],ts=new Map(Or.map((e,t)=>[e,t]));function ns(e,t){let n=ts.get(L(e))??Or.length;return(t.entities?.[e]?.entity_category??null)===null?n:n+1e3}var gn=(e,t)=>typeof e=="string"&&e.trim()!==""?e.trim():t;function fp(e,t,n){let i=t.areas??{},o=new Map;for(let u of e){if(t.entities?.[u.entityId]?.hidden===!0)continue;let y=oe(t,u.entityId),v=y!==void 0&&Object.hasOwn(i,y)?y:"",x=o.get(v);x===void 0?o.set(v,[u]):x.push(u)}let r=(u,y)=>{let v=o.get(u);if(v===void 0)return;let x=v.map(m=>({c:m,at:ns(m.entityId,t)})).sort((m,W)=>m.at-W.at);return{id:u,name:y,rows:x.map(m=>m.c)}},a=Object.entries(i).flatMap(([u,y])=>{let v=r(u,gn(y?.name,u));return v===void 0?[]:[{room:v,floor:y?.floor_id??""}]}),s=n===void 0?void 0:a.find(u=>u.room.id===n)?.room,d=a.filter(u=>u.room!==s),l=Object.entries(t.floors??{}).map(([u,y])=>({id:u,name:gn(y?.name,u)})),p=new Set(l.map(u=>u.id)),f=l.flatMap(u=>{let y=d.filter(v=>v.floor===u.id).map(v=>v.room);return y.length===0?[]:[{...u,rooms:y}]}),g=d.filter(u=>!p.has(u.floor)).map(u=>u.room);return g.length>0&&f.push({id:"",name:f.length===0?void 0:es,rooms:g}),{page:s,floors:f,none:r("",Za)}}var is=8,gp=24;function mp(e,t=is){return e-t<=1?e:t}function yp(e){return[...e.page===void 0?[]:[e.page],...e.floors.flatMap(t=>t.rooms),...e.none===void 0?[]:[e.none]]}var dt=e=>` ${e.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()} `;function wp(e,t){let n=Object.entries(t.areas??{}).map(([d,l])=>({id:d,said:dt(gn(l?.name,d))})).filter(d=>d.said.trim()!==""),i=dt(typeof e.name=="string"?e.name:""),o=n.find(d=>d.said===i)??n.filter(d=>i.includes(d.said)).sort((d,l)=>l.said.length-d.said.length)[0];if(o!==void 0)return o.id;let r=new Map,a=0;for(let d of D(e)){let l=oe(t,I(d));l===void 0||!Object.hasOwn(t.areas??{},l)||(a+=1,r.set(l,(r.get(l)??0)+1))}let s=[...r].sort((d,l)=>l[1]-d[1])[0];return s!==void 0&&s[1]>=2&&s[1]*2>a?s[0]:void 0}function vp(e){return e?.state==="unavailable"?"Unavailable":void 0}function bp(e,t,n){let i=(o,r)=>o.trim().toLowerCase()===r.trim().toLowerCase();return n===void 0||!t.some(o=>i(o,e))||dt(e).includes(dt(n))?e:`${n} ${e}`}function Hp(e,t){if(t===e.start)return e;let{ticksBeforePaste:n,ticksHint:i,...o}=e,r=t==="map"&&o.forKind!==void 0?{...o,forKind:"iphone"}:o;return t==="shared"?{...r,start:t,owners:[],ticksBeforePaste:{owners:e.owners,...i===void 0?{}:{hint:i}}}:e.start==="shared"&&n!==void 0&&e.owners.length===0?{...r,start:t,owners:n.owners,...n.hint===void 0?{}:{ticksHint:n.hint}}:{...r,start:t,...i===void 0?{}:{ticksHint:i}}}function qp(e,t){let{note:n,...i}=e;return{...i,forKind:t,...e.start==="map"&&t!=="iphone"?{start:"empty"}:{}}}var os="dialog.lib-new-page";function rs(e){let t=new Set;for(let n of Object.keys(e?.states??{})){if(!lt(e,n))continue;let i=oe(e,n);i!==void 0&&t.add(i)}return Object.entries(e?.areas??{}).filter(([n])=>t.has(n)).map(([n,i])=>({id:n,name:typeof i?.name=="string"&&i.name.trim()!==""?i.name.trim():n})).sort((n,i)=>n.name.localeCompare(i.name))}function ct(e,t){let n={controls:[],more:[]};if(t===void 0)return n;for(let[o,r]of Object.entries(e?.states??{})){if(!lt(e,o)||oe(e,o)!==t)continue;let a=r?.attributes?.friendly_name,s=typeof a=="string"&&a.trim()!==""?a.trim():o,d=o.slice(0,o.indexOf("."));(mn.has(d)?n.controls:n.more).push({entityId:o,name:s})}let i=(o,r)=>o.name.localeCompare(r.name)||o.entityId.localeCompare(r.entityId);return n.controls.sort(i),n.more.sort(i),n}function Se(e,t){let n=[...t.controls,...t.more].map(i=>i.entityId);return e.picked===void 0?t.controls.map(i=>i.entityId):n.filter(i=>e.picked.includes(i))}function jp(e,t,n,i){let o=Se(e,t),r=i?[...o.filter(d=>d!==n),n]:o.filter(d=>d!==n),{note:a,...s}=e;return{...s,picked:r}}var Cr=12;function Te(e){let t=e.speakers??[],n=t.map(r=>r.entity_id),i=t.filter(r=>r.on===!0).map(r=>r.entity_id),o=i.length===0?n:i;return(e.pickedSpeakers===void 0?o:n.filter(r=>e.pickedSpeakers.includes(r))).slice(0,Cr)}function zp(e,t,n){let i=Te(e),{note:o,...r}=e;return{...r,pickedSpeakers:n?[...i.filter(a=>a!==t),t]:i.filter(a=>a!==t)}}var Dr="wa-new-page-devices",wn;function Up(e){try{let t=(e??globalThis.localStorage)?.getItem(Dr),n=t?JSON.parse(t):void 0;if(Array.isArray(n))return n.filter(i=>typeof i=="string")}catch{}return wn===void 0?void 0:[...wn]}function Vp(e,t){wn=[...e];try{(t??globalThis.localStorage)?.setItem(Dr,JSON.stringify(e))}catch{}}function as(e,t,n){let i=e.filter(o=>n?.(o.ownerId)!==!0);return t===void 0?i.map(o=>o.ownerId):i.filter(o=>t.some(r=>w(r,o.ownerId))).map(o=>o.ownerId)}var Gp="Ticked like your last new page.",Bp="Ticked for the watch you just paired.";function Yp(e,t,n){return["watch","iphone"].flatMap(i=>{let o=e.filter(r=>r.kind===i);return as(o,t?.some(r=>o.some(a=>w(r,a.ownerId)))===!0?t:void 0,n)})}function Qp(e,t,n,i){return{name:e,busy:!1,owners:t,start:"empty",...n===void 0?{}:{ticksHint:n},...i===void 0?{}:{forKind:i}}}function Jp(e,t,n,i){let o=i?t.filter(r=>w(r.ownerId,n)||e.owners.some(a=>w(a,r.ownerId))).map(r=>r.ownerId):e.owners.filter(r=>!w(r,n));return{...e,owners:o}}function Rr(e,t){return e.start==="ready"?t.ready?.find(n=>n.kind===e.ready):void 0}function pt(e,t,n){let i=ae(e,t,n);return n.filter(o=>i.includes(o.kind)&&e.owners.some(r=>w(r,o.ownerId)))}function Le(e,t){return e.fromPage===void 0?void 0:t.pages.find(n=>w(n.id,e.fromPage))}function ae(e,t,n){if(e.start==="map")return["iphone"];if(e.forKind!==void 0)return e.forKind==="both"?["iphone","watch"]:[e.forKind];let i=r=>["watch","iphone"].filter(a=>r.some(s=>s.kind===a)),o=i(n.filter(r=>e.owners.some(a=>w(a,r.ownerId))));if(o.length>0)return o;if(e.start==="page"){let r=Le(e,t)?.deviceKind;if(r!==void 0)return[r]}if(e.start==="shared"){let r=V(e.shared??"");if(r.ok&&r.share.deviceKind!==void 0)return[r.share.deviceKind]}return[i(n)[0]??"watch"]}function Xp(e,t,n){if(e.start!=="page")return!1;let i=Le(e,t)?.deviceKind;return i!==void 0&&i!==n}function ut(e,t){if(e.name.trim()==="")return"Type a name to start.";if(e.start==="ready"){let n=Rr(e,t);if(n===void 0)return"Pick a ready-made page.";if(!n.ready)return n.why??"Your home has nothing for this page yet.";let i=Wo(pt(e,t,t.devices??[]),n.kind);if(i!==void 0)return i}if(e.start==="room"){if(e.areaId===void 0)return"Pick a room.";if(Se(e,ct(t.hass,e.areaId)).length===0)return"Tick something in the room."}if(e.start==="music"){if(e.speakers===void 0)return Wr(e);if(e.speakers.length===0)return"Home Assistant has no speaker yet.";if(Te(e).length===0)return"Tick at least one speaker."}if(e.start==="page"&&(e.fromPage===void 0||Le(e,t)===void 0))return"Pick a page to start from.";if(e.start==="map"&&t.mapFloorId===void 0)return t.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(e.start==="shared"){let n=V(e.shared??"");if(!n.ok)return n.error}}function ss(e,t){let n=e.start==="shared"?V(e.shared??""):void 0,i=e.start==="page"?Le(e,t)?.item:n?.ok===!0?n.share.page:void 0;return i===void 0?[]:me(i,pt(e,t,t.devices??[]))}function Zp(e,t,n,i){if(ut(e,t)!==void 0)return;let o={page_id:n.toUpperCase(),name:e.name.trim(),device_kind:i},r=Rr(e,t);if(r!==void 0)return{...o,...No(r,e.readyPicks)};if(e.start==="room"){let a=pt(e,t,t.devices??[]).filter(s=>s.kind===i).every(ge);return{...o,kind:"room",area_id:e.areaId,entity_ids:Se(e,ct(t.hass,e.areaId)),live:a}}if(e.start==="music")return{...o,kind:"music",entity_ids:Te(e)}}function eu(e,t,n,i,o){if(ut(e,t)!==void 0)return;let r=e.name.trim(),a=n.toUpperCase();if(e.start==="map")return{schemaVersion:1,pages:[Di(a,r,t.mapFloorId)]};if(e.start==="shared"){let d=V(e.shared??"");return d.ok?{schemaVersion:1,pages:[yt($r(d.share,e.sharedPicks??{},i),a,r)]}:void 0}if(e.start==="page"){let d=Le(e,t);return{schemaVersion:1,pages:[yt(le(d.item,i),a,r)]}}if(e.start==="room"||e.start==="music"||e.start==="ready"){if(o===void 0)return;let d={states:t.hass?.states??{},...t.hass?.entities===void 0?{}:{entities:t.hass.entities}};return{schemaVersion:1,pages:[Ar(o,d)]}}let s={schemaVersion:1,pages:[Wn(a,r)]};return e.start==="auto"?Ji(s,a):s}function ds(e,t,n){let i=ut(e,t);if(i!==void 0)return i;let o=e.name.trim(),r=ae(e,t,n),a=pt(e,t,n),s=a.length===0?"on no device yet. Tick a device any time.":a.length===1?`on ${a[0].name}.`:`on ${a.length} devices.`;if(e.start==="room"){let d=Se(e,ct(t.hass,e.areaId)).length;return`${o}, ${d} ${d===1?"thing":"things"}, ${s}`}if(e.start==="music"){let d=Te(e).length;return`${o}, ${d} ${d===1?"speaker":"speakers"}, ${s}`}if(e.start==="shared"){let d=V(e.shared??""),l=d.ok?hn(d.share,t.hass?.states??{}).tiles:0;return`${o}, ${l} ${l===1?"tile":"tiles"}, ${s}`}return e.start==="ready"?`${o}, ${r.length>1?"a page for each, ":""}filled from your home, ${s}`:e.start==="map"?`${o}, a map page ${s}`:r.length>1?`${o}, a page for the watch and one for the ${E("iphone",n)}, ${s}`:`${o}, ${e.start==="auto"?"an auto page":"a page"} ${s}`}var ls={empty:"Empty",room:"Room",music:"Music",page:"From a page",auto:Et.kind,map:"Home map",shared:"Paste a page",ready:"Ready-made"};function Ir(e,t){switch(e){case"empty":return"Add tiles yourself.";case"room":return"Everything in one room, already in place.";case"music":return"What plays, your speakers and search.";case"page":return"A copy of a page's tiles, to change on its own.";case"auto":return Et.note;case"map":return t??"On the iPhone the whole page is your home's live map. The watch shows it as one tile.";case"shared":return"A page someone shared with you.";case"ready":return"Filled with your own devices."}}function cs(e){return e==="room"?"home":e==="music"?"music":e==="page"?"duplicate":e==="auto"?"states":e==="map"?"place":e==="shared"?"paste":"grid"}function Er(e,t,n,i,o,r){return c`<label class="np-check" title=${n}>
    ${bo(e.icons,e.hass?.states??{},n)}
    <span class="np-check-t"><span class="np-check-n">${i}</span><span class="np-check-k">${Oe(L(n))}</span></span>
    <input type="checkbox" .checked=${J(t)} ?disabled=${o} @change=${a=>r(a.target.checked)} />
    <span class="np-check-m" aria-hidden="true">${b("check")}</span>
  </label>`}function yn(e,t,n){return c`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${e}</span>
    <span class="new-step-title">${t}</span>
    <span class="new-step-hint">${n}</span>
  </div>`}function ps(e){return e?c`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:c`<span class="pick-tick off" aria-hidden="true"></span>`}function us(e,t,n){let i=E("iphone",t.devices),o=[["iphone",i.startsWith("i")?i:"Phone"],["watch","Watch"],["both","Both"]];return c`<div class="np-for">
      <div class="np-seg" role="radiogroup" aria-label="What the page is for">${o.map(([r,a])=>c`<button type="button" role="radio"
        class=${e.forKind===r?"on":""} aria-checked=${e.forKind===r?"true":"false"} data-for=${r} ?disabled=${e.busy}
        @click=${()=>n.onFor(r)}>${a}</button>`)}</div>
      ${e.forKind==="both"?c`<p class="np-none">Both makes two pages, one for each. You can change them apart.</p>`:h}
    </div>`}function hs(e,t,n,i,o,r){return c`<button type="button" class="np-chip ${e?"on":""}" aria-pressed=${e?"true":"false"} data-owner=${t.ownerId}
    title=${r??h} style=${n===void 0?h:`--c:${n}`} ?disabled=${i} @click=${()=>o(!e)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${t.name}</span>
  </button>`}function fs(e,t,n){let i=e.forKind===void 0?void 0:ae(e,t,t.devices),o=(r,a)=>{let s=i?.includes(r)===!1?[]:t.devices.filter(d=>d.kind===r);return s.length===0?h:c`<div class="np-group" role="group" aria-label=${a}>
      <span class="np-kind">${b(r==="iphone"?"phone":"watch")}<span>${a}</span></span>
      <div class="np-chips">${s.map(d=>{let l=t.locked?.(d.ownerId);return hs(e.owners.some(p=>w(p,d.ownerId)),d,t.colorOf?.(d.ownerId),e.busy||l!==void 0,p=>n.onDevice(d.ownerId,p),l)})}</div>
    </div>`};return c`<div class="np-devices">${o("watch","Watches")}${o("iphone",B("iPhones","Phones"))}</div>`}function gs(e,t,n){let i=rs(t.hass);if(i.length===0)return c`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let o=ct(t.hass,e.areaId),r=new Set(Se(e,o)),a=s=>s.map(d=>Er(t,r.has(d.entityId),d.entityId,d.name,e.busy,l=>n.onEntity(d.entityId,l)));return c`<label class="np-area"><span>Room</span>
      <select ?disabled=${e.busy} @change=${s=>n.onArea(s.target.value)}>
        <option value="" ?selected=${e.areaId===void 0} disabled>Pick a room</option>
        ${i.map(s=>c`<option value=${s.id} ?selected=${s.id===e.areaId}>${s.name}</option>`)}
      </select></label>
    ${e.areaId===void 0?h:c`<div class="np-room">
      ${o.controls.length===0?c`<p class="np-none">Nothing to tap in this room.</p>`:a(o.controls)}
      ${o.more.length===0?h:c`<p class="np-more">More in this room</p>${a(o.more)}`}
    </div>`}`}function Wr(e){return e.note?.kind==="err"?"Home Assistant did not say which speakers it has. Press Music to ask again.":"Looking for your speakers\u2026"}function ms(e,t,n){if(e.speakers===void 0)return c`<p class="np-none" role="status">${Wr(e)}</p>`;if(e.speakers.length===0)return c`<p class="np-none">Home Assistant has no speaker yet. Add one there first.</p>`;let i=new Set(Te(e)),o=i.size>=Cr;return c`<div class="np-room">
    ${e.speakers.map(r=>Er(t,i.has(r.entity_id),r.entity_id,r.name,e.busy||o&&!i.has(r.entity_id),a=>n.onSpeaker(r.entity_id,a)))}
  </div>`}function ys(e,t){return e.deviceKind===void 0||!hi(t)?e.name:`${e.name} (${E(e.deviceKind,t)})`}function ws(e,t,n){return t.pages.length===0?c`<p class="np-none">Your home has no page to start from yet.</p>`:c`<label class="np-area"><span>Page</span>
    <select ?disabled=${e.busy} @change=${i=>n.onFromPage(i.target.value)}>
      <option value="" ?selected=${e.fromPage===void 0} disabled>Pick a page</option>
      ${t.pages.map(i=>c`<option value=${i.id} ?selected=${e.fromPage!==void 0&&w(e.fromPage,i.id)}>${ys(i,t.devices)}</option>`)}
    </select></label>`}function vs(e,t,n,i){let o=e.name===""?e.entityId:`${e.name} (${e.entityId})`;return c`<label class="np-miss" title=${e.entityId}>
    <span class="np-miss-n">${o}</span>
    <select ?disabled=${n.busy} aria-label=${`Use for ${o}`} @change=${r=>i.onSharedPick(e.entityId,r.target.value)}>
      <option value="" ?selected=${t===""}>Leave it (shows as missing)</option>
      ${e.choices.map(r=>c`<option value=${r.entityId} ?selected=${r.entityId===t}>${r.name}</option>`)}
    </select>
  </label>`}function bs(e,t){let n=V(e.shared??"");return n.ok?ae(e,t,t.devices).flatMap(i=>Z(fn(n.share,i).leftOut,i,t.devices)):[]}function ks(e,t,n){let i=e.shared??"",o=i.trim()===""?void 0:V(i),r=t.hass?.states??{},a=o?.ok===!0?un(o.share,r):[],s=d=>{let l=d.target,p=l.files?.[0];l.value="",p!==void 0&&p.text().then(f=>n.onShared(f))};return c`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${J(i)} ?disabled=${e.busy} @input=${d=>n.onShared(d.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${e.busy} @change=${s} /></label>
      ${o===void 0?c`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:o.ok?c`<span class="np-none">${[Pr(hn(o.share,r)),...bs(e,t)].join(" ")}</span>`:c`<span class="np-none np-bad">${o.error}</span>`}
    </div>
    ${a.length===0?h:c`<div class="np-room np-misses">
      ${a.map(d=>vs(d,e.sharedPicks?.[d.entityId]??"",e,n))}
    </div>`}`}function tu(e,t,n){let i=ut(e,t),o=["empty","room","music","page","shared","auto","map"],r=t.devices.length>0,a=ae(e,t,t.devices).length>1?"Make both pages":"Make the page";return c`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>n.onClose()}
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
          ${yn(1,"Name it","The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${J(e.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${e.busy} @input=${s=>n.onName(s.target.value)} />
        </section>
        ${r?c`<section class="new-step np-step-devices">
          ${yn(2,e.forKind===void 0?"Which devices":"What it is for",e.ticksHint??"The devices that show it. Change it any time.")}
          ${e.forKind===void 0?h:us(e,t,n)}
          ${fs(e,t,n)}
          ${t.waitOuts??h}
        </section>`:h}
        <section class="new-step step-shapes">
          ${yn(r?3:2,"How it starts","Empty, from something you have, or a ready-made page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${o.map(s=>{let d=e.start===s,l=s==="map"&&t.mapFloorId===void 0;return c`<button type="button" class="shape-card np-start ${d?"on":""}" role="radio" aria-checked=${d?"true":"false"}
                data-start=${s} ?disabled=${e.busy||l} title=${Ir(s,t.mapRefusal)} @click=${()=>n.onStart(s)}>
                ${s==="map"?Mi("ALPHA"):h}
                <span class="shape-arts">${b(cs(s))}</span>
                <span class="shape-card-name">${ls[s]}</span>
                <span class="shape-card-note np-start-n">${Ir(s,s==="map"?t.mapRefusal:void 0)}</span>
                ${ps(d)}
              </button>`})}
          </div>
          ${e.start==="room"?gs(e,t,n):e.start==="music"?ms(e,t,n):e.start==="page"?ws(e,t,n):e.start==="shared"?ks(e,t,n):h}
          ${Ho({pages:t.ready,on:e.start==="ready"?e.ready:void 0,picks:e.readyPicks,kinds:ae(e,t,t.devices),busy:e.busy,icons:t.icons,onPage:n.onReady,onPick:n.onReadyPick,...t.readyPicture===void 0?{}:{picture:t.readyPicture},...t.readyPictureKey===void 0?{}:{pictureKey:t.readyPictureKey}})}
        </section>
        ${ss(e,t).map(s=>c`<p class="lt-line warn" role="status">${s}</p>`)}
        ${e.note===void 0?h:c`<p class="lt-line ${e.note.kind}" role="status">${e.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${ds(e,t,t.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${i!==void 0||e.busy} title=${i??a}>${e.busy?"Making\u2026":a}</button>
      </div>
    </form>
  </dialog>`}function nu(e){let t=e?.querySelector?.(os);t&&(!t.open&&typeof t.showModal=="function"&&t.showModal(),t.querySelector("input.new-name")?.select())}var iu=T`
  ${ko}
  ${qo}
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
`;export{bo as a,ko as b,Es as c,xo as d,Je as e,Ws as f,So as g,Ms as h,Ns as i,_s as j,Ks as k,Fs as l,Hs as m,qs as n,js as o,zs as p,Us as q,Vs as r,Gs as s,Bs as t,Ys as u,Qs as v,Js as w,Xs as x,Zs as y,ed as z,td as A,nd as B,id as C,od as D,rd as E,ad as F,sd as G,dd as H,ld as I,cd as J,pd as K,ud as L,hd as M,fd as N,jr as O,$d as P,Lo as Q,Oo as R,Sd as S,Vr as T,Td as U,et as V,Ld as W,tt as X,Xr as Y,Zr as Z,na as _,Qt as $,jd as aa,zd as ba,oa as ca,Do as da,Mo as ea,No as fa,sa as ga,Zt as ha,gl as ia,we as ja,ba as ka,Jo as la,Zo as ma,nr as na,$a as oa,ir as pa,Sl as qa,Aa as ra,P as sa,ac as ta,$e as ua,cr as va,_ as wa,fr as xa,vc as ya,xr as za,Oc as Aa,Ic as Ba,V as Ca,un as Da,Cc as Ea,Nc as Fa,_c as Ga,Kc as Ha,Bc as Ia,Yc as Ja,Qc as Ka,Jc as La,Xc as Ma,Zc as Na,ep as Oa,tp as Pa,hp as Qa,fp as Ra,is as Sa,gp as Ta,mp as Ua,yp as Va,wp as Wa,vp as Xa,bp as Ya,sp as Za,dp as _a,Ar as $a,Hp as ab,qp as bb,rs as cb,ct as db,jp as eb,zp as fb,Up as gb,Vp as hb,as as ib,Gp as jb,Bp as kb,Yp as lb,Qp as mb,Jp as nb,ae as ob,Xp as pb,ut as qb,Zp as rb,eu as sb,tu as tb,nu as ub,iu as vb};
