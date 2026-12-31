import{v as dr}from"./stacks-chunk-GV6M4V2N.js";import{a as lr,c as cr,d as Oe,h as pr,j as ur,k as $n}from"./stacks-chunk-MMQH6WFD.js";import{Aa as ir,Ha as Pn,Ia as Ot,Ja as or,La as At,bb as rr,cb as sr,db as ar,w as tr,za as nr}from"./stacks-chunk-7ZSQ4VBT.js";import{a as qo,b as St,n as Lt,o as qe,q as Uo}from"./stacks-chunk-ODXI5KXM.js";import{D as mr}from"./stacks-chunk-D4B5VOL2.js";import{r as Sn,u as hr}from"./stacks-chunk-CBTXY7FS.js";import{e as bn,g as vn}from"./stacks-chunk-NDNP6HX4.js";import{Ia as Eo,Ja as Mo,Na as No,Qa as _o,Ra as Ko,Sa as Fo,T as Co,Wa as Ho,X as Ro,a as Pt,i as Wo}from"./stacks-chunk-DEB3IZ4T.js";import{B as Le,Be as Vo,Cj as re,E as $t,Fi as Jo,Fj as Qo,Hj as Q,Ij as Xo,Jj as Zo,T as Tt,U as jo,X as zo,gi as Bo,pk as er,qe as kn,vi as xn,wi as Yo,ye as Go,z as oe}from"./stacks-chunk-5XIMHG6N.js";import{Ia as fr,_a as gr}from"./stacks-chunk-XGUYPY6K.js";import{d as Do}from"./stacks-chunk-HN64H33G.js";import{a as Ao,b as Io}from"./stacks-chunk-UKA7LSDW.js";import{a as no}from"./stacks-chunk-H5FS5NGW.js";import{d as Lo,e as Oo,q as wn}from"./stacks-chunk-6UVFJVA2.js";import{$ as we,A as gn,C as mn,D as kt,K as wo,L as bo,M as vo,N as ko,R as xo,S as Po,T as $o,aa as yn,b as hn,ba as So,ca as xt,h as go,ia as To,j as mo,l as yo,n as Fe,t as fn,y as He,z as ie}from"./stacks-chunk-AJC2GDCN.js";import{k as eo}from"./stacks-chunk-VGOGCFTO.js";import{Bb as bt,Cb as ln,Db as cn,Eb as io,Fb as oo,Gb as ro,Ib as pn,Jb as so,Kb as ao,Ob as _e,d as Se,lb as dn,mb as D,yb as yt,zb as wt}from"./stacks-chunk-TFUQJSHM.js";import{a as J,j as to}from"./stacks-chunk-NRNTLCOA.js";import{b as H,c as We}from"./stacks-chunk-VXSFNIAQ.js";import{Nh as P,hg as gt,mg as Ji,ng as Qi,pf as ci,qf as pi,wg as ne,xg as mt,zg as Xi}from"./stacks-chunk-W5UQ4YCS.js";import{$ as Ke,X as w,aa as po,ca as uo,da as ho,fa as Te,ha as un,ma as fo,wa as vt}from"./stacks-chunk-SIH6OU3H.js";import{d as q,e as lo,f as co,g as K}from"./stacks-chunk-QF2YGZDN.js";import{$c as an,D as ui,I as Yt,J as hi,K as fi,L as gi,La as Qt,M as Jt,N as mi,Qc as Gi,_c as Vi,ad as Bi,bd as Yi,c as Bt,ha as yi,m as pe}from"./stacks-chunk-MITQADUL.js";import{b as Zi}from"./stacks-chunk-NGV2FYV3.js";import{b as E,f as p,g as B,h as di,i as g,l as li}from"./stacks-chunk-HLU4S7DW.js";import{Ad as me,Cd as ye,Dd as qi,Pd as ji,Qd as zi,Sd as ft,Td as Ui,c as Ai,cd as Wi,d as fe,dd as z,ed as ge,h as Ii,hd as Ci,jd as Ri,kd as ht,ld as Ei,nd as Mi,od as Ni,pd as _i,rd as Ki,td as rn,ud as Fi,v as Di,vd as sn,wd as Ne,x as ut,xd as Hi,y as on,yd as Pe,zd as $e}from"./stacks-chunk-TY7FJ2WV.js";import{G as L,H as Pi,I as Re,J as T,K as Ee,L as at,S as $,T as x,U as dt,V as nn,Y as $i,a as Xt,b as ue,d as wi,da as lt,e as bi,ea as Si,g as Ce,ga as Ti,h as G,i as Zt,j as en,ja as ct,k as Y,l as vi,m as tn,ma as Li,n as ki,na as Oi,oa as te,p as he,q as st,r as xe,sa as Me,t as xi,ta as pt}from"./stacks-chunk-VI4UG2RK.js";import{a as M}from"./stacks-chunk-U7P7X4RS.js";var yr={36:[[12,24],[18],[12],[24]],24:[[12]]},Bs={24:2/3,36:1/2},Ys=4,ze=t=>t.row+t.rowSpan;function Js(t,e,n){return new Set((yr[n-e]??[]).flat().filter(i=>t.every(o=>o.col>=e+i||o.col+o.colSpan<=e+i)))}function Qs(t,e,n){let i=yr[n-e]??[],o=[],r=0;for(let a of[...t].sort((d,l)=>d.row-l.row||d.col-l.col))o.length>0&&a.row<r?o.at(-1).push(a):o.push([a]),r=Math.max(r,ze(a));let s=[];for(let a of o){let d=Js(a,e,n),l=s.at(-1),c=new Set([...l?.cuts??[]].filter(u=>d.has(u)));l!==void 0&&i.some(u=>u.every(h=>c.has(h)))?(l.cuts=c,l.tiles.push(...a)):s.push({cuts:d,tiles:[...a]})}return s.map(a=>({way:i.find(d=>d.every(l=>a.cuts.has(l)))??[],tiles:a.tiles}))}function Xs(t,e,n){let i=new Map,o=0;for(let r of[...new Set(t.flatMap(s=>[s.row,ze(s)]))].sort((s,a)=>s-a)){let s=t.filter(a=>ze(a)===r).map(a=>i.get(a.row)+1);o=Math.max(Math.round((r-e)*n),o,...s),i.set(r,o)}return i}function wr(t){let e=new Array(t.length),n=(o,r,s,a)=>{let d=Math.min(...o.map(f=>f.row)),l=Math.max(...o.map(ze))-d,c=12/(s-r),u=l<=Ys?1:Bs[s-r]??1,h=Xs(o,d,u);for(let f of o){let y=Math.min(Math.round((f.col-r)*c),11),b=Math.round((f.col-r+f.colSpan)*c),k=h.get(f.row),m=h.get(ze(f));e[f.at]={col:y,row:a+k,colSpan:Math.min(Math.max(b-y,1),12-y),rowSpan:m-k}}return a+h.get(d+l)},i=(o,r,s,a)=>{let d=a;for(let{way:l,tiles:c}of Qs(o,r,s)){if(l.length===0){d=n(c,r,s,d);continue}let u=[r,...l.map(h=>r+h),s];for(let h=1;h<u.length;h++){let f=u[h-1],y=u[h],b=c.filter(k=>f<=k.col&&k.col<y);b.length>0&&(d=y-f>18?i(b,f,y,d):n(b,f,y,d))}}return d};return i(t.map((o,r)=>({...o,at:r})),0,36,0),e}var br=5;function Zs(t){let{homeMapLive:e,...n}=t;if(!L(n.live)||n.live.face!=="roompane")return n;let i=L(n.live.set)?n.live.set.area:void 0;return{...n,live:{face:"room",...i?{set:{area:i}}:{}},rowSpan:Math.min(typeof n.rowSpan=="number"?n.rowSpan:br,br)}}function vr(t){let e=T(t).map(Zs),n=wr(e.map(te)),i=e.map((d,l)=>{let{col:c,row:u,colSpan:h,rowSpan:f}=n[l];return{...d,gridCol:c,gridRow:u,colSpan:h,rowSpan:f}}),{fitToScreen:o,tileGap:r,...s}=he(t,"iphone"),a=r===void 0||r===ue.tileGap?{}:{tileGap:r};return{...s,...a,items:i}}function kr(t){let e=T(t),n=t.mapPage===!0?e.map((i,o)=>o===0?{...i,gridCol:0,gridRow:0,colSpan:36,rowSpan:Ao}:i):Io(e);return he({...t,...ue,items:n},"ipad")}var X=12;function Ln(t,e){return e.some(n=>Ce(n,t))?Xt.filter(n=>n!==t&&e.some(i=>G(i)===n)):[]}function Dl(t,e){return Xt.filter(n=>n!==e&&t.pages.some(i=>uo(i,n)))}function Wl(t,e){return`Copy to my ${q(t,e)}`}function ea(t){let e=n=>/ on this one$/.test(n)?"joined":/ on this page already$/.test(n)?"twice":/\bpage\b/.test(n)?"page":"tile";return t.map(({name:n,reason:i})=>({name:n,why:e(i)}))}function be(t,e,n){let i=q(e,n),o=(r,s,a)=>{let d=t.filter(l=>l.why===r).map(l=>l.name);return d.length===0?[]:[`Left out: ${K(d)}. ${d.length===1?s:a}`]};return[...o("tile",`The ${i} cannot show it.`,`The ${i} cannot show them.`),...o("page",`The ${i} does not have the page it opens.`,`The ${i} does not have the pages they open.`),...o("joined","The page it opens is on the new one.","The pages they open are on the new one."),...o("twice","The new page has it once.","The new page has them once.")]}var On=new Set(["divider","spacer","designer"]),$r=new Set(["divider","designer"]);function Tn(t,e,n,i){if(On.has(x($(t))))return!0;let o=typeof t.tileControl=="string"?t.tileControl:void 0,r=ye(t),s=a=>qo({...o===void 0?{}:{control:o},...a===void 0?{}:{live:a}},Y(e),n,i);return r.length===0?s():r.every(a=>s(a.id))}function ta(t,e,n,i){if(On.has(x($(t))))return{colSpan:e,rowSpan:n};let o=Math.max(e,2),r=Math.max(n,2),s=ye(t);if(Tn(t,i,o,r))return{colSpan:o,rowSpan:r};let a=s.length===0?5:Math.max(...s.flatMap(l=>l.size[Y(i)].least.map(([,c])=>c))),d;for(let l=o;l<=X;l++)for(let c=r;c<=Math.max(r,a);c++)Tn(t,i,l,c)&&(d===void 0||l*c<d.colSpan*d.rowSpan)&&(d={colSpan:l,rowSpan:c});return d??{colSpan:o,rowSpan:r}}function xr(t,e){return t.row<e.row+e.rowSpan&&e.row<t.row+t.rowSpan&&t.col<e.col+e.colSpan&&e.col<t.col+t.colSpan}function na(t,e,n){let i={...te(t)},o=Lt(t,e),r=ta(o,i.colSpan,i.rowSpan,n),s={...i,...r,col:Math.max(0,Math.min(i.col,X-r.colSpan))};return{tile:t,is:x($(t)),was:i,size:r,place:s,works:()=>Tn(o,n,s.colSpan,s.rowSpan)}}var Z=t=>t.row+t.rowSpan;function It(t,e,n){let i=t.map(a=>na(a,e,n)).sort((a,d)=>a.was.row-d.was.row||a.was.col-d.was.col),o=T(e).map(a=>({...te(a)})),r=t.some(a=>ye(Lt(a,e)).length>0),s=0;for(let[a,d]of r?ia(o):[[0,1/0]]){let l=u=>u.row>=a&&u.row<d,c=i.filter(u=>l(u.was));if(c.length!==0){oa(c,o.filter(l),r);for(let u of c)u.place.row+=s;s=Math.max(...c.map(u=>Z(u.place)))}}return i.sort((a,d)=>a.place.row-d.place.row||a.place.col-d.place.col).map(({place:a,tile:d})=>({...d,gridCol:a.col,gridRow:a.row,colSpan:a.colSpan,rowSpan:a.rowSpan}))}function ia(t){let e=[];for(let n of[...t].sort((i,o)=>i.row-o.row)){let i=e.at(-1);i!==void 0&&n.row<i[1]?i[1]=Math.max(i[1],Z(n)):e.push([n.row,Z(n)])}return e}function oa(t,e,n){let i=[];for(let{place:d}of t){for(;;){let l=i.filter(c=>xr(c,d));if(l.length===0)break;d.row=Math.min(...l.map(Z))}i.push(d)}let o=t.every(d=>d.place.row===d.was.row);sa(i);let r=e.length>t.length,s=t.some(({was:d,size:l})=>d.colSpan!==l.colSpan||d.rowSpan!==l.rowSpan);if(!n||!(r||s)||o&&!r&&!Pr(e))return;let a=Math.max(...i.map(Z));for(let{place:d,is:l}of t)if(!$r.has(l))for(;Z(d)<a&&!i.some(c=>c!==d&&xr(c,{...d,rowSpan:d.rowSpan+1}));)d.rowSpan++;(!Pr(i)||!t.every(d=>d.works()))&&ra(t)}function ra(t){let e=o=>o.reduce((r,s)=>r+s.place.colSpan,0),n=[];for(let o of t){Object.assign(o.place,o.size,o.is==="divider"?{colSpan:X}:{});let r=n.at(-1);r!==void 0&&e(r)+o.place.colSpan<=X?r.push(o):n.push([o])}let i=0;for(let o of n){let r=o.filter(d=>!$r.has(d.is));for(let d=r.length===0?0:X-e(o);d>0;d--)r.reduce((l,c)=>c.place.colSpan<l.place.colSpan?c:l).place.colSpan++;let s=Math.max(...o.map(d=>d.place.rowSpan));for(let d=0;d<X;d++){for(let l of r)l.place.rowSpan=s+d;if(r.every(l=>l.works()))break}let a=0;for(let{place:d}of o)d.row=i,d.col=a,a+=d.colSpan;i=Math.max(...o.map(d=>Z(d.place)))}}function sa(t){let e=new Set(t.flatMap(i=>Array.from({length:i.rowSpan},(o,r)=>i.row+r))),n=new Map([...e].sort((i,o)=>i-o).map((i,o)=>[i,o]));for(let i of t)i.row=n.get(i.row)}function Pr(t){if(t.length===0)return!1;let e=new Set;for(let n of t)for(let i=n.row;i<Z(n);i++)for(let o=n.col;o<Math.min(n.col+n.colSpan,X);o++)e.add(i*X+o);return e.size===X*(Math.max(...t.map(Z))-Math.min(...t.map(n=>n.row)))}function Sr(t,e,n,i){if(!$i(t,Y(e)))return"tile";let o=$(t),r=x(o)==="page"||x(o)==="show_page"?dt(o):void 0;if(!(r===void 0||i!==void 0&&w(r,i)))return n.hasPage?.(r)===!1?"page":void 0}function Tr(t,e,n){return ft(t,i=>e.hasPage?.(i)===!1&&!(n!==void 0&&w(i,n)))}function Ue(t,e){let n=(e.nameOf??(i=>ct(i)))(t).trim();return n===""?lt(x($(t))):n}function An(t,e,n={}){let i=[],o=[];for(let r of T(t)){let s=Sr(r,e,n,Ee(t));s===void 0?o.push(Tr(r,n,Ee(t))):i.push({name:Ue(r,n),why:s})}return{tiles:o,leftOut:i}}function Ge(t,e,n={}){if(!Array.isArray(t.items))return{page:he(t,e),leftOut:[]};let i=ki(t)?vr(t):void 0,o=i===void 0?t:{...i,items:It(T(i),i,"iphone")},{tiles:r,leftOut:s}=An(o,e,n),a={...o,items:It(r,o,e)};return{page:e==="ipad"?kr(a):a,leftOut:s}}function Dt(t,e,n){return e.filter(i=>Ce(i,t)&&n?.(i.ownerId)!==!0)}function Lr(t,e,n){return{what:"page",itemId:t.id,name:t.name,kind:e,owners:n.slice(0,1).map(i=>i.ownerId),busy:!1}}function Or(t,e,n,i){let{note:o,...r}=t;return{...r,owners:e.filter(s=>w(s.ownerId,n)?i:t.owners.some(a=>w(a,s.ownerId))).map(s=>s.ownerId)}}function Ar(t,e){let{note:n,beside:i,...o}=t;return{...o,...e===void 0?{}:{beside:e}}}function Ir(t){return K(t.map(e=>e.trim()).filter(e=>e!=="")).slice(0,80).trim()}function Dr(t,e){let{note:n,...i}=t;return{...i,joinName:e}}function In(t,e,n){if(t.beside?.length===0)return"Pick a page to put beside it.";if(t.beside!==void 0&&t.joinName?.trim()==="")return"Give the page a name.";if(!(t.owners.length>0||n))return e.length===0?"Only a Home Assistant administrator can make a page no device has.":"Tick a device for the copy."}async function Wr(t,e,n,i,o){let r=In(e,Dt(e.kind,n),i);if(r!==void 0)return{...e,busy:!1,note:{kind:"warn",text:r}};let s=e.beside===void 0?void 0:e.joinName?.trim()??o,a=await t.copyToKind(e.itemId,e.kind,{ownerIds:e.owners,...e.beside===void 0?{}:{withItemIds:e.beside},...s?{name:s}:{}});if(!a.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${a.text}`}};let{note:d,...l}=e,c=n.filter(f=>e.owners.some(y=>w(y,f.ownerId))).map(f=>f.name),u=q(e.kind,n),h=c.length===0?", on no device yet":`, on ${K(c)}`;return{...l,busy:!1,done:{itemId:a.reply.id,said:e.beside===void 0?`${e.name} is now ${st(u)} page too${h}.`:s?`${s} is a new ${u} page, with the ${e.beside.length===1?"two":"three"} pages side by side${h}.`:`${e.name} and ${e.beside.length===1?"the other page":"the two others"} are side by side on a new ${u} page${h}.`,leftOut:be(ea(a.reply.left_out??[]),e.kind,n)}}}function Ve(t,e){return T(t).filter(n=>e.some(i=>fe(i,n.id)))}function aa(t,e,n,i,o={}){let r={page:n,added:[],there:0,leftOut:[]};for(let s of Ve(t,e)){let a=Sr(s,i,o);if(a!==void 0){r.leftOut.push({name:Ue(s,o),why:a});continue}if(_e(r.page,$(s))!==void 0){r.there+=1;continue}let{groupId:d,...l}=Lt(s,t),c=ut({...Tr(l,o),...la(l,i)});r.page=Di(r.page,Uo(zo(c,t,r.page),r.page),!0),r.added.push(String(c.id))}return r}function da(t){let[e]=ye(t);return e===void 0?{}:{live:e.id}}function la(t,e){let n=te(t),i=x($(t));return On.has(i)?{colSpan:n.colSpan,rowSpan:n.rowSpan}:St({id:"",kind:i,control:Q(t),...da(t)},Y(e))}function ca(t,e){let n=e.filter(r=>t.some(s=>w(s,r.ownerId)));if(n.length===0)return"Not shown yet";if(n.length===1)return n[0].name;let i=G(n[0]),o=n.every(r=>G(r)===i)?lo(i,n):"devices";return`On ${n.length} ${o}`}function Cr(t,e,n,i){return ho(t,e).filter(o=>!L(o.item.dynamicConfig)&&o.item.mapPage!==!0).map(o=>{let r=n.length>0&&n.every(s=>_e(o.item,$(s))!==void 0);return{itemId:o.id,name:o.name,off:r,where:r?"Already there":ca(o.owners,i)}})}var pa=4;async function Rr(t,e,n,i,o,r={}){try{for(let s=pa;;s--){let a=await t.readItem("pages",i),d=Array.isArray(a.document.pages)?a.document.pages:[],l=d.find(L);if(l===void 0)return{ok:!1,text:"That page is gone."};let c=aa(e,n,l,o,r),u=a.name??(typeof l.name=="string"?l.name:"the page"),h={ok:!0,itemId:i,pageName:u,added:c.added,there:c.there,leftOut:c.leftOut};if(c.added.length===0)return h;try{return await t.saveItem("pages",i,a.revision,{...a.document,pages:d.map(f=>f===l?c.page:f)}),h}catch(f){if(mt(f)!=="conflict"||s<=1)throw f}}}catch(s){return{ok:!1,text:ne(s)}}}function Er(t,e={}){return t.length===1?Ue(t[0],e):`${t.length} tiles`}function Mr(t,e){let n=t.added.length;return n===0?t.there>0?`${t.pageName} has ${t.there===1?"it":"them"} already.`:`Nothing went to ${t.pageName}.`:t.there>0||t.leftOut.length>0?`${n} ${n===1?"tile is":"tiles are"} on ${t.pageName} too.`:`${e} ${n===1?"is":"are"} on ${t.pageName} too.`}function Nr(t,e){return n=>po(t,e,n)!==void 0}var _r="wrist_assistant/ready_page";async function Kl(t,e=!1){return t.connection.sendMessagePromise({type:`${_r}/choices`,...e?{device_kind:"ipad"}:{}})}async function Fl(t,e){return(await t.connection.sendMessagePromise({type:`${_r}/build`,...e})).page}var ua=["id","gridCol","gridRow","colSpan","rowSpan","customLabel","icon","tileControl","live","dress","cameraTileLive","cameraTileStream","showWhen","showWhenTemplate","requiresConfirmation"];function Kr(t,e){let n=(Array.isArray(t.items)?t.items:[]).map(i=>{let o=$(i);if(!Object.hasOwn(e.states,o)||wt(o)===void 0)return i;let r={...oo(bt(e,o),t)};!Ne(i)&&i.icon!==void 0&&i.icon!==r.icon&&i.color!==void 0&&(r.color=i.color);for(let s of ua)Object.hasOwn(i,s)&&(r[s]=i[s]);return Ne(i)&&!Object.hasOwn(i,"customLabel")&&delete r.customLabel,Object.fromEntries(Object.entries(r).sort(([s],[a])=>s<a?-1:s>a?1:0))});return{...t,items:n}}var ha=new Set(["divider","spacer","designer","page","show_page","status_page","point_control","assist","speak_message","http_action","macro","webhook_inbox","house","home_map","map","chart","template","text_field","web","multicam"]);function fa(t){let e=$(t);return e!==""&&(Ne(t)||!ha.has(x(e)))}var ga={light:"Turns it on or off.",switch:"Turns it on or off.",fan:"Turns it on or off.",input_boolean:"Turns it on or off."},ma=new Set(["light","switch","fan","input_boolean","automation","siren","humidifier"]);function Yl(t,e){if(!/^(Toggle|None)\b/.test(e))return e===""?void 0:e;let n=x(t);return e.startsWith("None")?n==="divider"?void 0:"Nothing":ma.has(n)?"Turns it on or off":n==="lock"?"Locks or unlocks it":void 0}var ae=t=>z.sets.filter(e=>e.domains.includes(x(t))),ya=(t,e)=>ae(t).find(n=>n.label===e||n.same?.includes(e)===!0);function Wt(t,e,n){let i=t.states[e];if(n.modes!==void 0||n.id==="brightness"){let r=i?.attributes?.supported_color_modes;return!Array.isArray(r)||r.length===0?!0:n.modes===void 0?r.some(s=>s!=="onoff"&&s!=="unknown"):r.some(s=>n.modes.includes(String(s)))}if(n.features===void 0||x(e)==="media_player"&&["off","standby","idle","unavailable","unknown"].includes(String(i?.state)))return!0;let o=i?.attributes?.supported_features;return typeof o=="number"?(o&n.features)!==0:ae(e)[0]===n}var Ae=(t,e)=>x(e)==="cover"&&["garage","gate","door"].includes(String(t.states[e]?.attributes?.device_class)),wa=(t,e)=>["lock","alarm_control_panel"].includes(x(e))||Ae(t,e),Wn=(t,e)=>ae(e).filter(n=>Wt(t,e,n)).map(({id:n,label:i})=>({id:n,label:i})),Jl=(t,e)=>Ae(t,e)?[]:ae(e).filter(n=>n.face!==void 0&&Wt(t,e,n)).map(({id:n,label:i})=>({id:n,label:i}));function Cn(t,e){let n=ae(e)[0];return n!==void 0&&x(e)!=="climate"&&Wt(t,e,n)}function ba(t,e,n){if(n.face===void 0){let l=n.control==="slider"||n.control==="speaker",c=l?Wn(t,e):[];return{...c[0]===void 0?{}:{up:c[0]},...c[1]===void 0||n.control!=="slider"?{}:{side:c[1]},tap:ga[x(e)]??"Its main action.",buttons:n.control!==re&&!l,guarded:!1}}let{y:i,x:o,tap:r}=n.face,s=(l,c)=>{if(l===void 0)return;let u=ya(e,l);return u!==void 0?Wt(t,e,u)?{id:u.id,label:u.label}:void 0:{id:c,label:/^Its own name/.test(l)?"Level":l}},a=s(i?.label,z.own.up),d=s(o?.label,z.own.side);return{...a===void 0?{}:{up:a},...d===void 0?{}:{side:d.id===a?.id?{...d,id:z.own.side}:d},tap:r??"",guarded:[i,o].some(l=>l!=null&&z.guards.includes(l.label)),buttons:/\b[Aa] tap on a |^Each key /.test(r??"")||/(^|[.;] )(?!On:|Off:|Open:|Closed:|Wide:|Low:|Else:|Elsewhere:|A sensor|The name:|A plant|For a)[^.:]{1,40}:/.test(r??"")}}var va=z.key,Ql=z.own,se={id:z.none,label:"Nothing"},ee="device",Fr=t=>t==="up"?"upOn":"sideOn";function Hr(t){if(typeof t!="object"||t===null)return;let{entityId:e,sets:n,name:i}=t;if(!(typeof e!="string"||!/^[a-z0-9_]+\.[a-z0-9_]+$/i.test(e)||typeof n!="string"||n===""))return{entityId:e,sets:n,...typeof i=="string"&&i!==""?{name:i}:{}}}function qr(t){let e=t[va];if(typeof e!="object"||e===null||typeof e.on!="boolean")return;let{on:n,up:i,side:o,upOn:r,sideOn:s}=e,a=i===ee?Hr(r):void 0,d=o===ee?Hr(s):void 0;return{on:n,...typeof i=="string"&&i!==""?{up:i}:{},...typeof o=="string"&&o!==""?{side:o}:{},...a===void 0?{}:{upOn:a},...d===void 0?{}:{sideOn:d}}}function ka(t,e,n){if(!fa(e))return;let i=$(e),o=ba(t,i,n),r=n.face!==void 0,s=r?ge:Q(e);if(!r&&s!=="slider"&&s!==re&&s!=="player")return;let a=Wn(t,i).filter(S=>!r||ae(i).find(N=>N.id===S.id).face!==void 0),d=r?[o.up,o.side].filter(S=>S!==void 0):[],l=[...a,...d.filter(S=>!a.some(N=>N.id===S.id))],c=se.id,u=s==="slider"&&Cn(t,i),h=d.length>0?{on:!0,up:o.up?.id??c,side:o.side?.id??c}:u?{on:!0,up:l[0].id,side:c}:{on:!1,up:l[0]?.id??c,side:l[1]?.id??c},f=h.on?{up:h.up,side:h.side}:{up:c,side:c},y=Ae(t,i),b=o.guarded||wa(t,i)&&!y,k=Sa(t,e),m=b?void 0:qr(e);if(m===void 0)return{...h,usual:f,options:l,fixed:b||y&&!h.on,start:k};let C=(S,N,ve)=>{if(S===void 0)return N;if(S===c)return S;if(S===ee)return ve!==void 0&&!Ae(t,ve.entityId)&&ae(ve.entityId).some(ke=>ke.id===ve.sets&&ke.face!==void 0)?S:c;let Vt=S===z.own.up?o.up?.id:S===z.own.side?r?o.side?.id:void 0:S;return Vt!==void 0&&l.some(ke=>ke.id===Vt)?Vt:ae(i).some(ke=>ke.id===S)?c:N},F=C(m.up,d.length>0||u?h.up:c,m.upOn),R=C(m.side,d.length>0?h.side:c,m.sideOn),v=m.on&&(F!==c||R!==c);return{on:v,up:F,side:R,usual:f,options:l,fixed:y&&!v,start:k,...F===ee?{upOn:m.upOn}:{},...R===ee?{sideOn:m.sideOn}:{}}}function xa(t,e){let n=Pe(e,oe(t,$(e)));return{control:Q(e),...n===void 0?{}:{face:n}}}var Xl=(t,e)=>ka(t,e,xa(t,e));function Zl(t,e,n,i){let o=e==="up"?"side":"up",r=se.id,s=t.on?t:{on:!1,up:r,side:r},a=n!==r&&n!==ee&&s[o]===n,d={[e]:[n,n===ee?i:void 0],[o]:a?[s[e],s[Fr(e)]]:[s[o],s[Fr(o)]]};return jr(d.up[0]!==r||d.side[0]!==r,d.up,d.side)}var jr=(t,[e,n],[i,o])=>({on:t,up:e,side:i,...e===ee&&n!==void 0?{upOn:n}:{},...i===ee&&o!==void 0?{sideOn:o}:{}}),Pa=(t,e=t.on)=>jr(e,[t.up,t.upOn],[t.side,t.sideOn]),ec=t=>t.options.length>0||t.up!==se.id||t.side!==se.id;function tc(t){return t.up!==se.id||t.side!==se.id?Pa(t,!t.on):{on:t.options.length>0,up:t.options[0]?.id??se.id,side:t.options[1]?.id??se.id}}function $a(t,e){let[n,i]=Cn(t,e)&&!Ae(t,e)?Wn(t,e):[];return n===void 0||i===void 0?void 0:{on:!0,up:n.id,side:i.id}}function Sa(t,e){let n=qr(e),i=$a(t,$(e));return n!==void 0&&i!==void 0&&n.on&&n.up===i.up&&n.side===i.side}function nc(t,e,n){let i=t.plain.find(r=>r.name===Ie),o=Ki(e,n);return o.face!==void 0?t.live.find(r=>r.key===o.face.id)??(Ni(e,n)===void 0?i:t.live[0])??i:(o.control===void 0?void 0:t.plain.find(r=>r.control===o.control))??i??t.live[0]}var Ie="Solid";function ic(t,e,n){let i=n.plain.find(s=>s.control==="slider"),o=n.plain.find(s=>s.control===re),r=i!==void 0&&Cn(t,e)&&!Ae(t,e)?i:o??i;return r===void 0?n:{...n,plain:[{...r,name:Ie},...n.plain.filter(s=>s!==i&&s!==o)]}}var Ta={up:B`<path d="M8 2v12M4.8 5 8 1.8 11.2 5M4.8 11 8 14.2 11.2 11"/>`,side:B`<path d="M2 8h12M5 4.8 1.8 8 5 11.2M11 4.8 14.2 8 11 11.2"/>`,tap:B`<circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="5.6"/>`,hold:B`<circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/><path d="M8 1.9a6.1 6.1 0 1 1-6.1 6.1" stroke-width="2"/>`,slide:B`<circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none"/><path d="M8 4V1.6M8 14.4V12M4 8H1.6M14.4 8H12"/>`,device:B`<path d="M2.5 7.5 8 2.8l5.5 4.7M4 6.6v6.6h8V6.6"/>`},Dn=t=>p`<svg class="way" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Ta[t]}</svg>`,La="Just tap";function zr(t){let e=t.up!==void 0||t.side!==void 0;return p`<span class="tl-does">${t.up===void 0?g:p`<span>${Dn("up")}${t.up.label}</span>`}${t.side===void 0||t.side.label===t.up?.label?g:p`<span>${Dn("side")}${t.side.label}</span>`}${e?g:p`<span>${Dn("tap")}${t.buttons?"Tap its buttons":La}</span>`}</span>`}var oc=(t,e)=>Object.create(t,{tile:{value:e,enumerable:!0},tileId:{value:String(e.id),enumerable:!0}});var de=17;function Rn(t,e,n){let i=e===void 0?void 0:t?.render(e,de,"#ffffff");return p`<span class="at-chip" style=${`--k:${Oi(Li(n),"#8E8E93")}`}>
    <svg width=${de} height=${de} viewBox=${`0 0 ${de} ${de}`} aria-hidden="true">${i??B`<circle cx=${de/2} cy=${de/2} r=${de/5} fill="#ffffff" />`}</svg>
  </span>`}function Ur(t,e,n,i){let o=yt(bt({states:e},n),i);return Rn(t,o.icon,o.color)}var Gr=E`
  .at-chip {
    flex: none; width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--k, #8E8E93) 62%, #17191d);
  }
  .at-chip > svg { width: 17px; height: 17px; display: block; }
`;function Oa(t,e){return t.name.localeCompare(e.name)}function Aa(t){let{hass:e,onPage:n,hidden:i}=t,o={},r=new Map,s=0;for(let[h,f]of Object.entries(e.states??{})){if(f===void 0)continue;let y=wt(h);if(y===void 0){s+=1;continue}i?.has(h)===!0&&!n.has(h)||(r.set(h,Si(y.domain)),o[h]=f)}let a=Ko(e),d=h=>({...h,kind:r.get(h.entityId)??""}),l=_o(o,void 0,a,(h,f)=>Xi(e,h,f)).map(d),c=new Map;for(let h of l)c.set(h.kind,(c.get(h.kind)??0)+1);let u=[...c].map(([h,f])=>({name:h,count:f})).sort(Oa);return{candidates:l,kinds:u,leftOut:s}}function xc(t,e,n,i){let o=n===""?t:t.filter(r=>r.kind===n);return Fo(o,e,Number.POSITIVE_INFINITY,i===void 0?void 0:r=>r.area===i)}var Vr=class{constructor(){this.ids=[];this.names=[];this.registries=[];this.shownKey=""}poolFor(e){let{hass:n}=e,i=[],o=[];for(let d in n.states)i.push(d),o.push(n.states[d]?.attributes?.friendly_name);let r=[n.entities,n.devices,n.areas],s=[...e.onPage].filter(d=>e.hidden?.has(d)===!0).sort().join(`
`);return this.pool!==void 0&&s===this.shownKey&&e.hidden===this.hidden&&En(i,this.ids)&&En(o,this.names)&&En(r,this.registries)||(this.pool=Aa(e),this.ids=i,this.names=o,this.registries=r,this.shownKey=s,this.hidden=e.hidden),this.pool}};function En(t,e){if(t.length!==e.length)return!1;for(let n=0;n<t.length;n+=1)if(t[n]!==e[n])return!1;return!0}function Ia(t,e,n){return n===0?-1:Math.max(0,Math.min(n-1,t+e))}function Jr(t,e,n){if(n.length===0)return-1;let i=n[e];if(i===void 0)return 0;if(t==="ArrowLeft"||t==="ArrowRight")return Ia(e,t==="ArrowLeft"?-1:1,n.length);let o=t==="ArrowDown",r=c=>o?c>i.top+1:c<i.top-1,s=n.map((c,u)=>({b:c,i:u})).filter(({b:c})=>r(c.top));if(s.length===0)return e;let a=s.reduce((c,u)=>o?Math.min(c,u.b.top):Math.max(c,u.b.top),o?1/0:-1/0),d=c=>c.left+c.width/2,l=c=>Math.abs(d(c)-d(i));return s.filter(({b:c})=>Math.abs(c.top-a)<=1).reduce((c,u)=>l(u.b)<l(c.b)?u:c).i}function Pc(t,e){return t.findIndex(n=>!e.has(n.entityId))}var $c={label:Da("designer"),hint:"Draw the tile yourself in the complication editor: values, gauges, charts, lists and taps"};function Da(t){return nn[t]??t}var _=t=>nn[t]??t,Br=t=>yt({entityId:t},void 0).icon,Sc=[{key:"musicHub",label:_("music_hub"),chip:"Media",icon:D.musicHub.add.icon,hint:"Now playing, on your Music Assistant speakers",done:`Added a ${_("music_hub")} tile.`},{key:"template",label:_("template"),chip:"Others",icon:D.template.add.icon,hint:"Shows text from a Home Assistant template",done:`Added a ${_("template")} tile.`},{key:"assist",label:_("assist"),chip:"Others",icon:Br(ln),hint:"Ask Home Assistant's Assist by voice",done:`Added an ${_("assist")} tile.`},{key:"speak",label:_("speak_message"),chip:"Others",icon:Br(cn),hint:"Says a message out loud on your speakers",done:`Added a ${_("speak_message")} tile. Pick its speakers in the tile's settings before saving.`},{key:"pointControl",label:_("point_control"),chip:"Others",icon:D.pointControl.add.icon,hint:"Aim at a device to control it",done:`Added a ${_("point_control")} tile.`},{key:"leaving",label:D.house.add.leaving.customLabel,chip:"Others",icon:D.house.add.leaving.icon,hint:"Turns off lights, fans and players, with Undo",done:`Added the ${D.house.add.leaving.customLabel} tile.`},{key:"hush",label:D.house.add.hush.customLabel,chip:"Others",icon:D.house.add.hush.icon,hint:"Quiets the players, and plays them again",done:`Added the ${D.house.add.hush.customLabel} tile.`},{key:"lockup",label:D.house.add.lockup.customLabel,chip:"Others",icon:D.house.add.lockup.icon,hint:"Locks up and arms, after a look at what is open",done:`Added the ${D.house.add.lockup.customLabel} tile.`},{key:"check",label:D.house.add.check.customLabel,chip:"Others",icon:D.house.add.check.icon,hint:"Low batteries, offline devices, updates, backups",done:`Added the ${D.house.add.check.customLabel} tile.`}],Tc={spacer:{label:_("spacer"),icon:void 0,hint:"Empty space between tiles",also:"spacer"},header:{label:_("divider"),icon:void 0,hint:"A line across the page, with a title if you like"},pageLink:{label:_("page"),icon:dn.pageLink.icon,hint:"Goes to another page"},peekLink:{label:_("show_page"),icon:dn.peekLink.icon,hint:"Opens a page over this one for a quick look"},httpAction:{label:_("http_action"),icon:pn("httpAction").icon,hint:"Runs one of your HTTP actions"},statusPage:{label:_("status_page"),icon:pn("statusPage").icon,hint:"Opens one of your status pages"}};function Lc(t){return t.startsWith("live:")?Ri(t.slice(5)):void 0}var Wa="Other tiles",Oc={rooms:"Rooms and scenes",lights:"Lights and shades",doors:"Doors and locks",warm:"Warm and cool",music:"Music and TV",people:"People",safety:"Cameras and safety",energy:"Energy and water",sky:"Sky and weather",time:"Days and time",things:"Things you have",any:"For anything",go:"Go somewhere",layout:"Layout",house:"House buttons",do:"Do something",show:"Show something"},Mn=[{key:"rooms",boards:[1,10,23],faces:["nursery","roompane"]},{key:"lights",boards:[31,32,41]},{key:"doors",boards:[35,42]},{key:"warm",boards:[9,34,43]},{key:"music",boards:[36,44,45]},{key:"people",boards:[15,46]},{key:"safety",boards:[7,18,47]},{key:"energy",boards:[21,48]},{key:"sky",boards:[49],faces:["sunpath"]},{key:"time",boards:[37,50]},{key:"things",boards:[22,33,38,51]},{key:"any",boards:[52],faces:["count","head"]}];function Ca(t){return(Mn.find(e=>e.faces?.includes(t.id))??Mn.find(e=>t.board!==null&&e.boards.includes(t.board)))?.key??"things"}function Ra(){let t=Fi();return Mn.map(({key:e})=>({key:e,cards:t.filter(n=>Ca(n)===e).map(n=>`live:${n.id}`)}))}var Yr=12;function Ac(t,e,n,i){let o=t.trim().toLowerCase().split(/\s+/).filter(s=>s!=="");return o.join("").length<3?[]:Ci.filter(s=>{let a=s.name.toLowerCase();return o.every(d=>a.includes(d))&&!s.fits.some(d=>d.none)&&(i.later||!$e(s))&&(i.subjects!==!1||!me(s))&&$t(n,s)}).slice(0,Yr).flatMap(s=>{let a=s.fits.some(c=>c.roles!==void 0),d=e.filter(c=>Mi(s,oe(n,c.entityId),a?Le(n,c.entityId):[])),l=[...d.filter(c=>c.area===i.room),...d.filter(c=>c.area!==i.room)].slice(0,Yr);return l.length===0?[]:[{face:s,devices:l}]})}var Ic=[...Ra(),{key:"go",cards:["pageLink","peekLink","statusPage"]},{key:"layout",cards:["spacer","header"]},{key:"house",cards:["leaving","hush","lockup","check"]},{key:"do",cards:["assist","speak","httpAction","pointControl"]},{key:"show",cards:["musicHub","template","homeMap","mapPage","designer"]}];function Dc(t,e,n){let i=t.trim().toLowerCase().split(/\s+/).filter(s=>s!=="");if(i.length===0)return!0;let o=/page/i.test(e.label)?" link open shortcut":"",r=`${e.label}${o} ${e.hint} ${e.also??""} ${n}`.toLowerCase();return i.every(s=>r.includes(s))}function Wc(t,e){return t<=0?"":e?"On the page":`${t} on the page`}var Cc="On this page";function Rc(t,e,n){let i=t.trim().toLowerCase();return i===""||!e.some(o=>o.toLowerCase().startsWith(i))?!1:!n.some(o=>o.name.toLowerCase().startsWith(i))}var Ec=24,Mc="addTile:maybe",Nc={title:"Add a tile",back:"Page",backTitle:"Back to the page's settings",start:"Click a device to add it. To change how it looks, click its tile on the page.",startTouch:"Tap a device to add it. To change how it looks, tap its tile.",pickLook:"pick a look",looksOpen:"looks open",addFirst:"Add it",takeOut:"Take it out again",undo:"Undo",done:"Done",devices:"Your devices",all:"Add all",add:"Add",cancel:"Cancel",suggested:"Suggested for this page",others:Wa,othersLine:"Rooms, energy, links, house actions and more",looks:"Looks",whichDevice:"Which device should it be for?",whichRoom:"Which room is the tile for?",whichCar:"Which car is the tile for?",search:"Search your home",noKinds:"No tile of that name."};function _c(t,e){switch(t){case"template":case"pointControl":return{kind:t};case"musicHub":return{kind:"musicHub",players:so(e)};case"assist":return{kind:"entity",entityId:ln,picker:D.assist.add.picker};case"speak":return{kind:"entity",entityId:cn,picker:D.speak.add.picker};case"leaving":case"hush":case"lockup":case"check":return{kind:"entity",entityId:io[t]}}}function Kc(t,e){if(t==="musicHub"&&e===!1)return ao}function Fc(){return pe("iPhone only","Phone only")}function Hc(){return`Only the ${pe("iPhone","phone")} draws these. A watch's page cannot have them.`}var Ct=t=>D.phoneTiles[t]?.add.icon,qc=[{key:"map",label:"Map",icon:Ct("map"),hint:"Shows people and places on a map",done:"Added a Map tile."},{key:"chart",label:"Chart",icon:Ct("chart"),hint:"Graphs a sensor's history",done:"Added a Chart tile."},{key:"textField",label:"Text field",icon:Ct("textField"),hint:"Sends typed text to a Home Assistant entity",done:"Added a Text field tile."},{key:"web",label:"Web card",icon:Ct("web"),hint:"Shows a web page",done:"Added a Web card tile."}];function jc(t){return{kind:t}}function zc(t,e){switch(t){case"onPage":return e?`${e} is already on this page.`:"That tile is already on this page.";case"smartPage":return"This page fills itself with tiles, so none can be added by hand.";case"mapPage":return"This is a map page: it holds its Home map tile alone, so no tiles can be added. Press Make it a normal page in its settings to add some.";case"systemPage":return"This page belongs to the app, so no tiles can be added to it.";case"noPage":return"This page is gone. It may have been deleted somewhere else.";case"badItems":return"The tiles on this page could not be read, so adding one would lose them."}}var Uc="Not added: a tile is being moved. Try it again.",Gc="This screen is full, so it was not added.",Vc="This screen has no room for all of them, so none were added.";function Bc(t){return`Add ${t} tiles?`}function Yc(t){return t<=0?"":t===1?"1 tile added.":`${t} tiles added.`}function Jc(t,e="watch"){if(t<=0)return;let n=Qt(e);return t===1?`1 entity is left out: the ${n} has no tile for its kind.`:`${t} entities are left out: the ${n} has no tile for their kind.`}function Qc(t,e,n,i="watch"){return n===0?`Home Assistant has no entity the ${Qt(i)} has a tile for.`:t.trim()!==""?e===""?"Nothing matches that search.":"Nothing of that kind matches the search.":e===""?"Nothing to add.":"There is nothing of that kind."}var Qr=t=>`plain:${t}`;function Ea(t){return{key:t.id,name:t.name,hint:t.for,control:ge,face:t}}function cp(t,e,n=!0,i=!0){if(Ei(e))return{live:[],plain:[]};let o=oe(t,e),r=rn(o,Le(t,e)).filter(u=>(n||!$e(u))&&(i||!me(u))&&$t(t,u)),s=r[0]&&_i(r[0],o),a=Ma((s!==void 0&&r.includes(s)?[s,...r.filter(u=>u!==s)]:r).map(Ea)),d=Qo({entityId:e},t.states).filter(u=>u.value!==ge),c=(d.length>0?d:a.length>0?[{value:re,label:"Button"}]:[]).map(u=>({key:Qr(u.value),name:u.label,hint:tr(x(e),u.value),control:u.value}));return{live:a,plain:c}}function pp(t,e){return t.looksOff!==void 0||t.subjectsOff===void 0?t.looksOff:rn(oe(t.hass,e),Le(t.hass,e)).some(me)?t.subjectsOff:void 0}function Ma(t){let e=t[0];if(e===void 0)return[];let n=Wi.filter(o=>o!==e.face?.feel).flatMap(o=>t.find(r=>r.face?.feel===o)??[]),i=[e,...n];return[...i,...t.filter(o=>!i.includes(o))]}function up(t,e){return t.tileControl===ge?Pe(t,e)?.id:Qr(Q(t))}function Na(t,e,n,i,o){let r=Re(e).find(l=>fe(l.id,n)),s=r===void 0?void 0:T(r).find(l=>fe(l.id,i));if(s===void 0)return e;if(o.face===void 0)return Xo(e,n,i,o.control);let a=$(s),d=ji(e,n,i,o.face.id,oe(t,a),Le(t,a));for(let[l,c]of Object.entries(Hi(s).with)){let u=qi(o.face,l);if(u===void 0||c.every(f=>u.domains.includes(x(f))))continue;let h=c.filter(f=>u.domains.includes(x(f)));d=zi(d,n,i,u,h.length===0?null:h)}return d}function hp(t,e,n){let i=Number(n.colSpan)||1,o=Number(n.rowSpan)||1;if(t.name===Ie||(t.face===void 0?Zo(t.control,i,o):sn(t.face,e,i,o)))return;let r=Rt(t,e,x($(n)));return{id:String(n.id??""),cols:r.colSpan,rows:r.rowSpan,whole:!0}}function fp(t,e,n){let{face:i}=t,o=Number(n[0]?.colSpan)||1,r=Number(n[0]?.rowSpan)||1;if(i===void 0||n.length<2||!n.every(l=>Number(l.colSpan)===o&&Number(l.rowSpan)===r))return[];let{first:s,drawn:a}=i.size[e],d=[...a].map(([l,c])=>[l,c]).sort((l,c)=>Math.abs(l[0]-o)-Math.abs(c[0]-o));return[[o,s[1]],...d].filter(([l,c])=>sn(i,e,l,c))}function Rt(t,e,n){if(t.face!==void 0){let[i,o]=t.face.size[e].first;return{colSpan:i,rowSpan:o}}return St({id:"",kind:n,...t.control===re?{}:{control:t.control}},e)}function gp(t,e,n,i){let o=typeof e.id=="string"&&e.id!==""?e.id:"T";n.name===Ie&&typeof e.id=="string"&&[re,"slider"].includes(Q(e))&&e.tileControl!==ge&&(n={...n,control:Q(e)});let r={pages:[{id:"P",items:[{...e,id:o}]}]};return{...T(Re(Na(t,r,"P",o,n))[0])[0],...n.name===Ie&&Vo(e)?{[Go]:!0}:{},gridCol:0,gridRow:0,...Rt(n,i,x($(e)))}}function Nn(t,e,n){let{colSpan:i,rowSpan:o}=Rt(t,e,n);return i>=o*1.9}function Xr(t,e,n){return e==="iphone"&&Rt(t,e,n).colSpan>9&&!Nn(t,e,n)}var Zr="240px",_a=7,Kn=new WeakMap,Fn;function Ka(t,e){return typeof IntersectionObserver>"u"?!1:(Fn??=new IntersectionObserver(n=>{for(let i of n)Kn.get(i.target)?.(i.isIntersecting)},{rootMargin:Zr,scrollMargin:Zr}),Kn.set(t,e),Fn.observe(t),!0)}function Fa(t){Kn.delete(t),Fn?.unobserve(t)}var Be=new Set,_n=0;function Ha(t){if(Be.add(t),_n!==0)return;let e=()=>{let n=performance.now()+_a;for(let i of Be)if(Be.delete(i),i(),performance.now()>=n)break;_n=Be.size>0?requestAnimationFrame(e):0};_n=requestAnimationFrame(e)}var Hn=class extends no{constructor(){super(...arguments);this.seen=!1;this.stale=!0;this.job=()=>{!this.isConnected||!this.seen||!this.stale||this.draw===void 0||(this.stale=!1,this.setValue(this.draw()))}}render(n,i){return i()}update(n,[i,o]){let r=this.deps,s=r!==void 0&&r.length===i.length&&i.every((a,d)=>Object.is(a,r[d]));return this.deps=i,this.draw=o,s||(this.stale=!0),this.el===void 0&&n.parentNode instanceof Element&&this.look(n.parentNode),!this.stale||!this.seen&&this.el!==void 0?di:(this.stale=!1,o())}look(n){Ka(n,o=>{this.seen=o,o&&this.stale&&Ha(this.job)})&&(this.el=n)}disconnected(){this.el!==void 0&&Fa(this.el),this.seen=!1,Be.delete(this.job)}reconnected(){this.el!==void 0&&this.look(this.el)}},Et=Zi(Hn);var qa=2.6;function ja(t,e,n){let i=t?.(e.page),o=i?.layout.tiles??[];if(i===void 0||o.length===0)return;let r=Math.min(...o.map(m=>m.x)),s=Math.min(...o.map(m=>m.y)),a=Math.max(...o.map(m=>m.x+m.width))-r,d=Math.max(...o.map(m=>m.y+m.height))-s;if(!(a>0&&d>0))return;let l=Math.min(n.width/a,n.height/d,qa),c={...i.input(l),kindOnly:!0},u=e.states??{},h=e.pages??[],f=e.templates??new Map,y=Object.keys(u),b=y.length===0&&f.size===0&&h.length===0?c:{...c,pages:[...c.pages,...h],states:{...c.states,...u},testedIds:new Set([...c.testedIds??[],...y]),templates:new Map([...c.templates??[],...f])},k=m=>Math.round(m*l*100)/100;return p`<span class="at-pic" style=${`width:${k(a)}px;height:${k(d)}px`}>${o.map(m=>p`<span
    class="at-pic-tile ${e.outline===!0&&m.tile.id===e.tile.id?"outline":""}"
    style=${`left:${k(m.x-r)}px;top:${k(m.y-s)}px;width:${k(m.width)}px;height:${k(m.height)}px`}>${er(m.tile,{width:m.width,height:m.height},b,i.layout.unit)}</span>`)}</span>`}var qn={one:{width:112,height:92},wide:{width:244,height:92},big:{width:244,height:158}};function za(t,e,n){let i=t.on(e),o=Xr(e,t.device,t.kind),r=o||Nn(e,t.device,t.kind);return p`<button type="button" role="radio" data-look=${e.key} class="tl-card ${i?"on":""} ${r?"wide":""} ${o?"big":""}" ?disabled=${t.disabled===!0}
    tabindex=${n?"0":"-1"} aria-checked=${i?"true":"false"} aria-label=${`${e.name}. ${e.hint}`} title=${e.hint} @click=${()=>t.press(e)}>
    <span class="tl-well" style=${`--k:${e.face?.color??"#8E8E93"}`}>${Et([e.key,...t.deps],()=>{let s=t.sample(e);return(s===void 0?void 0:ja(t.frame,s,o?qn.big:r?qn.wide:qn.one))??p`<span class="tl-none">${P("shape")}</span>`})}</span>
    <span class="tl-name"><span>${e.name}</span>${i?p`<i class="tl-tick" aria-hidden="true">${P("check")}</i>`:g}</span>
    ${e.key===t.best?p`<span class="tl-own">Recommended</span>`:g}${zr(t.does(e))}
  </button>`}function Ua(t,e,n){let i=t==="ArrowLeft"||t==="ArrowUp";if(t==="ArrowLeft"||t==="ArrowRight"){let r=n.map((s,a)=>a).sort((s,a)=>Math.abs(n[s].top-n[a].top)>1?n[s].top-n[a].top:n[s].left-n[a].left);return r[r.indexOf(e)+(i?-1:1)]??(i?-1:n.length)}let o=Jr(t,e,n);return o!==e?o:i?-1:n.length}function jn(t,e){if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(t.key))return;let n=[...t.currentTarget.querySelectorAll(e)],i=n.indexOf(t.target);if(i<0)return;t.preventDefault();let o=n.map(s=>s.getBoundingClientRect()),r=t.key==="Home"?0:t.key==="End"?n.length-1:Ua(t.key,i,o);n[r]?.focus()}function Ep(t){let{groups:e}=t,n=e.flatMap(r=>r.looks),i=n.find(t.on)??n[0],o=(r,s)=>r.currentTarget.closest(".tl-all")?.querySelector(`[data-g="${s}"]`)?.scrollIntoView({block:"start",behavior:"smooth"});return p`<div class="tl-all">
    ${e.length<2||n.length<9?g:p`<div class="tl-chips" role="group" aria-label="Go to">${e.map(r=>p`<button type="button" class="tl-chip" @click=${s=>o(s,r.id)}>${r.title}<i>${r.looks.length}</i></button>`)}</div>`}
    <div class="tl" role="radiogroup" aria-label=${t.label} @keydown=${r=>jn(r,".tl-card:not(:disabled)")}>
      ${e.map(r=>p`<section class="tl-g" data-g=${r.id}>${e.length<2?g:p`<h4 class="tl-gt">${r.title}</h4>`}
        <div class="tl-grid">${r.looks.map(s=>za(t,s,s===i))}</div></section>`)}
    </div>
    ${t.note===void 0?g:p`<div class="tl-note">${t.note}</div>`}
  </div>`}var Mp=E`
  .tl { min-width: 0; }
  .tl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(126px, 100%), 1fr)); grid-auto-flow: row dense; gap: 8px; min-width: 0; }
  /* The titles, over all of them. */
  .tl-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  button.tl-chip {
    position: relative; min-height: 30px; padding: 0 11px; border: 1px solid var(--wa-line); border-radius: 15px; background: var(--wa-raised, var(--wa-card));
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-ink); white-space: nowrap; cursor: pointer; scroll-margin: 130px 0 12px;
  }
  /* A finger's worth of room, with the line as low as it is. */
  button.tl-chip::after { content: ""; position: absolute; inset: -7px -3px; }
  button.tl-chip > i { margin-left: 6px; font-style: normal; font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  button.tl-chip:hover { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button.tl-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .tl-g + .tl-g { margin-top: 24px; }
  .tl-g { scroll-margin-top: 120px; }
  .tl-gt { margin: 0 2px 9px; font: 620 15px/1.3 var(--wa-font); letter-spacing: -.01em; color: var(--wa-ink); }
  .tl-note { margin: 10px 2px 0; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  button.tl-card {
    display: flex; flex-direction: column; gap: 5px; min-width: 0; padding: 5px 5px 7px; border: 1px solid var(--wa-line); border-radius: 13px;
    background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer; scroll-margin: 130px 0 12px;
    transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  button.tl-card.wide { grid-column: span 2; }
  .tl-own { padding: 0 5px; font-size: 12px; line-height: 1.3; color: var(--wa-hue-green, #1d8455); }
  button.tl-card:hover:not(:disabled) { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button.tl-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.tl-card.on { border-color: var(--wa-hue-green, #1d8455); box-shadow: inset 0 0 0 1px var(--wa-hue-green, #1d8455); }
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
  .tl-does { display: flex; flex-wrap: wrap; gap: 2px 10px; padding: 0 4px; font-size: 11.5px; font-weight: 500; line-height: 1.3; color: var(--wa-muted); }
  .tl-does > span { display: inline-flex; align-items: center; gap: 4px; }
  svg.way { flex: none; color: var(--mint, #1f9d63); }
  .tl-does svg.way { width: 12px; height: 12px; }
  .tl-tick { flex: none; margin-left: auto; display: grid; place-items: center; width: 17px; height: 17px; border-radius: 50%; background: var(--mint, #1f9d63); color: light-dark(#fff, #123129); }
  .tl-tick > svg.ui-icon { width: 10px; height: 10px; }
  /* One card to a row: nothing is wide there. */
  @container insp (max-width: 300px) {
    button.tl-card.wide { grid-column: auto; }
    button.tl-card.wide .at-pic { zoom: .5; }
    button.tl-card.big .tl-well { flex-basis: 104px; }
  }
  @media (prefers-reduced-motion: reduce) { button.tl-card { transition: none; } }
`;function Ye(t){return hi(t.appVersion,t.appBuild)}function Mt(t){return t.some(e=>e.platform!==void 0||ui(e.appVersion,Yt))?"a newer HouseLit":`HouseLit ${yi(Yt)}`}function Ga(t){let e=t.filter(n=>!Ye(n));if(e.length!==0)return`${K(e.map(n=>n.name))} ${e.length===1?"needs":"need"} ${Mt(e)} for live tiles.`}function Un(t){return fi(t.appVersion,t.appBuild)}function es(t,e="the newer looks"){let n=t.filter(i=>!Un(i));if(n.length!==0)return`${K(n.map(i=>i.name))} ${n.length===1?"needs":"need"} ${Mt(n)} for ${e}.`}function ts(t){return gi(t.appVersion,t.appBuild,Bt(t.platform))}function Va(t){let e=t.filter(n=>!ts(n));if(e.length!==0)return`${K(e.map(n=>n.name))} ${e.length===1?"needs":"need"} ${Mt(e)} for the newest tiles.`}var zn=(t,e)=>t.filter(n=>!e(n.appVersion,n.appBuild,Bt(n.platform)));function Qp(t){return{slides:zn(t,Jt).map(e=>e.name),touch:zn(t,mi).map(e=>e.name)}}function Xp(t){let e=zn(t,Jt);if(e.length!==0)return`${K(e.map(n=>n.name))} ${e.length===1?"needs":"need"} a newer HouseLit to pick what each way sets.`}function Je(t,e){let n=T(t),i=n.map(ye).filter(l=>l.length>0),o=i.length===0?void 0:Ga(e),r=i.some(l=>l.every($e))?es(e.filter(Ye)):void 0,s=i.some(l=>l.every(me))?Va(e.filter(Un)):void 0,d=[t,...n].some(l=>typeof l[Tt]=="string"&&l[Tt]!==""&&l[Tt]!==jo)?es(e,"the style"):void 0;return[...o===void 0?[]:[`${o} Live tiles are buttons there.`],...r===void 0?[]:[`${r} Those tiles are buttons there.`],...s===void 0?[]:[`${s} Those tiles are buttons there.`],...d===void 0?[]:[`${d} The app's own look is drawn there.`]]}var Ba=41;function ns(t){return t!==void 0&&(ht(t)?.board??0)>=Ba}var Ya=80;function Ja(t){return t!==void 0&&(ht(t)?.board??0)>=Ya}function is(t,e){let n=Ja(e)?ts:ns(e)?Un:Ye,i=t.filter(s=>!n(s));if(i.length===0)return;let o=K(i.map(s=>s.name)),r=i.length===1;return`${o} ${r?"needs":"need"} ${Mt(i)}. Update ${r?"it, or untick it":"them, or untick them"}.`}function os(t,e){let n=t.ask?.options??[];return n.find(i=>i.id===e?.[t.kind])?.id??n[0]?.id}function rs(t,e){let n=os(t,e);return{kind:t.kind,live:!0,...n===void 0?{}:t.ask?.send==="area_id"?{area_id:n}:{entity_ids:[n]}}}function Qa(t){return t.length>0&&t.every(e=>e==="ipad")}function Zp(t,e){return t==="ipad"?e?62:118:Y(t)==="iphone"?e?70:78:e?50:104}var ss=[{key:"home",title:"Around the home",line:"One subject each"},{key:"rooms",title:"Rooms",line:"For the room you are in"},{key:"moments",title:"Moments",line:"For what you are doing"},{key:"glance",title:"At a glance",line:"To be read from across the room"}],Xa={bathroom:"rooms",bedroom:"rooms",living:"rooms",laundry:"rooms",garage:"rooms",hallway:"rooms",movie:"moments",dinner:"moments",game:"moments",focus:"moments",workout:"moments",holidays:"moments",gameday:"moments",cookout:"moments",chores:"home",health:"home",baby:"home",lab:"home"};function as(t){return ns(t.kind)?Xa[t.kind]??"glance":"home"}function Za(t){let e=ss.flatMap(({key:n})=>t.filter(i=>as(i)===n));return[...e.filter(n=>n.ready),...e.filter(n=>!n.ready)]}function ds(t,e){return Rn(t.icons,e.icon,ht(e.kind)?.wash[0])}function ed(t,e,n){let i=t.on===e.kind,o=os(e,t.picks);return p`<div class="rp-card ${i?"on":""}">
    <button type="button" class="rp-b" role="radio" aria-checked=${i?"true":"false"} data-ready=${e.kind} title=${e.line} tabindex=${n?"0":"-1"}
      ?disabled=${t.busy} @click=${()=>t.onPage(e.kind)}>
      <span class="rp-art ${t.kinds.includes("iphone")?"":Qa(t.kinds)?"p":"w"}">${Et([e.kind,o,t.kinds.join(),t.pictureKey?.(e),t.icons,t.picture===void 0],()=>t.kinds.map(r=>t.picture?.(e,r)??p`<span class="rp-wait ${r==="watch"?"":r==="ipad"?"pd":"ph"}"></span>`))}</span>
      <span class="rp-n">${ds(t,e)}<span>${e.name}</span></span>
      <span class="rp-line">${e.line}</span>
      <span class="pick-tick ${i?"":"off"}" aria-hidden="true">${i?p`<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>`:g}</span>
    </button>
    ${!i||e.ask===void 0?g:p`<label class="rp-ask"><span>${e.ask.words}</span>
      <select ?disabled=${t.busy} @change=${r=>t.onPick(e.kind,r.target.value)}>
        ${e.ask.options.map(r=>p`<option value=${r.id} ?selected=${r.id===o}>${r.name}</option>`)}
      </select></label>`}
  </div>`}function ls(t){if(t.pages?.length===0)return g;let e=t.pages===void 0?[]:Za(t.pages),n=e.filter(r=>!r.ready),i=e.filter(r=>r.ready),o=i.find(r=>r.kind===t.on)??i[0];return p`<div class="rp" role="radiogroup" aria-label="Ready-made pages" @keydown=${r=>jn(r,".rp-b:not(:disabled)")}>
    <p class="rp-head"><b>Ready-made pages</b><span>Filled with your own devices. Change anything after.</span></p>
    ${t.pages===void 0?p`<p class="rp-none" role="status">Looking at your home…</p>`:ss.map(r=>{let s=i.filter(d=>as(d)===r.key);if(s.length===0)return g;let a=s.length===i.length;return p`${a?g:p`<p class="rp-group"><b>${r.title}</b><span>${r.line}</span></p>`}
          <div class="rp-grid ${t.kinds.includes("ipad")?"wide":""}" role="group" aria-label=${a?g:r.title}>${s.map(d=>ed(t,d,d===o))}</div>`})}
    ${n.length===0?g:p`<p class="rp-none">Not for your home yet</p>
      <ul class="rp-no">${n.map(r=>p`<li title=${r.line}>${ds(t,r)}<span><b>${r.name}</b><i>${r.why??"Nothing for it yet"}</i></span></li>`)}</ul>`}
  </div>`}var cs=E`
  .rp { display: flex; flex-direction: column; gap: 9px; margin-top: 5px; }
  .rp p { margin: 0; }
  .rp-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 9px; font-size: 11.5px; line-height: 1.35; color: var(--wa-muted); }
  .rp-head b { font-size: 13px; font-weight: 700; color: var(--wa-ink); }
  .rp p.rp-group { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; margin-top: 7px; font-size: 11.5px; color: var(--wa-muted); }
  .rp-group b { font-size: 12.5px; font-weight: 600; color: var(--wa-ink); }
  .rp-none { font-size: 12px; color: var(--wa-muted); }
  .rp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(140px, 100%), 1fr)); gap: 8px; }
  .rp-grid.wide { grid-template-columns: repeat(auto-fill, minmax(min(212px, 100%), 1fr)); }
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
  .rp-art.p { height: 122px; }
  .rp-art .lr-pic { border-radius: 12px; }
  .rp-art .lr-pic.ph { border-radius: 10px; }
  .rp-wait { width: 96px; height: 118px; border-radius: 12px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line); }
  .rp-wait.ph { width: 78px; height: 150px; border-radius: 10px; }
  .rp-wait.pd { width: 185px; height: 122px; border-radius: 10px; }
  .rp-wait.pd:not(:only-child) { width: 97px; height: 64px; }
  .rp-art:not(.w) .rp-wait:not(.ph, .pd) { width: 50px; height: 62px; }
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
`;var Gn="houselitPage",us=2,td=1,nd=2*1024*1024,Yn=/^[a-z0-9_]+\.[a-z0-9_]+$/,hs=new Set(["id"]);function fs(t,e){let n=t[e];if(!L(n))return"";let i=n.attributes;return L(i)&&typeof i.friendly_name=="string"?i.friendly_name:""}function Vn(t,e,n,i=0){if(!(i>64)){if(typeof t=="string"){e(t,n);return}if(Array.isArray(t)){for(let o of t)Vn(o,e,n,i+1);return}if(L(t))for(let[o,r]of Object.entries(t))Vn(r,e,o,i+1)}}function Bn(t,e,n,i=0){if(i>64)return t;if(typeof t=="string")return n!==void 0&&hs.has(n)?t:e(t);if(Array.isArray(t))return t.map(o=>Bn(o,e,n,i+1));if(L(t)){let o={};for(let[r,s]of Object.entries(t))o[r]=Bn(s,e,r,i+1);return o}return t}function gs(t,e){let n=new Set,i=[],o=r=>{n.has(r)||!e(r)||(n.add(r),i.push(r))};return Vn(t,(r,s)=>{if(!(s!==void 0&&hs.has(s)))if(Yn.test(r))o(r);else for(let a of ci(r))o(a)}),i}function id(t){return Array.isArray(t.items)?{...t,items:t.items.map(e=>L(e)?Ui(e):e)}:t}function pu(t,e,n){let i=id(qe(t)),o={};for(let r of gs(i,s=>Object.hasOwn(e,s)))o[r]=fs(e,r);return Co({[Gn]:tn(i)===36?us:td,name:at(i),...n===void 0?{}:{device_kind:n},page:i,entities:o})}function uu(t){let e=at(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);return`houselit-page-${e===""?"page":e}.json`}var ps="This is not a shared page. In Pages, open a page's \xB7\xB7\xB7 and pick Share page, then copy all of the text.";function Nt(t){if(L(t)&&!(!Array.isArray(t.items)&&!L(t.dynamicConfig)))return t}function le(t){let e=t.trim();if(e==="")return{ok:!1,error:"Paste the text of a shared page."};if(new TextEncoder().encode(e).length>nd)return{ok:!1,error:"This text is too big for one page."};let n;try{n=JSON.parse(e)}catch{return{ok:!1,error:"This text is cut short or changed. Copy all of it again."}}if(!L(n))return{ok:!1,error:ps};let i,o={},r;if(Gn in n){let s=n[Gn];if(typeof s!="number"||s>us)return{ok:!1,error:"This page was shared from a newer version. Update the integration, then paste it again."};if(i=Nt(n.page),r=wi(n.device_kind),L(n.entities))for(let[a,d]of Object.entries(n.entities))Yn.test(a)&&(o[a]=typeof d=="string"?d:"")}else if(Array.isArray(n.pages)){let s=n.pages.filter(a=>Nt(a)!==void 0);if(s.length>1)return{ok:!1,error:"This text has more than one page. Share one page at a time."};i=Nt(s[0])}else i=Nt(n);if(i===void 0)return{ok:!1,error:ps};if(Ro(i))return{ok:!1,error:"This page has a color in it that is not a color, so it was not read."};if(tn(i)===36&&(r="ipad"),Object.keys(o).length===0)for(let s of gs(i,a=>Ti(a)==="entity"))o[s]="";return{ok:!0,share:{page:i,entities:o,...r===void 0?{}:{deviceKind:r}}}}function Jn(t,e){let n=new Map;for(let i of Object.keys(e)){let o=i.split(".")[0]??"",r=n.get(o)??[];r.push({entityId:i,name:fs(e,i)||i}),n.set(o,r)}for(let i of n.values())i.sort((o,r)=>o.name.localeCompare(r.name));return Object.entries(t.entities).filter(([i])=>!Object.hasOwn(e,i)).map(([i,o])=>{let r=i.split(".")[0]??"";return{entityId:i,domain:r,name:o,choices:n.get(r)??[]}})}function hu(t){let e={};for(let n of t){if(n.name==="")continue;let i=n.choices.filter(o=>o.name.toLowerCase()===n.name.toLowerCase());i.length===1&&(e[n.entityId]=i[0].entityId)}return e}function od(t){let e=0,n=t.backgroundImageId;typeof n=="string"&&n.trim()!==""&&!kn(n)&&(e+=1);for(let i of T(t))typeof i.iconPhotoId=="string"&&i.iconPhotoId.trim()!==""&&(e+=1);return e}function Qn(t,e){return{name:at(t.page),tiles:T(t.page).length,entities:Object.keys(t.entities).length,missing:Jn(t,e).length,photos:od(t.page)}}function ms(t){let e=(i,o,r=`${o}s`)=>`${i} ${i===1?o:r}`,n=`${t.name}: ${e(t.tiles,"tile")}, ${e(t.entities,"entity","entities")}.`;return t.missing>0&&(n+=` ${t.missing} ${t.missing===1?"is":"are"} not in this home. Pick yours below, or leave ${t.missing===1?"it":"them"}.`),t.photos>0&&(n+=` ${e(t.photos,"photo")} stay${t.photos===1?"s":""} behind.`),n}function Xn(t,e){if(t.deviceKind===e)return{page:Me(t.page,e),leftOut:[]};let n=Ge(t.page,e);return t.deviceKind===void 0?{page:Me(t.page,e),leftOut:n.leftOut}:n}function ys(t,e,n){let i=new Map;for(let[a,d]of Object.entries(e))d!==""&&d!==a&&Yn.test(d)&&i.set(a,d);let o=Xn(t,n).page,r=i.size===0?structuredClone(o):Bn(o,a=>i.get(a)??pi(a,i)),s=r.backgroundImageId;if(typeof s=="string"&&s.trim()!==""&&!kn(s)&&delete r.backgroundImageId,Array.isArray(r.items))for(let a of r.items)L(a)&&(delete a.iconPhotoId,delete a.iconPhotoLook);return r}var ei=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function Kt(t,e){let n=t?.entities?.[e];return n?.hidden!==!0&&(n?.entity_category??null)===null}function bu(t,e,n){return t.rows.filter(i=>ei.has(i.entityId.slice(0,i.entityId.indexOf(".")))&&Kt(e,i.entityId)&&!n.has(i.entityId))}var rd="In no room",sd="On no floor",ws=["light","climate","water_heater","humidifier","cover","valve","media_player","fan","switch","input_boolean","lock","alarm_control_panel","vacuum","lawn_mower","camera","scene","script","button","input_button","remote","siren","person","weather","calendar","todo","input_select","input_number","timer","automation","binary_sensor","sensor"],ad=new Map(ws.map((t,e)=>[t,e]));function dd(t,e){let n=ad.get(x(t))??ws.length;return(e.entities?.[t]?.entity_category??null)===null?n:n+1e3}var Zn=(t,e)=>typeof t=="string"&&t.trim()!==""?t.trim():e;function vu(t,e,n){let i=e.areas??{},o=new Map;for(let f of t){if(e.entities?.[f.entityId]?.hidden===!0)continue;let y=Se(e,f.entityId),b=y!==void 0&&Object.hasOwn(i,y)?y:"",k=o.get(b);k===void 0?o.set(b,[f]):k.push(f)}let r=(f,y)=>{let b=o.get(f);if(b===void 0)return;let k=b.map(m=>({c:m,at:dd(m.entityId,e)})).sort((m,C)=>m.at-C.at);return{id:f,name:y,rows:k.map(m=>m.c)}},s=Object.entries(i).flatMap(([f,y])=>{let b=r(f,Zn(y?.name,f));return b===void 0?[]:[{room:b,floor:y?.floor_id??""}]}),a=n===void 0?void 0:s.find(f=>f.room.id===n)?.room,d=s.filter(f=>f.room!==a),l=Object.entries(e.floors??{}).map(([f,y])=>({id:f,name:Zn(y?.name,f)})),c=new Set(l.map(f=>f.id)),u=l.flatMap(f=>{let y=d.filter(b=>b.floor===f.id).map(b=>b.room);return y.length===0?[]:[{...f,rooms:y}]}),h=d.filter(f=>!c.has(f.floor)).map(f=>f.room);return h.length>0&&u.push({id:"",name:u.length===0?void 0:sd,rooms:h}),{page:a,floors:u,none:r("",rd)}}function ku(t){return[...t.page===void 0?[]:[t.page],...t.floors.flatMap(e=>e.rooms),...t.none===void 0?[]:[t.none]]}var _t=t=>` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()} `;function xu(t,e){let n=Object.entries(e.areas??{}).map(([d,l])=>({id:d,said:_t(Zn(l?.name,d))})).filter(d=>d.said.trim()!==""),i=_t(typeof t.name=="string"?t.name:""),o=n.find(d=>d.said===i)??n.filter(d=>i.includes(d.said)).sort((d,l)=>l.said.length-d.said.length)[0];if(o!==void 0)return o.id;let r=new Map,s=0;for(let d of T(t)){let l=Se(e,$(d));l===void 0||!Object.hasOwn(e.areas??{},l)||(s+=1,r.set(l,(r.get(l)??0)+1))}let a=[...r].sort((d,l)=>l[1]-d[1])[0];return a!==void 0&&a[1]>=2&&a[1]*2>s?a[0]:void 0}function Pu(t){return t?.state==="unavailable"?"Unavailable":void 0}function $u(t,e,n){let i=(o,r)=>o.trim().toLowerCase()===r.trim().toLowerCase();return n===void 0||!e.some(o=>i(o,t))||_t(t).includes(_t(n))?t:`${n} ${t}`}function Vu(t,e){if(e===t.start)return t;let{ticksBeforePaste:n,ticksHint:i,...o}=t,r=e==="map"&&o.forKind!==void 0&&o.forKind!=="ipad"?{...o,forKind:"iphone"}:o;return e==="shared"?{...r,start:e,owners:[],ticksBeforePaste:{owners:t.owners,...i===void 0?{}:{hint:i}}}:t.start==="shared"&&n!==void 0&&t.owners.length===0?{...r,start:e,owners:n.owners,...n.hint===void 0?{}:{ticksHint:n.hint}}:{...r,start:e,...i===void 0?{}:{ticksHint:i}}}function Bu(t,e){let{note:n,made:i,...o}=t;return{...o,forKind:e,...t.start==="map"&&e!=="iphone"&&e!=="ipad"?{start:"empty"}:{}}}var ld="dialog.lib-new-page";function cd(t){let e=new Set;for(let n of Object.keys(t?.states??{})){if(!Kt(t,n))continue;let i=Se(t,n);i!==void 0&&e.add(i)}return Object.entries(t?.areas??{}).filter(([n])=>e.has(n)).map(([n,i])=>({id:n,name:typeof i?.name=="string"&&i.name.trim()!==""?i.name.trim():n})).sort((n,i)=>n.name.localeCompare(i.name))}function Ft(t,e){let n={controls:[],more:[]};if(e===void 0)return n;for(let[o,r]of Object.entries(t?.states??{})){if(!Kt(t,o)||Se(t,o)!==e)continue;let s=r?.attributes?.friendly_name,a=typeof s=="string"&&s.trim()!==""?s.trim():o,d=o.slice(0,o.indexOf("."));(ei.has(d)?n.controls:n.more).push({entityId:o,name:a})}let i=(o,r)=>o.name.localeCompare(r.name)||o.entityId.localeCompare(r.entityId);return n.controls.sort(i),n.more.sort(i),n}function Qe(t,e){let n=[...e.controls,...e.more].map(i=>i.entityId);return t.picked===void 0?e.controls.map(i=>i.entityId):n.filter(i=>t.picked.includes(i))}function Yu(t,e,n,i){let o=Qe(t,e),r=i?[...o.filter(d=>d!==n),n]:o.filter(d=>d!==n),{note:s,...a}=t;return{...a,picked:r}}var vs=12;function Xe(t){let e=t.speakers??[],n=e.map(r=>r.entity_id),i=e.filter(r=>r.on===!0).map(r=>r.entity_id),o=i.length===0?n:i;return(t.pickedSpeakers===void 0?o:n.filter(r=>t.pickedSpeakers.includes(r))).slice(0,vs)}function Ju(t,e,n){let i=Xe(t),{note:o,...r}=t;return{...r,pickedSpeakers:n?[...i.filter(s=>s!==e),e]:i.filter(s=>s!==e)}}var ks="wa-new-page-devices",ni;function Qu(t){try{let e=(t??globalThis.localStorage)?.getItem(ks),n=e?JSON.parse(e):void 0;if(Array.isArray(n))return n.filter(i=>typeof i=="string")}catch{}return ni===void 0?void 0:[...ni]}function Xu(t,e){ni=[...t];try{(e??globalThis.localStorage)?.setItem(ks,JSON.stringify(t))}catch{}}function pd(t,e,n){let i=t.filter(o=>n?.(o.ownerId)!==!0);return e===void 0?i.map(o=>o.ownerId):i.filter(o=>e.some(r=>w(r,o.ownerId))).map(o=>o.ownerId)}var Zu="Ticked like your last new page.",eh="Ticked for the watch you just paired.";function th(t,e,n){return["watch","iphone","ipad"].flatMap(i=>{let o=t.filter(r=>G(r)===i);return pd(o,e?.some(r=>o.some(s=>w(r,s.ownerId)))===!0?e:void 0,n)})}function nh(t,e,n,i){return{name:t,busy:!1,owners:e,start:"empty",...n===void 0?{}:{ticksHint:n},...i===void 0?{}:{forKind:i}}}function ih(t,e,n,i){let o=i?e.filter(r=>w(r.ownerId,n)||t.owners.some(s=>w(s,r.ownerId))).map(r=>r.ownerId):t.owners.filter(r=>!w(r,n));return{...t,owners:o}}function xs(t,e){return t.start==="ready"?e.ready?.find(n=>n.kind===t.ready):void 0}function Ht(t,e,n){let i=De(t,e,n);return n.filter(o=>en(o,i)!==void 0&&t.owners.some(r=>w(r,o.ownerId)))}function Ze(t,e){return t.fromPage===void 0?void 0:e.pages.find(n=>w(n.id,t.fromPage))}function De(t,e,n){if(t.start==="map")return[t.forKind==="ipad"||t.forKind===void 0&&n.length>0&&n.every(bi)?"ipad":"iphone"];if(t.forKind!==void 0)return t.forKind==="both"?ud(n).filter(r=>!t.made?.includes(r)):[t.forKind];let i=r=>["watch","iphone","ipad"].filter(s=>r.some(a=>G(a)===s)),o=i(n.filter(r=>t.owners.some(s=>w(s,r.ownerId))));if(o.length>0)return o;if(t.start==="page"){let r=Ze(t,e)?.deviceKind;if(r!==void 0)return[r]}if(t.start==="shared"){let r=le(t.shared??"");if(r.ok&&r.share.deviceKind!==void 0)return[r.share.deviceKind]}return[i(n)[0]??"watch"]}function ud(t){let e=Zt(t);return e.includes("ipad")?e:["iphone","watch"]}function oh(t,e,n){if(t.start!=="page")return!1;let i=Ze(t,e)?.deviceKind;return i!==void 0&&i!==n}function qt(t,e){if(t.name.trim()==="")return"Type a name to start.";if(t.start==="ready"){let n=xs(t,e);if(n===void 0)return"Pick a ready-made page.";if(!n.ready)return n.why??"Your home has nothing for this page yet.";let i=is(Ht(t,e,e.devices??[]),n.kind);if(i!==void 0)return i}if(t.start==="room"){if(t.areaId===void 0)return"Pick a room.";if(Qe(t,Ft(e.hass,t.areaId)).length===0)return"Tick something in the room."}if(t.start==="music"){if(t.speakers===void 0)return $s(t);if(t.speakers.length===0)return"Home Assistant has no speaker yet.";if(Xe(t).length===0)return"Tick at least one speaker."}if(t.start==="page"&&(t.fromPage===void 0||Ze(t,e)===void 0))return"Pick a page to start from.";if(t.start==="map"&&e.mapFloorId===void 0)return e.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(t.start==="shared"){let n=le(t.shared??"");if(!n.ok)return n.error}}function hd(t,e){let n=t.start==="shared"?le(t.shared??""):void 0,i=t.start==="page"?Ze(t,e)?.item:n?.ok===!0?n.share.page:void 0;return i===void 0?[]:Je(i,Ht(t,e,e.devices??[]))}function rh(t,e,n,i){if(qt(t,e)!==void 0)return;let o={page_id:n.toUpperCase(),name:t.name.trim(),device_kind:i},r=xs(t,e);if(r!==void 0)return{...o,...rs(r,t.readyPicks)};if(t.start==="room"){let s=Ht(t,e,e.devices??[]).filter(a=>Ce(a,i)).every(Ye);return{...o,kind:"room",area_id:t.areaId,entity_ids:Qe(t,Ft(e.hass,t.areaId)),live:s}}if(t.start==="music")return{...o,kind:"music",entity_ids:Xe(t)}}function sh(t,e,n,i,o){if(qt(t,e)!==void 0)return;let r=t.name.trim(),s=n.toUpperCase();if(t.start==="map")return{schemaVersion:1,pages:[Do(s,r,e.mapFloorId,void 0,i==="ipad")]};if(t.start==="shared"){let d=le(t.shared??"");return d.ok?{schemaVersion:1,pages:[on(ys(d.share,t.sharedPicks??{},i),s,r)]}:void 0}if(t.start==="page"){let d=Ze(t,e);return{schemaVersion:1,pages:[on(Me(d.item,i),s,r)]}}if(t.start==="room"||t.start==="music"||t.start==="ready"){if(o===void 0)return;let d={states:e.hass?.states??{},...e.hass?.entities===void 0?{}:{entities:e.hass.entities}};return{schemaVersion:1,pages:[Kr(o,d)]}}let a={schemaVersion:1,pages:[fd(s,r,i)]};return t.start==="auto"?Yo(a,s):a}function fd(t,e,n){let i=Ii(t,e);return n==="ipad"?{...i,[vi]:36,...ue}:i}function gd(t,e,n){let i=qt(t,e);if(i!==void 0)return i;let o=t.name.trim(),r=De(t,e,n),s=Ht(t,e,n),a=s.length===0?"on no device yet. Tick a device any time.":s.length===1?`on ${s[0].name}.`:`on ${s.length} devices.`;if(t.start==="room"){let d=Qe(t,Ft(e.hass,t.areaId)).length;return`${o}, ${d} ${d===1?"thing":"things"}, ${a}`}if(t.start==="music"){let d=Xe(t).length;return`${o}, ${d} ${d===1?"speaker":"speakers"}, ${a}`}if(t.start==="shared"){let d=le(t.shared??""),l=d.ok?Qn(d.share,e.hass?.states??{}).tiles:0;return`${o}, ${l} ${l===1?"tile":"tiles"}, ${a}`}if(t.start==="ready")return`${o}, ${r.length>1?"a page for each, ":""}filled from your home, ${a}`;if(t.start==="map")return`${o}, a map page ${a}`;if(r.length>1){let[d,...l]=["watch","iphone","ipad"].filter(c=>r.includes(c)).map(c=>q(c,n));return`${o}, a page for the ${K([d,...l.map(c=>`one for the ${c}`)])}, ${a}`}return`${o}, ${t.start==="auto"?"an auto page":"a page"} ${a}`}var md={empty:"Empty",room:"Room",music:"Music",page:"From a page",auto:xn.kind,map:"Home map",shared:"Paste a page",ready:"Ready-made"};function bs(t,e,n){switch(t){case"empty":return"Add tiles yourself.";case"room":return"Everything in one room, already in place.";case"music":return"What plays, your speakers and search.";case"page":return"A copy of a page's tiles, to change on its own.";case"auto":return xn.note;case"map":return e??(n?"The whole screen is your home's live map.":"On the iPhone the whole page is your home's live map. The watch shows it as one tile.");case"shared":return"A page someone shared with you.";case"ready":return"Filled with your own devices."}}function yd(t){return t==="room"?"home":t==="music"?"music":t==="page"?"duplicate":t==="auto"?"states":t==="map"?"place":t==="shared"?"paste":"grid"}function Ps(t,e,n,i,o,r){return p`<label class="np-check" title=${n}>
    ${Ur(t.icons,t.hass?.states??{},n)}
    <span class="np-check-t"><span class="np-check-n">${i}</span><span class="np-check-k">${lt(x(n))}</span></span>
    <input type="checkbox" .checked=${J(e)} ?disabled=${o} @change=${s=>r(s.target.checked)} />
    <span class="np-check-m" aria-hidden="true">${P("check")}</span>
  </label>`}function ti(t,e,n){return p`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${t}</span>
    <span class="new-step-title">${e}</span>
    <span class="new-step-hint">${n}</span>
  </div>`}function wd(t){return t?p`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:p`<span class="pick-tick off" aria-hidden="true"></span>`}function bd(t,e,n){let i=Zt(e.devices),o=[...i.map(r=>[r,xi(q(r,e.devices))]),["both",i.length>2?"All three":"Both"]];return p`<div class="np-for">
      <div class="np-seg" role="radiogroup" aria-label="What the page is for">${o.map(([r,s])=>p`<button type="button" role="radio"
        class=${t.forKind===r?"on":""} aria-checked=${t.forKind===r?"true":"false"} data-for=${r} ?disabled=${t.busy}
        @click=${()=>n.onFor(r)}>${s}</button>`)}</div>
      ${t.forKind==="both"?p`<p class="np-none">${t.made!==void 0?"This makes the pages that are left":i.length>2?"All three makes three pages":"Both makes two pages"}, one for each. You can change them apart.</p>`:t.forKind==="ipad"?p`<p class="np-none">One page that fills the iPad. iPhone pages stand side by side there.</p>`:g}
    </div>`}function vd(t,e,n,i,o,r){return p`<button type="button" class="np-chip ${t?"on":""}" aria-pressed=${t?"true":"false"} data-owner=${e.ownerId}
    title=${r??g} style=${n===void 0?g:`--c:${n}`} ?disabled=${i} @click=${()=>o(!t)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${e.name}</span>
  </button>`}function kd(t,e,n){let i=t.forKind===void 0?void 0:De(t,e,e.devices),o=(r,s)=>{let a=e.devices.filter(d=>G(d)===r&&(i===void 0||en(d,i)!==void 0));return a.length===0?g:p`<div class="np-group" role="group" aria-label=${s}>
      <span class="np-kind">${P(xe(r))}<span>${s}</span></span>
      <div class="np-chips">${a.map(d=>{let l=e.locked?.(d.ownerId);return vd(t.owners.some(c=>w(c,d.ownerId)),d,e.colorOf?.(d.ownerId),t.busy||l!==void 0,c=>n.onDevice(d.ownerId,c),l)})}</div>
    </div>`};return p`<div class="np-devices">${o("watch","Watches")}${o("iphone",pe("iPhones","Phones"))}${o("ipad","iPads")}</div>`}function xd(t,e,n){let i=cd(e.hass);if(i.length===0)return p`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let o=Ft(e.hass,t.areaId),r=new Set(Qe(t,o)),s=a=>a.map(d=>Ps(e,r.has(d.entityId),d.entityId,d.name,t.busy,l=>n.onEntity(d.entityId,l)));return p`<label class="np-area"><span>Room</span>
      <select ?disabled=${t.busy} @change=${a=>n.onArea(a.target.value)}>
        <option value="" ?selected=${t.areaId===void 0} disabled>Pick a room</option>
        ${i.map(a=>p`<option value=${a.id} ?selected=${a.id===t.areaId}>${a.name}</option>`)}
      </select></label>
    ${t.areaId===void 0?g:p`<div class="np-room">
      ${o.controls.length===0?p`<p class="np-none">Nothing to tap in this room.</p>`:s(o.controls)}
      ${o.more.length===0?g:p`<p class="np-more">More in this room</p>${s(o.more)}`}
    </div>`}`}function $s(t){return t.note?.kind==="err"?"Home Assistant did not say which speakers it has. Press Music to ask again.":"Looking for your speakers\u2026"}function Pd(t,e,n){if(t.speakers===void 0)return p`<p class="np-none" role="status">${$s(t)}</p>`;if(t.speakers.length===0)return p`<p class="np-none">Home Assistant has no speaker yet. Add one there first.</p>`;let i=new Set(Xe(t)),o=i.size>=vs;return p`<div class="np-room">
    ${t.speakers.map(r=>Ps(e,i.has(r.entity_id),r.entity_id,r.name,t.busy||o&&!i.has(r.entity_id),s=>n.onSpeaker(r.entity_id,s)))}
  </div>`}function $d(t,e){return t.deviceKind===void 0||!co(e)?t.name:`${t.name} (${q(t.deviceKind,e)})`}function Sd(t,e,n){return e.pages.length===0?p`<p class="np-none">Your home has no page to start from yet.</p>`:p`<label class="np-area"><span>Page</span>
    <select ?disabled=${t.busy} @change=${i=>n.onFromPage(i.target.value)}>
      <option value="" ?selected=${t.fromPage===void 0} disabled>Pick a page</option>
      ${e.pages.map(i=>p`<option value=${i.id} ?selected=${t.fromPage!==void 0&&w(t.fromPage,i.id)}>${$d(i,e.devices)}</option>`)}
    </select></label>`}function Td(t,e,n,i){let o=t.name===""?t.entityId:`${t.name} (${t.entityId})`;return p`<label class="np-miss" title=${t.entityId}>
    <span class="np-miss-n">${o}</span>
    <select ?disabled=${n.busy} aria-label=${`Use for ${o}`} @change=${r=>i.onSharedPick(t.entityId,r.target.value)}>
      <option value="" ?selected=${e===""}>Leave it (shows as missing)</option>
      ${t.choices.map(r=>p`<option value=${r.entityId} ?selected=${r.entityId===e}>${r.name}</option>`)}
    </select>
  </label>`}function Ld(t,e){let n=le(t.shared??"");return n.ok?De(t,e,e.devices).flatMap(i=>be(Xn(n.share,i).leftOut,i,e.devices)):[]}function Od(t,e,n){let i=t.shared??"",o=i.trim()===""?void 0:le(i),r=e.hass?.states??{},s=o?.ok===!0?Jn(o.share,r):[],a=d=>{let l=d.target,c=l.files?.[0];l.value="",c!==void 0&&c.text().then(u=>n.onShared(u))};return p`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${J(i)} ?disabled=${t.busy} @input=${d=>n.onShared(d.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${t.busy} @change=${a} /></label>
      ${o===void 0?p`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:o.ok?p`<span class="np-none">${[ms(Qn(o.share,r)),...Ld(t,e)].join(" ")}</span>`:p`<span class="np-none np-bad">${o.error}</span>`}
    </div>
    ${s.length===0?g:p`<div class="np-room np-misses">
      ${s.map(d=>Td(d,t.sharedPicks?.[d.entityId]??"",t,n))}
    </div>`}`}function ah(t,e,n){let i=qt(t,e),o=["empty","room","music","page","shared","auto","map"],r=e.devices.length>0,s=De(t,e,e.devices).length,a=s>2?"Make all three pages":s>1?"Make both pages":"Make the page";return p`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>n.onClose()}
    @cancel=${d=>{d.preventDefault(),t.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${d=>{d.preventDefault(),i===void 0&&!t.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="new-head-note">${r?"Name it, tick its devices, pick a start.":"Name it, pick a start."}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${t.busy} @click=${()=>n.onClose()}>${P("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${ti(1,"Name it","The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${J(t.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${t.busy} @input=${d=>n.onName(d.target.value)} />
        </section>
        ${r?p`<section class="new-step np-step-devices">
          ${ti(2,t.forKind===void 0?"Which devices":"What it is for",t.ticksHint??"The devices that show it. Change it any time.")}
          ${t.forKind===void 0?g:bd(t,e,n)}
          ${kd(t,e,n)}
          ${e.waitOuts??g}
        </section>`:g}
        <section class="new-step step-shapes">
          ${ti(r?3:2,"How it starts","Empty, from something you have, or a ready-made page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${o.map(d=>{let l=t.start===d,c=d==="map"&&e.mapFloorId===void 0;return p`<button type="button" class="shape-card np-start ${l?"on":""}" role="radio" aria-checked=${l?"true":"false"}
                data-start=${d} ?disabled=${t.busy||c} title=${bs(d,e.mapRefusal,t.forKind==="ipad")} @click=${()=>n.onStart(d)}>
                ${d==="map"?Eo("ALPHA"):g}
                <span class="shape-arts">${P(yd(d))}</span>
                <span class="shape-card-name">${md[d]}</span>
                <span class="shape-card-note np-start-n">${bs(d,d==="map"?e.mapRefusal:void 0,t.forKind==="ipad")}</span>
                ${wd(l)}
              </button>`})}
          </div>
          ${t.start==="room"?xd(t,e,n):t.start==="music"?Pd(t,e,n):t.start==="page"?Sd(t,e,n):t.start==="shared"?Od(t,e,n):g}
          ${ls({pages:e.ready,on:t.start==="ready"?t.ready:void 0,picks:t.readyPicks,kinds:De(t,e,e.devices),busy:t.busy,icons:e.icons,onPage:n.onReady,onPick:n.onReadyPick,...e.readyPicture===void 0?{}:{picture:e.readyPicture},...e.readyPictureKey===void 0?{}:{pictureKey:e.readyPictureKey}})}
        </section>
        ${hd(t,e).map(d=>p`<p class="lt-line warn" role="status">${d}</p>`)}
        ${t.note===void 0?g:p`<p class="lt-line ${t.note.kind}" role="status">${t.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${gd(t,e,e.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${i!==void 0||t.busy} title=${i??a}>${t.busy?"Making\u2026":a}</button>
      </div>
    </form>
  </dialog>`}function dh(t){let e=t?.querySelector?.(ld);e&&(!e.open&&typeof e.showModal=="function"&&e.showModal(),e.querySelector("input.new-name")?.select())}var lh=E`
  ${Gr}
  ${cs}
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
`;var Ts=3;function Ss(t,e){return Te(t,e)!=="ipad"&&!L(t.item.dynamicConfig)}function Ls(t,e,n){let i=Ke(t,"pages",e);if(i===void 0||!Ss(i,n))return[];let o=Te(i,n);return t.pages.filter(r=>!w(r.id,e)&&Te(r,n)===o&&Ss(r,n))}function Os(t,e={}){let n=36/t.length,i=f=>t.some(y=>w(Ee(y)??"",f)),o=[],r=[],s=[],a={id:"",items:[]};t.forEach((f,y)=>{let b=An(f,"ipad",e);o.push(...b.leftOut);let k=[];for(let R of b.tiles){let v=Wd(R,i)?"joined":_e(a,$(R))!==void 0?"twice":void 0;v!==void 0?o.push({name:Ue(R,e),why:v}):(a={...a,items:[...T(a),R]},k.push(ft(R,i)))}let m=Dd(qe({...f,items:It(k,f,"iphone")}),s);s.push(...ii(m));let C=Id(m,t[0].dress),F=y*n;r.push({...Cd(f),gridCol:F,gridRow:0,colSpan:n,rowSpan:1});for(let[R,v]of Ad(T(C))){let[S,N]=[v.col,v.col+v.colSpan].map(ve=>Math.floor(ve*n/12+.5));r.push({...ut(R),gridCol:F+S,colSpan:N-S,gridRow:v.row+1,rowSpan:v.rowSpan})}}),r.sort((f,y)=>Number(f.gridRow)-Number(y.gridRow)||Number(f.gridCol)-Number(y.gridCol));let{mapPage:d,slideRightAway:l,watchFitToScreen:c,...u}=qe({...t[0],items:[]}),h=e.name?.trim();return{page:he({...u,...h?{name:h}:{},groups:s,items:r,...ue},"ipad"),leftOut:o}}var As=t=>x($(t))==="divider"||Pe(t)?.id==="head";function Ad(t){let e=t.map(n=>[n,{...te(n)}]);for(let[n,i]of e){let o=i.row+i.rowSpan,r=e.map(([,s])=>s).filter(s=>s!==i);if(!(i.rowSpan===1||!As(n)||r.some(s=>s.row<o&&s.row+s.rowSpan>i.row))){for(let s of r)s.row>=o&&(s.row-=i.rowSpan-1);i.rowSpan=1}}return e}function Id(t,e){if(t.dress===e)return t;let n=i=>"dress"in i||As(i)?i:{...i,dress:t.dress||"none"};return{...t,items:T(t).map(n)}}var ii=t=>Array.isArray(t.groups)?t.groups:[];function Dd(t,e){let n=s=>L(s)&&typeof s.id=="string"?s.id:void 0,i=e.map(n),o=ii(t).map(n).filter(s=>s!==void 0&&i.some(a=>a!==void 0&&w(a,s))).map(s=>[s,Ai().toUpperCase()]);if(o.length===0)return t;let r=s=>typeof s=="string"?o.find(([a])=>w(a,s))?.[1]:void 0;return{...t,groups:ii(t).map(s=>r(n(s))===void 0?s:{...s,id:r(n(s))}),items:T(t).map(s=>r(s.groupId)===void 0?s:{...s,groupId:r(s.groupId)})}}function Wd(t,e){let n=$(t),i=x(n)==="page"||x(n)==="show_page"?dt(n):void 0;return i!==void 0&&e(i)}function Cd(t){let e=typeof t.name=="string"&&t.name!==""?t.name:"Page";return{...ro({face:"head",device:"iphone",name:e}),live:{face:"head",set:{count:!1}}}}var Rd=210,Ed="dialog.lib-copy-kind",Is=t=>p`<p class="lt-line warn" role="status">${t}</p>`;function Md(t,e,n,i,o){let r=i.flatMap(s=>s.off?[]:n?.pages.find(a=>w(a.id,s.itemId))?.owners??[]);return Je({...t,items:Ve(t,e)},o.filter(s=>r.some(a=>w(a,s.ownerId))))}var Ds=class{constructor(e,n){this.host=e;this.input=n;e.addController(this)}hostUpdated(){if(this.form===void 0)return;let n=this.host.renderRoot?.querySelector?.(Ed);n&&!n.open&&typeof n.showModal=="function"&&n.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(e,n=Ln(Te(e,this.input().devices),this.input().devices)[0]){if(n===void 0)return;let i=this.input();this.form=Lr(e,n,Dt(n,i.devices,i.locked)),this.from=e,this.look(this.form,i),this.host.requestUpdate()}look(e,n){let i=this.from?.item;if(i===void 0)return;let o=(e.beside??[]).flatMap(a=>{let d=n.library===void 0?void 0:Ke(n.library,"pages",a)?.item;return d===void 0?[]:[d]}),r=this.options(n,e.kind),s=o.length===0?Ge(i,e.kind,r):Os([i,...o],{...r,name:e.joinName??this.prefilledName(e,n)});this.seen={page:s.page,leftOut:be(s.leftOut,e.kind,n.devices)}}prefilledName(e,n){let i=(e.beside??[]).map(o=>(n.library===void 0?void 0:Ke(n.library,"pages",o)?.name)??"");return Ir([e.name,...i])}setBeside(e,n){let i=Ar(e,n);this.look(i,this.input()),this.set(i)}openTiles(e,n,i,o=Ln(n,this.input().devices)[0]){i.length===0||o===void 0||(this.form={what:"tiles",page:e,tileIds:[...i],kind:o,busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let e=this.form;if(e===void 0)return g;let n=this.input(),i=e.what==="page"?`Copy ${e.name} to ${st(q(e.kind,n.devices))}`:`Copy ${this.tilesName(e,n)} to which ${q(e.kind,n.devices)} page?`;return p`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${i} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${i}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${P("close")}</button></div>
        ${e.done!==void 0?this.renderDone(e.done,n):e.what==="page"?this.renderPage(e,n):this.renderTiles(e,n)}
      </div>
    </dialog>`}renderPage(e,n){let i=Dt(e.kind,n.devices,n.locked),o=q(e.kind,n.devices),r=In(e,i,n.admin),s=e.kind==="watch",a=e.kind==="ipad",d=n.library?.pages.some(c=>w(c.id,e.itemId)&&c.deviceKind==="ipad")===!0,l=this.seen===void 0?void 0:n.picture?.(this.seen.page,e.kind,s?132:a?Rd:112);return p`<div class="new-body ck-page ${a?"pad":""}">
        ${l===void 0?g:p`<div class="ck-pic ${s?"watch":""}">${l}</div>`}
        <div class="ck-words">
          ${a?this.renderBeside(e,n):g}
          ${e.beside===void 0?p`<p>You get a new ${o} page with the same tiles, arranged for the ${s?"small":d?"smaller":"bigger"} screen.</p>
              <p>After that they are two pages. A change to one never touches the other.</p>`:p`<p>You get a new ${o} page with ${e.beside.length>1?"the three pages":"both pages"} side by side, each under its name.</p>
              <label class="ck-name"><span>Name</span><input type="text" .value=${J(e.joinName??this.prefilledName(e,n))} maxlength="80" ?disabled=${e.busy}
                @input=${c=>this.set(Dr(e,c.target.value))} /></label>
              <p>After that it is a page of its own. A change to it never touches the others.</p>`}
          ${(this.seen?.leftOut??[]).map(c=>p`<p class="ck-left">${c}</p>`)}
          ${i.length===0?p`<p class="ck-left">Your home has no ${o} that can take it yet. The copy waits in your pages.</p>`:p`<div class="ck-devs" role="group" aria-label="Show it on">${bn(i.map(c=>({ownerId:c.ownerId,name:c.name,kind:c.kind,color:n.colorOf?.(c.ownerId),on:e.owners.some(u=>w(u,c.ownerId)),title:`Show the copy on ${c.name}`,busy:e.busy}))).map(c=>vn(c,(u,h)=>this.set(Or(e,i,u,h))))}</div>`}
          ${this.pageOff(e,n).map(Is)}
          ${e.note===void 0?g:p`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${r??g}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${e.busy||r!==void 0||n.store===void 0}
          title=${r??"Make the copy"} @click=${()=>{this.makePage(e)}}>${e.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}renderBeside(e,n){let i=n.library===void 0?[]:Ls(n.library,e.itemId,n.devices);if(i.length===0)return g;let o=e.beside,r=(d,l,c)=>p`<button type="button" role="radio" class=${d?"on":""}
      aria-checked=${d?"true":"false"} ?disabled=${e.busy} @click=${()=>{d||this.setBeside(e,c)}}>${l}</button>`,s=(o?.length??0)>=Ts-1,a=bn(i.map(d=>{let l=o?.some(c=>w(c,d.id))===!0;return{ownerId:d.id,name:d.name,kind:"iphone",color:void 0,on:l,busy:e.busy,title:l?`Take ${d.name} away`:`Put ${d.name} beside it`,...s&&!l?{stuck:"Three pages fill the screen."}:{}}}));return p`<div class="ck-ways" role="radiogroup" aria-label="How it fills the iPad">
        ${r(o===void 0,"Fill the screen",void 0)}${r(o!==void 0,"Beside other pages",[])}</div>
      ${o===void 0?g:p`<div class="ck-devs ck-beside" role="group" aria-label="Beside it">${a.map(d=>vn(d,(l,c)=>this.setBeside(e,c?[...o,l]:o.filter(u=>!w(u,l)))))}</div>`}`}pageOff(e,n){return this.seen===void 0?[]:Je(this.seen.page,n.devices.filter(i=>e.owners.some(o=>w(o,i.ownerId))))}async makePage(e){let n=this.input();if(n.store===void 0||e.busy)return;let i={...e,busy:!0};this.set(i);let o=await Wr(n.store,e,n.devices,n.admin,this.prefilledName(e,n)),r=this.pageOff(e,n);this.form===i&&this.set(o.done===void 0?o:{...o,done:{...o.done,leftOut:[...o.done.leftOut,...r]}})}renderTiles(e,n){let i=q(e.kind,n.devices),o=Ve(e.page,e.tileIds),{leftOut:r}=Ge({...e.page,id:"",items:o},e.kind,this.options(n,e.kind)),s=r.length===o.length,a=n.library===void 0||s?[]:Cr(n.library,e.kind,o,n.devices);return p`<div class="new-body">
        ${be(r,e.kind,n.devices).map(d=>p`<p class="ck-left">${d}</p>`)}
        ${s?g:a.length===0?p`<p class="ck-left">Your home has no ${i} page these can go on yet. Make one with New page, or copy the whole page.</p>`:p`<div class="ck-list">${a.map(d=>p`<button type="button" class="ck-to" ?disabled=${d.off||e.busy} @click=${()=>{this.makeTiles(e,d.itemId)}}>
              ${P(xe(e.kind))}<span>${d.name}</span><small>${d.where}</small></button>`)}</div>
            ${Md(e.page,e.tileIds,n.library,a,n.devices).map(Is)}`}
        ${e.note===void 0?g:p`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
      </div>`}async makeTiles(e,n){let i=this.input();if(i.store===void 0||e.busy)return;let{note:o,...r}=e,s={...r,busy:!0};this.set(s);let a=await Rr(i.store,e.page,e.tileIds,n,e.kind,this.options(i,e.kind));this.form===s&&this.set(a.ok?{...r,done:{itemId:n,said:Mr(a,this.tilesName(e,i)),leftOut:be(a.leftOut,e.kind,i.devices)}}:{...r,note:{kind:"err",text:`Not copied. ${a.text}`}})}renderDone(e,n){return p`<div class="new-body ck-done" role="status">
        <p>${e.said}</p>
        ${e.leftOut.map(i=>p`<p class="ck-left">${i}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),n.onOpen(e.itemId)}}>Open it</button>
      </div>`}tilesName(e,n){return Er(Ve(e.page,e.tileIds),this.options(n,e.kind))}options(e,n){return{...e.library===void 0?{}:{hasPage:Nr(e.library,n)},...e.nameOf===void 0?{}:{nameOf:e.nameOf}}}set(e){this.form=e,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},Rh=E`
  dialog.lib-new.lib-copy-kind { width: min(520px, calc(100vw - 32px)); }
  .lib-copy-kind .lib-new-form { width: 100%; }
  .lib-copy-kind p { margin: 0; font-size: 13.5px; font-weight: 400; line-height: 1.45; }
  .lib-copy-kind p.ck-left { color: var(--wa-muted); font-size: 12.5px; }
  .lib-new .new-body.ck-page { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 18px; }
  /* An iPad's picture is as wide as the dialog, so the words are under it. */
  .lib-new .new-body.ck-page.pad { grid-template-columns: minmax(0, 1fr); }
  .ck-page.pad .ck-pic { justify-content: center; }
  .ck-ways { display: flex; gap: 2px; padding: 3px; border-radius: 11px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
  .ck-ways button {
    flex: 1; min-height: 32px; padding: 4px 12px; border: 0; border-radius: 8px; background: transparent; color: var(--wa-muted);
    font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  }
  .ck-ways button:hover:not(:disabled) { color: var(--wa-ink); }
  .ck-ways button.on { background: var(--wa-card); color: var(--wa-ink); font-weight: 600; box-shadow: 0 1px 3px rgb(0 0 0 / .22), inset 0 0 0 1px var(--wa-line); }
  .ck-ways button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ck-ways button:disabled { cursor: default; }
  .ck-name { display: flex; align-items: center; gap: 10px; font-size: 13.5px; font-weight: 600; }
  .ck-name input {
    flex: 1; min-width: 0; min-height: 36px; box-sizing: border-box; padding: 6px 11px; border: 1px solid var(--wa-line-strong); border-radius: 9px;
    background: var(--wa-field); color: var(--wa-ink); font: inherit; font-weight: 500;
  }
  .ck-name input:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ck-beside { max-height: 132px; overflow-y: auto; padding: 1px; }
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
`;var et=236,oi=86,Rs={topCenter:-90,topRight:-45,rightCenter:0,bottomRight:45,bottomCenter:90,bottomLeft:135,leftCenter:180,topLeft:-135},jt=["topCenter","topRight","rightCenter","bottomRight","bottomCenter","bottomLeft","leftCenter","topLeft"];function Nd(t,e){if(Math.hypot(t,e)<44)return;let n=Math.atan2(e,t)*180/Math.PI,i,o=1/0;for(let[r,s]of Object.entries(Rs)){let a=Math.abs((n-s+540)%360-180);a<o&&(o=a,i=r)}return i}function _d(t,e){let n=[];for(let i of e){let o=t===void 0?void 0:fo(t,i)?.menus?.entity,r=t===void 0?void 0:un(t,o),s=n.find(a=>a.menuId===void 0?r===void 0:r!==void 0&&w(a.menuId,r.id));s!==void 0?s.owners.push(i):n.push({menuId:r?.id,name:r?.name??"The app's own menu",owners:[i]})}return n}function Es(t){let e=Fe(t);return fn(e)===void 0?"all":e}function Kd(t){return`${fn(Es(t))?.label??"All"} menu`}function Fd(t){return Fe(t)!==""}function ri(t,e,n){if(!we(e).includes(n))return xt(t,n);let i={list:"entity",entityId:n};return gn(t,i,structuredClone(He(e,i)))}function Ws(t,e){if(we(t).includes(e))return t;let n=structuredClone(yn(t,Fe(e)));return n.length===0?So(t,e):gn(t,{list:"entity",entityId:e},n)}function tt(t,e,n){let i=r=>we(r).includes(n);if(i(t)!==i(e))return!1;if(!i(t))return!0;let o={list:"entity",entityId:n};return JSON.stringify(He(t,o))===JSON.stringify(He(e,o))}function zt(t){return t.length<=1?t[0]??"":`${t.slice(0,-1).join(", ")} and ${t[t.length-1]}`}var si=class t{constructor(){this.held=new Map;this.pending=new Map;this.reading=new Set;this.listeners=new Set;this.saving=!1;this.made=new Map;this.waiting=[];this.making=!1}listen(e){return this.listeners.add(e),()=>this.listeners.delete(e)}changed(){this.making||(this.waiting=this.waiting.filter(e=>!e()));for(let e of[...this.listeners])e()}get dirty(){return this.pending.size>0}static keyOf(e){return e.menuId===void 0?`app:${e.owners.map(n=>n.toUpperCase()).join(",")}`:e.menuId.toUpperCase()}get waits(){return this.making}heldDocument(e){return this.held.get(e.toUpperCase())?.document}documentOf(e){let n=this.pending.get(t.keyOf(e));return n!==void 0?n.document:e.menuId===void 0?hn():this.heldDocument(e.menuId)}follow(e,n,i,o){let r=n.toUpperCase(),s=this.held.get(r);s!==void 0&&(i===void 0||s.revision>=i)||this.pending.has(r)||this.saving||this.reading.has(r)||(this.reading.add(r),gt(e,"menus",n).then(a=>{this.held.set(r,{revision:a.revision,document:a.document}),this.changed()},a=>o(ne(a))).finally(()=>this.reading.delete(r)))}ownElsewhere(e,n,i){let o=this.documentOf(n);if(o===void 0)return[];let r=t.keyOf(n);return e.filter(s=>{if(t.keyOf(s)===r)return!1;let a=this.documentOf(s);return a!==void 0&&we(a).includes(i)&&!tt(a,o,i)})}editEvery(e,n,i,o,r=!1,s){if(this.making)return!1;let a=e.map(h=>this.documentOf(h)),d=e.findIndex(h=>t.keyOf(h)===t.keyOf(n));if(d<0||a.some(h=>h===void 0))return!1;let l=r?new Set:new Set(this.ownElsewhere(e,n,i).map(h=>t.keyOf(h))),c=o(a[d]),u=[];return e.forEach((h,f)=>{if(l.has(t.keyOf(h)))return;let y=a[f],b=f===d?c:ri(y,c,i);f!==d&&tt(y,b,i)||this.put(h,i,y,b)&&u.push({set:h,before:y,after:b})}),u.length===0?!1:(this.noteStep(i,u,s),this.changed(),!0)}endRun(){this.run=void 0}noteStep(e,n,i){let o=i===void 0?void 0:`${e}|${i}|${n.map(s=>t.keyOf(s.set)).join("|")}`;if(o!==void 0&&this.run?.key===o){this.run.parts.forEach((s,a)=>{s.after=n[a].after});return}this.run=o===void 0?void 0:{key:o,parts:n};let r=s=>()=>{this.run=void 0;for(let a of n)this.waiting.push(()=>this.restore(a.set,e,a[s]));this.changed()};this.onStep?.({back:r("before"),again:r("after")})}restore(e,n,i){let o=e.menuId===void 0?this.made.get(t.keyOf(e)):void 0,r=o===void 0?e:{...e,menuId:o},s=this.documentOf(r);return s===void 0?!1:(tt(s,i,n)||this.put(r,n,s,ri(s,i,n)),!0)}put(e,n,i,o){if(o===i)return!1;let r=t.keyOf(e);e.menuId===void 0&&this.made.delete(r);let s=this.pending.get(r),a=s?.base??(e.menuId===void 0?void 0:this.held.get(r)?.revision);if(e.menuId!==void 0&&a===void 0)return!1;let d=new Set(s?.entities??[]);d.add(n);let l=e.menuId===void 0?hn():this.held.get(r).document;return!this.saving&&[...d].every(c=>tt(o,l,c))?(this.pending.delete(r),!0):(this.pending.set(r,{menuId:e.menuId,owners:[...e.owners],document:o,base:a,entities:d}),!0)}discard(){return this.saving||this.pending.size===0?!1:(this.pending.clear(),this.run=void 0,this.waiting=[],this.changed(),!0)}async save(e,n){if(this.saving||this.pending.size===0)return;this.saving=!0,this.changed();let i=[];try{for(let[o,r]of[...this.pending]){this.making=r.menuId===void 0;let s=r.menuId===void 0?await this.makeMenu(e,n,o,r):await this.saveMenu(e,n,o,r);this.making=!1;let a=this.pending.get(o);if(s!==void 0)i.push(s);else if(a===r)this.pending.delete(o);else if(a!==void 0){let d=this.held.get(o);d!==void 0&&this.pending.set(o,{...a,base:d.revision,document:Cs(d.document,a.document,a.entities)})}}}finally{this.making=!1,this.saving=!1,this.changed()}return i.length===0?void 0:`The quick menu was not saved. ${i.join(" ")}`}async saveMenu(e,n,i,o){let r=o.menuId,s=o.document,a=o.base;for(let d=0;d<2;d++)try{let l=await n.saveItem("menus",r,a,To(s));this.held.set(i,{revision:l.revision,document:s});return}catch(l){if(d>0||mt(l)!=="conflict")return ne(l);try{let c=await gt(e,"menus",r);s=Cs(c.document,o.document,o.entities),a=c.revision,this.held.set(i,{revision:c.revision,document:c.document})}catch(c){return ne(c)}}}async makeMenu(e,n,i,o){let[r,...s]=o.owners;if(r===void 0)return;let a=await n.createMenu("entity","Entity quick menu",dr("entity",o.document),r);if(!a.ok)return a.text;this.made.set(i,a.reply.id),await gt(e,"menus",a.reply.id).then(d=>{this.held.set(a.reply.id.toUpperCase(),{revision:d.revision,document:d.document})},()=>{});for(let d of s){let l=await n.pickMenu(d,"entity",a.reply.id);if(!l.ok)return l.text}}};function Cs(t,e,n){return[...n].reduce((i,o)=>ri(i,e,o),t)}var I=new si,W=class extends li{constructor(){super(...arguments);this.entityId="";this.owners=[];this.devices=[];this.device="";this.targets=yo;this.catalogKnown=!1;this.statusPagesKnown=!1;this.httpLibrary=void 0;this.dragged=!1;this.uiState=new Map;this.symbols=new Wo(()=>this.requestUpdate())}connectedCallback(){super.connectedCallback(),this.unlisten=I.listen(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this.unlisten?.(),this.unlisten=void 0}willUpdate(n){n.has("entityId")&&n.get("entityId")!==void 0&&(this.selected=void 0,this.note=void 0)}updated(){let n=this.hass;if(n!==void 0)for(let i of this.sets()){if(i.menuId===void 0)continue;let o=this.library===void 0?void 0:un(this.library,i.menuId)?.revision;I.follow(n,i.menuId,o,r=>{this.note=r})}}sets(){return _d(this.library,this.owners)}shownSet(){let n=this.sets(),i=r=>{let s=I.documentOf(r);return s!==void 0&&we(s).includes(this.entityId)},o=n.find(r=>r.owners.some(s=>w(s,this.device)));return o!==void 0&&i(o)?o:n.find(i)??o??n[0]}documentOf(n){return I.documentOf(n)}edit(n,i,o=!1,r){return this.note=void 0,I.editEvery(this.sets(),n,this.entityId,i,o,r)}viewHost(n,i){let o=this.hass,r=this.icons;if(!(o===void 0||r===void 0))return{hass:o,icons:r,symbols:this.symbols,document:i,targets:this.targets,catalogKnown:this.catalogKnown,...this.httpLibrary===void 0?{}:{httpLibrary:this.httpLibrary},statusPagesKnown:this.statusPagesKnown,get busy(){return I.waits},uiState:this.uiState,screen:{width:205,height:251},scale:1,switcherPages:[],edit:(s,a)=>this.edit(n,s,!1,a),endCoalesce:()=>I.endRun(),requestUpdate:()=>this.requestUpdate()}}render(){let n=this.entityId;if(!Fd(n)||this.hass===void 0)return g;let i=this.sets();if(i.length===0)return p`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;let o=this.shownSet()??i[0],r=this.documentOf(o),s=Kd(n);if(r===void 0||i.some(v=>I.documentOf(v)===void 0))return p`<p class="qm-line">Reading the menu…</p>`;let a=we(r).includes(n),d={list:"entity",entityId:n},l=a?He(r,d):yn(r,Fe(n)),c=Mo("Which menu",a?"own":"type",[["type",s],["own","Its own menu"]],v=>{v==="own"?this.edit(o,S=>Ws(S,n)):this.edit(o,S=>xt(S,n)),this.selected=void 0}),u=this.viewHost(o,r),h=a&&this.selected!==void 0?l.find(v=>w(ie(v),this.selected)):void 0,f=i.filter(v=>tt(I.documentOf(v),r,n)),y=vt(f.flatMap(v=>v.owners),this.devices),b=this.entityName(),k=I.ownElsewhere(i,o,n),m=vt(k.flatMap(v=>v.owners),this.devices),C=m.length===1,F=i.filter(v=>!f.includes(v)&&!k.includes(v)),R=vt(F.flatMap(v=>v.owners),this.devices);return p`
      <div class="qm-mode">${c}</div>
      <div class="qm-grid ${a?"own":"type"}">
        ${this.renderRing(o,r,l,a)}
        ${this.renderList(o,r,l,a)}
      </div>
      ${a?p`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${h!==void 0&&u!==void 0?this.renderSlotCard(u,o,d,h):g}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${b}${y.length===0?"":p`, on ${zt(y)}`}.</p>
          <button type="button" class="pe-btn" @click=${()=>{this.edit(o,v=>xt(v,n)),this.selected=void 0}}>
            ${P("undo")}<span>Back to the ${s.toLowerCase()}</span></button>
        </div>
        ${F.length===0?g:p`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${R.length===0?"Some devices":zt(R)} still ${R.length===1?"uses":"use"} the ${s.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,v=>v)}>
            ${P("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(o,k,m,C)}`:p`
        <p class="qm-line">${Es(n)==="all"?"This tile uses the All menu":`Every ${s.replace(/ menu$/,"").toLowerCase()} uses the ${s.toLowerCase()}`}.${i.length===1?p` It is part of ${o.name}${y.length===0?"":p`, on ${zt(y)}`}.`:g}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,v=>Ws(v,n))}>
            ${P("plus")}<span>Give it its own menu</span></button>
          ${o.menuId===void 0||i.length>1?g:p`<button type="button" class="pe-btn"
            @click=${()=>{gr(void 0,fr("menus",o.menuId))}}>
            ${P("radial")}<span>Edit the ${s.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(o,k,m,C)}`}
      ${this.note===void 0?g:p`<p class="qm-line warn" role="alert">${this.note}</p>`}`}renderElsewhere(n,i,o,r){if(i.length===0)return g;let s=o.length===0?"Some devices have their":`${zt(o)} ${r?"has its":"have their"}`;return p`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${s} own menu for this. Your edits leave ${r?"it as it is":"them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${()=>this.edit(n,a=>a,!0)}>
        ${P("duplicate")}<span>${r?"Make it the same too":"Make them the same too"}</span></button>
    </div>`}entityName(){let n=this.hass?.states[this.entityId]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:this.entityId}slotName(n,i){let o=this.hass===void 0?void 0:{hass:this.hass,targets:this.targets,document:n};return o===void 0?"":At(o,i)}pick(n,i,o,r){if(!i)return;if(r!==void 0){let a=ie(r);this.selected=w(a,this.selected)?void 0:a;return}let s;this.edit(n,a=>{let d=wo(a,{list:"entity",entityId:this.entityId},{position:o,targets:this.targets});return s=d.id,d.document}),s!==void 0&&(this.selected=s,this.actionsOpen=s)}move(n,i,o){this.edit(n,r=>vo(r,{list:"entity",entityId:this.entityId},i,o))}onDotDown(n,i){if(n.button!==0)return;let o=n.currentTarget.closest(".qm-ring");o!==null&&(this.press={id:i,pointerId:n.pointerId,x:n.clientX,y:n.clientY,ring:o},n.currentTarget.setPointerCapture(n.pointerId))}onDotMove(n){let i=this.press;if(i===void 0||i.pointerId!==n.pointerId||this.drag===void 0&&Math.hypot(n.clientX-i.x,n.clientY-i.y)<5)return;let o=i.ring.getBoundingClientRect(),r=n.clientX-o.left,s=n.clientY-o.top;this.drag={id:i.id,x:r,y:s,to:Nd(r-et/2,s-et/2)}}onDotUp(n,i){let o=this.press;if(o===void 0||o.pointerId!==n.pointerId)return;let r=this.drag;this.press=void 0,this.drag=void 0,r!==void 0&&(this.dragged=!0,r.to!==void 0&&(this.move(i,r.id,r.to),this.selected=r.id))}onDotCancel(){this.press=void 0,this.drag=void 0}onDotKey(n,i,o){let r=n.key==="ArrowRight"||n.key==="ArrowDown"?1:n.key==="ArrowLeft"||n.key==="ArrowUp"?-1:0;if(r===0||typeof o.position!="string")return;n.preventDefault();let s=jt.indexOf(o.position);s<0||this.move(i,ie(o),jt[(s+r+jt.length)%jt.length])}renderRing(n,i,o,r){let s=this.icons,a=et/2,d=r?this.drag:void 0,l=u=>{let h=(Rs[u]??0)*Math.PI/180;return{x:a+oi*Math.cos(h),y:a+oi*Math.sin(h)}},c=mn().map(u=>({position:u,slot:o.find(h=>h.position===u)}));return p`<div class="qm-ring ${d===void 0?"":"dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${et} ${et}`} aria-hidden="true"><circle cx=${a} cy=${a} r=${oi}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${d?.to===void 0?g:p`<span class="qm-drop" style=${`left:${l(d.to).x}px;top:${l(d.to).y}px`} aria-hidden="true"></span>`}
      ${Pt(c,u=>u.slot===void 0?`free:${u.position}`:`slot:${ie(u.slot)}`,({position:u,slot:h})=>{let{x:f,y}=l(u),b=kt(u).toLowerCase();if(h===void 0)return r?p`<button type="button" class="qm-dot free" style=${`left:${f}px;top:${y}px`}
              title=${`Add a slot at ${b}`} aria-label=${`Add a slot at ${b}`}
              @click=${()=>this.pick(n,r,u,void 0)}>${P("plus")}</button>`:p`<span class="qm-dot empty" style=${`left:${f}px;top:${y}px`} aria-hidden="true"></span>`;let k=Ot(h),m=ie(h),C=r&&w(m,this.selected),F=this.slotName(i,h),R=s===void 0?g:Pn({icons:s},k.icon,18,k.color);if(!r)return p`<span class="qm-dot ro" style=${`left:${f}px;top:${y}px;--c:${k.color}`} title=${`${F}, ${b}`}>${R}</span>`;let v=d!==void 0&&w(d.id,m),S=v?{x:d.x,y:d.y}:{x:f,y};return p`<button type="button" class="qm-dot ${C?"on":""} ${v?"held":""} ${h.isVisible===!1?"off":""}"
            style=${`left:${S.x}px;top:${S.y}px;--c:${k.color}`}
            title=${`${F}, ${b}. Drag to move it.`} aria-label=${`${F}, ${b}. The arrow keys move it.`} aria-pressed=${C?"true":"false"}
            @pointerdown=${N=>this.onDotDown(N,m)} @pointermove=${N=>this.onDotMove(N)}
            @pointerup=${N=>this.onDotUp(N,n)} @pointercancel=${()=>this.onDotCancel()}
            @keydown=${N=>this.onDotKey(N,n,h)}
            @click=${()=>{if(this.dragged){this.dragged=!1;return}this.pick(n,r,u,h)}}>${R}</button>`})}
    </div>`}renderList(n,i,o,r){let s=mn().flatMap(a=>{let d=o.find(l=>l.position===a);return d===void 0?[]:[{position:a,slot:d}]});return p`<ul class="qm-list">
      ${s.map(({position:a,slot:d})=>{let l=kt(a),c=l.charAt(0)+l.slice(1).toLowerCase(),u=Ot(d),h=r&&w(ie(d),this.selected),f=p`<i class="qm-c" style=${`--c:${u.color}`}></i><b>${this.slotName(i,d)}</b><small>${c}${d.isVisible===!1?", hidden":""}</small>`;return p`<li>${r?p`<button type="button" class="qm-row ${h?"on":""} ${d.isVisible===!1?"off":""}" aria-pressed=${h?"true":"false"} @click=${()=>this.pick(n,r,a,d)}>${f}</button>`:p`<div class="qm-row ro">${f}</div>`}</li>`})}
      ${s.length===0?p`<li class="qm-line">${r?"No slots yet. Click a + on the ring to add one.":"This menu is empty."}</li>`:g}
    </ul>`}renderSlotCard(n,i,o,r){let s=ie(r),a=Ot(r),d=or(r),l=mo(r),c=r.isVisible!==!1,u=typeof r.position=="string"?kt(r.position):"",h=sr(n,o,r),f=w(this.actionsOpen,s)||!h.known,y=this.icons===void 0?g:Pn({icons:this.icons},a.icon,16,a.color),b=rr(n,o,r),k=b.flatMap(m=>m.tiles).find(m=>m.raw===l)?.label??go(l);return p`<div class="qs" aria-label=${`Slot: ${At(n,r)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${a.color}`}>${y}</span>
        <span class="qs-title"><b>${At(n,r)}</b><small>${u.charAt(0)+u.slice(1).toLowerCase()}${c?"":", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${c?"":"off"}" aria-pressed=${c?"false":"true"}
          title=${c?"Shown on the watch. Click to hide it.":"Hidden on the watch. Click to show it."}
          aria-label=${c?"Hide on the watch":"Show on the watch"}
          @click=${()=>this.edit(i,m=>ko(m,o,s,!c))}>${P(c?"show":"hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${()=>{this.edit(i,m=>bo(m,o,s)),this.selected=void 0}}>${P("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${f?p`${h.known?g:p`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${nr(n.icons,l,b,m=>{this.edit(i,C=>$o(C,o,s,m,n.targets)),this.actionsOpen=void 0})}
            <button type="button" class="qs-change" @click=${()=>{this.actionsOpen=void 0}}>Done</button>`:p`<button type="button" class="qs-action" aria-expanded="false" @click=${()=>{this.actionsOpen=s}}>
              <span class="qs-glyph sm" style=${`--c:${a.color}`}>${y}</span><b>${k}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${h.fields}</div>
      </div>
      ${h.voice===void 0?g:p`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${h.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${Ho({icons:n.icons,symbols:n.symbols},typeof r.icon=="string"?r.icon:"",m=>this.edit(i,C=>xo(C,o,s,m)),`qm:icon:${s}`,{plainNames:!0,tint:typeof r.color=="string"?r.color:d?.color})}</div>
          <div class="ts-no-alpha ts-stack">${No("Color",typeof r.color=="string"?r.color:void 0,m=>{m!==void 0&&this.edit(i,C=>Po(C,o,s,m))},!1,d?.color)}</div>
        </div>
      </div>
    </div>`}static{this.styles=[to,eo,ar,ir,E`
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
  `]}};M([H({attribute:!1})],W.prototype,"hass",2),M([H({attribute:!1})],W.prototype,"icons",2),M([H({attribute:!1})],W.prototype,"entityId",2),M([H({attribute:!1})],W.prototype,"library",2),M([H({attribute:!1})],W.prototype,"store",2),M([H({attribute:!1})],W.prototype,"owners",2),M([H({attribute:!1})],W.prototype,"devices",2),M([H({attribute:!1})],W.prototype,"device",2),M([H({attribute:!1})],W.prototype,"targets",2),M([H({attribute:!1})],W.prototype,"catalogKnown",2),M([H({attribute:!1})],W.prototype,"statusPagesKnown",2),M([H({attribute:!1})],W.prototype,"httpLibrary",2),M([We()],W.prototype,"note",2),M([We()],W.prototype,"selected",2),M([We()],W.prototype,"actionsOpen",2),M([We()],W.prototype,"drag",2);customElements.get("wa-tile-quick-menu")||customElements.define("wa-tile-quick-menu",W);var Ms=[2e3,5e3,1e4,2e4,3e4],Hd={set:(t,e)=>setTimeout(t,e),clear:t=>clearTimeout(t)},nt=class{constructor(e,n=Hd){this.target=e;this.clock=n;this.at="saved";this.misses=0}get state(){return this.at}get onItsWay(){return this.at==="soon"||this.at==="editing"||this.at==="saving"}changed(){if(this.running===void 0){if(!this.target.dirty()){this.stop(),this.misses=0,this.go("saved");return}this.at!=="offline"&&this.go("soon"),this.later(1e3)}}wake(){this.running!==void 0||this.at!=="offline"&&this.at!=="trouble"||(this.misses=0,this.later(0))}async now(){for(let e=0;e<3;e++)if(this.running!==void 0)await this.running;else if(this.target.dirty()){if(await this.send()!=="saved")return!1}else return this.changed(),!0;return!this.target.dirty()}stop(){this.timer!==void 0&&this.clock.clear(this.timer),this.timer=void 0}later(e){this.stop(),this.timer=this.clock.set(()=>{this.timer=void 0,this.due()},e)}due(){if(this.running===void 0){if(!this.target.dirty()){this.changed();return}if(this.hold?.()===!0){this.go("editing"),this.later(400);return}if(this.ask?.()===!0){this.go("asking");return}this.send()}}send(){this.stop();let e,n=new Promise(i=>{e=i});return this.running=n,this.go("saving"),this.target.send().catch(()=>"trouble").then(i=>{this.running=void 0,this.ended(i),e(i)}),n}ended(e){if(e==="saved"){this.misses=0,this.at="saved",this.target.dirty()?this.changed():this.onState?.();return}if(!this.target.dirty()){this.changed();return}e!=="refused"&&(this.later(Ms[Math.min(this.misses,Ms.length-1)]),this.misses++),this.go(e)}go(e){e!==this.at&&(this.at=e,this.onState?.())}};var qd=5e3,jd=new Set(["unavailable","conflict","timeout","unknown_command","unknown_error","home_assistant_error","busy","unknown"]);function Ks(t){return t.ok?"saved":t.code==="offline"?"offline":jd.has(t.code??"unknown")?"trouble":"refused"}function ot(t){return t.connection.connected===!1}var zd="No connection to Home Assistant.",ai=class{constructor(e,n,i){this.key=e;this.draft=n;this.env=i;this.auto=new nt({dirty:()=>Oe(this.key)===this.draft&&this.draft.dirty,send:()=>this.send()}),n.listen(()=>this.auto.changed()),n.dirty&&this.auto.changed()}flush(){if(this.draft.saving)return this.auto.now();if(!(!this.draft.dirty||this.auto.state==="refused"||ot(this.env.hass)))return this.auto.now()}async send(){let{hass:e,store:n,item:i,kind:o}=this.env,r;if(ot(e))r={ok:!1,revision:this.draft.revision,merged:!1,code:"offline",message:zd};else{let s=hr(e,n,i);r=await cr(this.draft,{prepare:Jo(()=>this.draft.base,()=>this.env.hass.states),...s,fetch:async()=>{let a=await s.fetch(),d=Pi(a.document);return d===void 0?a:{...a,document:pt(d,o)}}})}return this.last=r,this.onEnd?.(r),Ks(r)}},Ut=new WeakMap,ce,Gt,j=new nt({dirty:()=>I.dirty,send:async()=>ce===void 0?"trouble":ot(ce.hass)?"offline":(Gt=await I.save(ce.hass,ce.store),Gt===void 0?"saved":ot(ce.hass)?"offline":"trouble")}),Ns=new Set;var it;function vf(){for(let[,t]of $n())if(t.dirty&&!t.saving&&Ut.get(t)?.auto.onItsWay!==!0)return!0;return I.dirty&&!I.saving&&!j.onItsWay}function rt(){it?.writeTyped();let t=[];for(let[,e]of $n()){let n=Ut.get(e),i=n===void 0?e.saveDone:n.flush();i!==void 0&&t.push(i)}return I.dirty&&(ce===void 0||!ot(ce.hass))&&t.push(j.now()),t.length===0?void 0:Ud(Promise.allSettled(t))}function Ud(t){return Promise.race([t,new Promise(e=>{setTimeout(e,qd)})])}typeof window<"u"&&(window.document?.addEventListener?.("visibilitychange",()=>{window.document.visibilityState==="hidden"&&rt()}),window.addEventListener("beforeunload",t=>{it?.writeTyped(),!(!ur()&&!I.dirty)&&(rt(),t.preventDefault(),t.returnValue="")}));var Gd=new Set(["text","search","url","email","password","number","tel",""]);function Vd(t){let e=t?.activeElement??null;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;if(e==null)return!1;let n=e.tagName.toUpperCase();return n==="TEXTAREA"||n==="INPUT"&&Gd.has(e.type)||e.isContentEditable}var Bd=["refused","asking","offline","trouble","saving","editing","soon","saved"],_s=class{constructor(e){this.host=e;this.said=new Set}follow(){let{draft:e,hass:n,item:i,recordKey:o}=this.host;if(this.stopMenus===void 0&&this.host.isConnected&&(it=this,this.stopMenus=I.listen(()=>j.changed()),I.onStep=a=>this.host.draft?.aside(a),j.hold=()=>this.holding(),j.onState=()=>this.menusMoved()),n!==void 0&&this.host.lib.store!==void 0&&(ce={hass:n,store:this.host.lib.store}),e===void 0||n===void 0||i===void 0||o===void 0){this.leavePage();return}let r={hass:n,store:this.host.lib.store,item:i,kind:this.host.previewKind};e.device=Y(r.kind);let s=Ut.get(e);s===void 0&&(s=new ai(o,e,r),Ut.set(e,s)),s.env=r,s!==this.page&&(this.leavePage(),this.said.clear(),this.page=s,s.auto.hold=()=>this.holding(),s.auto.ask=()=>this.mustAsk()&&this.ask(),s.auto.onState=()=>{s.auto.state==="saved"&&this.unsay(),this.host.requestUpdate()},s.onEnd=a=>this.ended(a))}detach(){this.writeTyped(),it===this&&(it=void 0),this.leavePage(),this.after=void 0,this.stopMenus?.(),this.stopMenus!==void 0&&(I.onStep=void 0),this.stopMenus=void 0,j.hold=void 0,j.onState=void 0}writeTyped(){this.host.writeTypedName()}leavePage(){let e=this.page;this.page=void 0,e!==void 0&&(e.auto.hold=void 0,e.auto.ask=void 0,e.auto.onState=void 0,e.onEnd=void 0,e.auto.state==="asking"&&e.auto.changed())}holding(){let{draft:e,gesture:n,scrub:i,selectedTileId:o}=this.host;return n!==void 0||i.active||e?.inRun===!0&&Vd(this.host.renderRoot)?!0:o!==void 0&&this.speakerWarning()?.tiles.some(r=>fe(r.tile.id,o))===!0}get state(){let e=this.page?.auto.state??"saved",n=this.host.nameTyped?"editing":"saved";return Bd.find(i=>i===e||i===j.state||i===n)??"saved"}get words(){let e=this.page?.last,n=this.state==="refused"&&e!==void 0?an(e,this.host.previewKind)?.text:void 0;return Bi(this.state,n)}speakerWarning(){let{draft:e,recordKey:n}=this.host;if(!(e?.dirty!==!0||n===void 0||Ns.has(n)))return Bo(e.document,this.host.context.voiceDefaults,e.base)}mustAsk(){return this.speakerWarning()!==void 0}ask(){return this.host.saveAsk=!0,this.host.requestUpdate(),!0}answered(e){let n=this.host.recordKey;n!==void 0&&Ns.add(n),this.host.saveAsk=!1;let i=this.after;this.after=void 0,e&&(i===void 0?this.now(!0):this.go(i))}async now(e=!1){if(this.follow(),this.host.writeTypedName(),this.host.gesture!==void 0)return;if(!e&&this.mustAsk()){this.ask();return}this.said.clear();let n=this.page,i=n!==void 0&&(this.host.draft?.dirty===!0||this.host.draft?.saving===!0);return n!==void 0&&i&&await n.auto.now(),I.dirty&&await j.now(),i?n.last:void 0}go(e){if(this.follow(),this.host.writeTypedName(),this.mustAsk()){this.after=e,this.ask();return}let n=rt();n===void 0?e():n.then(e,e)}wake(){this.page?.auto.wake(),j.wake()}menusMoved(){this.host.requestUpdate(),j.state==="trouble"&&Gt!==void 0?this.say({kind:"warn",text:Gt}):j.state==="saved"&&!I.dirty&&this.host.note===void 0&&this.say({kind:"ok",text:"The quick menu is saved. It reaches its devices the next time they check."})}ended(e){let n=this.host.draft;e.ok&&this.unsay(),this.host.pageSaved(e);let i=this.news(),o=Yd(e)?void 0:an(e,this.host.previewKind);o!==void 0&&e.code==="unauthorized"&&(o={...o,action:this.copyAction}),i!==void 0&&this.say(i),o!==void 0&&!(i!==void 0&&o.kind==="ok")&&this.say(i===void 0?o:{...i,kind:o.kind,text:`${i.text} ${o.text}`}),n!==void 0&&this.host.requestUpdate()}unsay(){this.mine!==void 0&&this.host.note===this.mine&&this.mine.kind==="err"&&(this.host.note=void 0)}get copyAction(){return{label:"Make a copy",run:()=>{this.host.note=void 0,this.host.openCopy()}}}notYours(){let e=Vi(this.host.previewKind);this.said.has(e)||this.host.note!==void 0||this.say({kind:"warn",text:e,action:this.copyAction})}say(e){e.action===void 0&&this.said.has(e.text)||(this.said.add(e.text),this.mine=e,this.host.note=e)}cameIn(e){let n=this.news();n!==void 0?this.say(n):e&&this.say({kind:"ok",text:"Changes made somewhere else came in. Yours are kept."})}news(){let e=this.host.draft;if(e===void 0)return;let n=e.takeMergeNews(),i=Yi(n,o=>this.nameOf(o));if(i!==void 0)return n.clashes.length===0?{kind:"warn",text:i}:{kind:"warn",text:i,action:{label:"Use theirs",run:()=>this.useTheirs(n.clashes)}}}nameOf(e){let n=Re(this.host.draft?.document??{schemaVersion:1,pages:[]}),i=n.flatMap(r=>T(r)).find(r=>L(r)&&r.id===e),o=i===void 0?"":ct(i,this.host.hass?.states,n);return o===""?"A tile":o}useTheirs(e){let n=this.host.draft;if(n===void 0)return;n.endCoalesce();let i=lr(n.document,Gi(n.document,e),n.device);this.host.note=this.host.edit(i)?this.undoable("Theirs is used now."):{kind:"ok",text:"That was changed again meanwhile."}}putBack(){this.host.across("putBack",()=>{this.host.draft?.putBack()===!0&&(this.host.note=this.undoable("Back to how it was when you opened it."),this.host.requestUpdate())})}undoable(e){return{kind:"ok",text:e,action:{label:"Undo",run:()=>{this.host.note=void 0,this.host.undo()}}}}};function Yd(t){return t.ok?t.alreadySaved===!0:Ks(t)!=="refused"}var V={title:"Earlier versions",hint:"How this page was before each time it was changed",none:"No earlier versions yet. They appear here after you change the page.",use:"Use this version",back:"The page is back to how it was.",unsaved:"Your last change is not saved yet. Try again when it is.",gone:"This version is not kept any more."};function Fs(t,e=Date.now(),n){let i=new Date(t*1e3),o=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),r=Math.round((o(new Date(e))-o(i))/864e5),s=i.getFullYear()===new Date(e).getFullYear();return`Before ${r===0?"today":r===1?"yesterday":i.toLocaleDateString(n,{month:"short",day:"numeric",...s?{}:{year:"numeric"}})}, ${i.toLocaleTimeString(n,{hour:"numeric",minute:"2-digit"}).replace(/\s/g,"\xA0")}`}function Hs(t){return t===null||t===""?"Changed in Home Assistant":`Changed on ${t}`}var Jd="dialog.lib-versions",Us={watch:[112,136],iphone:[84,176],ipad:[172,124]},Qd={watch:[220,268],iphone:[188,380],ipad:[440,310]},Xd=3,qs=class{constructor(e,n){this.host=e;this.input=n;e.addController(this)}hostUpdated(){if(this.at===void 0)return;let n=this.host.renderRoot?.querySelector?.(Jd);n&&!n.open&&typeof n.showModal=="function"&&n.showModal(),this.focusNext!==void 0&&(n?.querySelector(this.focusNext)?.focus(),this.focusNext=void 0)}hostDisconnected(){this.at=void 0}get open(){return this.at!==void 0}async openPage(e){let n={page:e,pages:new Map,busy:!1};if(this.set(n),!await zs(e.id))return this.fail(n,V.unsaved);let{hass:i}=this.input();if(i!==void 0)try{let{versions:o}=await Ji(i,e.id);if(this.at?.page!==e)return;this.set({...this.at,versions:o}),await Promise.all(o.map(r=>this.read(i,e,r.id)))}catch(o){this.fail(n,ne(o))}}async read(e,n,i){let o=null;try{let r=await Qi(e,n.id,i);o=js(r.page,n.kind).pages[0]??null}catch{}this.at?.page===n&&this.set({...this.at,pages:new Map(this.at.pages).set(i,o)})}fail(e,n){this.at?.page===e.page&&this.set({...this.at,busy:!1,problem:n})}close(){this.at===void 0||this.at.busy||(this.at=void 0,this.host.requestUpdate())}show(e){let n=this.at;if(n===void 0||n.busy)return;this.focusNext=e!==void 0?".pv-use":n.large===void 0?void 0:`[data-version="${n.large}"]`;let{large:i,problem:o,...r}=n;this.set(e===void 0?r:{...r,large:e})}async use(){let e=this.at,{store:n}=this.input();if(e===void 0||e.busy||e.large===void 0||n===void 0)return;let{problem:i,...o}=e;this.set({...o,busy:!0});let{page:r,large:s}=e,a=await this.goBack(n,r,s);if(typeof a=="string")return this.fail(e,a);this.at=void 0,this.host.requestUpdate();let{undo:d}=a;if(d===null)return Oo(V.back);Lo({text:V.back,undo:async()=>{if(!await zs(r.id))return wn(V.unsaved);let l=await this.goBack(n,r,d);return typeof l=="string"?wn(l):void 0}})}async goBack(e,n,i){let o=Sn({kind:"pages",id:n.id}),r=Oe(o)?.base,s=await e.restorePage(n.id,i);if(!s.ok)return s.code==="not_found"?V.gone:s.text;let a=js(s.reply.page,n.kind),d=pr(o,a,s.reply.revision,r);return this.input().wentBack?.(n.id,a,s.reply.revision),d!==void 0&&Oe(o)?.apply(d),this.host.requestUpdate(),s.reply}render(){let e=this.at;if(e===void 0)return g;let{title:n}=V,i=e.versions?.find(o=>o.id===e.large);return p`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${n} of ${e.page.name}`} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),i===void 0?this.close():this.show(void 0)}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${n}</h2><span class="pv-name">${e.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${P("close")}</button></div>
        ${i===void 0?this.renderList(e):this.renderLarge(e,i)}
      </div>
    </dialog>`}renderList(e){let{versions:n}=e,i=Zd(e.page.kind);return e.problem!==void 0&&n===void 0?p`<div class="new-body pv-body pv-empty"><p role="alert">${e.problem}</p></div>`:n?.length===0?p`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${P("undo")}</span><p>${V.none}</p></div>`:p`<div class="new-body pv-body" aria-busy=${n===void 0?"true":"false"}>
      <p class="pv-hint">${V.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${i}>${n===void 0?Array.from({length:Xd},()=>p`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`):Pt(n,o=>o.id,o=>{let r=e.pages.get(o.id);return p`<button type="button" class="pv-card" data-version=${o.id} ?disabled=${r===null} title=${r===null?V.gone:g} @click=${()=>this.show(o.id)}>
            <span class="pv-pic ${r===void 0?"waiting":""}" aria-hidden="true">${r===void 0?g:r===null?P("close"):this.picture(e,r,Us)}</span>
            <span class="pv-when">${Fs(o.until)}</span><span class="pv-by">${Hs(o.by)}</span>
          </button>`})}</div>
    </div>`}renderLarge(e,n){let i=e.pages.get(n.id);return p`<div class="new-body pv-body pv-one">
        <span class="pv-large">${i==null?g:this.picture(e,i,Qd)}</span>
        <div class="pv-words">
          <h3>${Fs(n.until)}</h3>
          <p>${Hs(n.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${e.problem===void 0?g:p`<p class="lt-line err" role="alert">${e.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${e.busy} @click=${()=>this.show(void 0)}>${P("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${e.busy||!i} @click=${()=>{this.use()}}>${e.busy?"Putting it back\u2026":V.use}</button>
      </div>`}picture(e,n,i){let{kind:o}=e.page,r=this.input().picture(n,o,...i[o]);return p`<span class="pv-screen ${o}">${r}</span>`}set(e){this.at=e,this.host.requestUpdate()}shut(){this.at!==void 0&&(this.at=void 0,this.host.requestUpdate())}};function Zd(t){return`--pv-h:${Us[t][1]}px`}function js(t,e){return pt({schemaVersion:1,pages:[t]},e)}async function zs(t){let e=()=>Oe(Sn({kind:"pages",id:t}))?.dirty===!0;return e()&&await rt(),!e()}var Rf=E`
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
`;var el="dialog.lib-share-page";function tl(t,e){try{let n=URL.createObjectURL(new Blob([t],{type:"application/json"})),i=document.createElement("a");return i.href=n,i.download=e,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e4),!0}catch{return!1}}function Hf(t,e){let n=async r=>{let s=r.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),a=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(t.text),a=!0}catch{}if(!a&&s){s.focus(),s.select(),s.setSelectionRange(0,s.value.length);try{a=document.execCommand("copy")}catch{a=!1}}a||(a=await mr(t.text)),e.onSaid(a?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},i=()=>{let r=tl(t.text,t.fileName);e.onSaid(r?{kind:"ok",text:`Saved as ${t.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},o=t.entities===1?"1 entity":`${t.entities} entities`;return p`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>e.onClose()}
    @cancel=${r=>{r.preventDefault(),e.onClose()}}>
    <div class="lib-new-form">
      <div class="new-head">
        <h2>Share ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" @click=${()=>e.onClose()}>${P("close")}</button>
      </div>
      <div class="new-body">
        <p class="sp-lead">Send this text or file to the other person. In Pages they pick New page, then Paste a page.</p>
        <textarea class="sp-text" readonly spellcheck="false" aria-label="Shared page text" .value=${t.text}
          @focus=${r=>r.target.select()}></textarea>
        <p class="sp-note">It has the page's tiles and the ids and names of its ${o}. It has no states, no photos and nothing else from your home.</p>
        ${t.said===void 0?g:p`<p class="lt-line ${t.said.kind==="ok"?"ok":"err"}" role="status">${t.said.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${i}>${P("download")} Download</button>
        <button type="button" class="lib-new-btn primary" @click=${r=>{n(r)}}>Copy text</button>
      </div>
    </div>
  </dialog>`}function qf(t){let e=t?.querySelector?.(el);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var jf=E`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var nl="These become two pages. A change to one never reaches the other.",eg="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",il="dialog.lib-copy";function tg(t,e){let n=e.filter(i=>t.some(o=>w(o,i.ownerId)));return[...n.filter(i=>i.kind==="watch"),...n.filter(i=>i.kind==="iphone")]}function ol(t){return`${t} (copy)`}function ng(t,e,n,i=[],o=!1){let r=n.filter(s=>i.some(a=>w(a,s.ownerId))).map(s=>s.ownerId);return{itemId:t,name:e,owners:r,busy:!1,copyName:ol(e),...o?{others:o}:{}}}function ig(t,e,n,i){let o=i?e.filter(a=>w(a.ownerId,n)||t.owners.some(d=>w(d,a.ownerId))).map(a=>a.ownerId):t.owners.filter(a=>!w(a,n)),{note:r,...s}=t;return{...s,owners:o}}function Vs(t,e){if(t.owners.length===0)return"Tick the devices that get the copy.";if(t.others!==!0&&e.length>0&&e.every(n=>t.owners.some(i=>w(i,n.ownerId))))return`Leave ${t.name} on at least one device. To change it everywhere, just edit it.`;if(t.copyName.trim()==="")return"Give the copy a name."}function Gs(t,e){return(t??[]).map(n=>{let i=e.find(o=>w(o.ownerId,n.owner_id))?.name;return i===void 0?n.what:`${i}: ${n.what}`})}function rl(t,e){return`${t.name} is on ${K(t.devices)} now. ${e} stays on the other devices.`}async function og(t,e,n,i){let o=Vs(e,n);if(o!==void 0)return{...e,note:{kind:"warn",text:o}};let r=e.copyName.trim(),s=await t.forkPage(e.itemId,e.owners,r);if(!s.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${s.text}`}};let a=s.reply,{note:d,...l}=e;return{...l,busy:!1,done:{itemId:a.item_id,name:r,devices:n.filter(c=>e.owners.some(u=>w(u,c.ownerId))).map(c=>c.name),rewritten:Gs(a.rewritten,i),kept:Gs(a.kept,i)}}}function sl(t,e,n){let i=(o,r)=>{let s=e.filter(a=>G(a)===o);return s.length===0?g:p`<div class="lib-copy-group" role="group" aria-label=${r}>
      <span class="lib-copy-kind">${P(xe(o))}<span>${r}</span></span>
      ${s.map(a=>{let d=t.owners.some(l=>w(l,a.ownerId));return p`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${J(d)} ?disabled=${t.busy}
            @change=${l=>n.onTick(a.ownerId,l.target.checked)} />
          <span>${a.name}</span>
        </label>`})}
    </div>`};return p`${i("watch","Watches")}${i("iphone",pe("iPhones","Phones"))}${i("ipad","iPads")}`}function rg(t,e,n){let i=t.done,o=Vs(t,e);return p`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>n.onClose()}
    @cancel=${r=>{r.preventDefault(),t.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${r=>{r.preventDefault(),i===void 0&&o===void 0&&!t.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>Make a copy of ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>n.onClose()}>${P("close")}</button>
      </div>
      ${i===void 0?p`<div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">For which devices?</span>
            <span class="new-step-hint">They get the copy. The others keep ${t.name}.</span></div>
          ${sl(t,e,n)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${J(t.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${t.busy} @input=${r=>n.onName(r.target.value)} />
        </section>
        <p class="lib-copy-warn">${nl} Anything on those devices that opened ${t.name} (menu slots, complications, page links) opens the copy.</p>
        ${t.note===void 0?g:p`<p class="lt-line ${t.note.kind}" role="status">${t.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${o??`${t.copyName.trim()}, for ${t.owners.length===1?"1 device":`${t.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${o!==void 0||t.busy}
          title=${o??"Make the copy"}>${t.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:p`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${rl(i,t.name)}</p>
        ${i.rewritten.length===0?p`<p class="lib-copy-none">Nothing on those devices opened ${t.name}, so nothing else changed.</p>`:p`<p class="lib-copy-lead">Now open the copy:</p><ul class="lib-copy-list">${i.rewritten.map(r=>p`<li>${r}</li>`)}</ul>`}
        ${i.kept.length===0?g:p`<p class="lib-copy-lead">Still open ${t.name}, because another device shares the page they sit on:</p>
          <ul class="lib-copy-list">${i.kept.map(r=>p`<li>${r}</li>`)}</ul>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        ${n.onOpen===void 0?g:p`<button type="button" class="lib-new-btn lib-copy-open" @click=${()=>n.onOpen?.(i.itemId)}>Open the copy</button>`}
        <button type="button" class="lib-new-btn primary lib-copy-done-btn" @click=${()=>n.onClose()}>Done</button>
      </div>`}
    </form>
  </dialog>`}var sg=E`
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
`;function ag(t){let e=t?.querySelector?.(il);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}export{Ln as a,Dl as b,Wl as c,Ve as d,ca as e,Cr as f,Er as g,Kt as h,bu as i,vu as j,ku as k,xu as l,Pu as m,$u as n,Ur as o,Gr as p,Kl as q,Fl as r,Kr as s,fa as t,Yl as u,Ae as v,wa as w,Jl as x,Cn as y,ba as z,va as A,Ql as B,se as C,ee as D,Fr as E,qr as F,ka as G,xa as H,Xl as I,Zl as J,Pa as K,ec as L,tc as M,$a as N,Sa as O,nc as P,Ie as Q,ic as R,Dn as S,oc as T,xc as U,Vr as V,Ia as W,Pc as X,$c as Y,Sc as Z,Tc as _,Lc as $,Oc as aa,Ac as ba,Ic as ca,Dc as da,Wc as ea,Cc as fa,Rc as ga,Ec as ha,Mc as ia,Nc as ja,_c as ka,Kc as la,Fc as ma,Hc as na,qc as oa,jc as pa,zc as qa,Uc as ra,Gc as sa,Vc as ta,Bc as ua,Yc as va,Jc as wa,Qc as xa,Ea as ya,cp as za,pp as Aa,up as Ba,Na as Ca,hp as Da,fp as Ea,Rt as Fa,gp as Ga,Et as Ha,ja as Ia,jn as Ja,Ep as Ka,Mp as La,Ga as Ma,es as Na,Va as Oa,Qp as Pa,Xp as Qa,os as Ra,rs as Sa,Qa as Ta,Zp as Ua,Za as Va,gs as Wa,pu as Xa,uu as Ya,le as Za,Jn as _a,hu as $a,Vu as ab,Bu as bb,cd as cb,Ft as db,Yu as eb,Ju as fb,Qu as gb,Xu as hb,pd as ib,Zu as jb,eh as kb,th as lb,nh as mb,ih as nb,De as ob,oh as pb,qt as qb,rh as rb,sh as sb,fd as tb,ah as ub,dh as vb,lh as wb,Is as xb,Md as yb,Ds as zb,Rh as Ab,Fd as Bb,I as Cb,vf as Db,rt as Eb,_s as Fb,V as Gb,qs as Hb,Rf as Ib,Hf as Jb,qf as Kb,jf as Lb,eg as Mb,tg as Nb,ng as Ob,ig as Pb,og as Qb,rg as Rb,sg as Sb,ag as Tb};
