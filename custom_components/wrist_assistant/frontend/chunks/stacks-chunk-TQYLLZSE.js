import{v as nr}from"./stacks-chunk-PW6OS75K.js";import{a as ir,c as or,d as Te,h as rr,j as ar,k as yn}from"./stacks-chunk-TOOEOTMC.js";import{Aa as Qo,Ha as mn,Ia as Pt,Ja as Xo,La as $t,bb as Zo,cb as er,db as tr,w as Yo,za as Jo}from"./stacks-chunk-2QX2MZWE.js";import{a as Mo,b as vt,n as xt,o as Ne,q as Ko}from"./stacks-chunk-IFF5XKAT.js";import{D as cr}from"./stacks-chunk-TU6TYW6V.js";import{r as wn,u as sr}from"./stacks-chunk-N3WNEXP6.js";import{e as un,g as hn}from"./stacks-chunk-DAF2RC3A.js";import{Ia as Oo,Ja as Io,Na as Wo,Qa as Co,Ra as Do,Sa as Ro,T as Lo,Wa as Eo,X as Ao,a as wt,i as To}from"./stacks-chunk-LL7S4IRV.js";import{B as Se,Be as Ho,Cj as ae,E as bt,Fi as zo,Fj as Uo,Hj as X,Ij as Go,Jj as Vo,T as kt,U as No,X as _o,gi as qo,pk as Bo,qe as fn,vi as gn,wi as jo,ye as Fo,z as re}from"./stacks-chunk-D526IZKY.js";import{Ia as dr,_a as lr}from"./stacks-chunk-L76INQ25.js";import{d as So}from"./stacks-chunk-SQZN77VF.js";import{a as Po,b as $o}from"./stacks-chunk-VTCRHEGI.js";import{a as Ji}from"./stacks-chunk-H5FS5NGW.js";import{d as ko,e as xo,q as pn}from"./stacks-chunk-DWEG7RQW.js";import{$ as ye,A as dn,C as ln,D as mt,K as uo,L as ho,M as fo,N as go,R as mo,S as yo,T as wo,aa as cn,b as an,ba as bo,ca as yt,h as lo,ia as vo,j as co,l as po,n as Ee,t as sn,y as Me,z as oe}from"./stacks-chunk-DGSRAEZ4.js";import{k as Bi}from"./stacks-chunk-HNECMPN2.js";import{Bb as ft,Cb as tn,Db as nn,Eb as Qi,Fb as Xi,Gb as Zi,Ib as on,Jb as eo,Kb as to,Ob as De,d as Pe,lb as en,mb as W,yb as ut,zb as ht}from"./stacks-chunk-KAYQMVJC.js";import{a as Q,j as Yi}from"./stacks-chunk-NRNTLCOA.js";import{b as F,c as Ae}from"./stacks-chunk-VXSFNIAQ.js";import{Nh as x,hg as ct,mg as zi,ng as Ui,pf as oi,qf as ri,wg as ie,xg as pt,zg as Gi}from"./stacks-chunk-F52G3WFH.js";import{$ as Re,X as w,aa as oo,ca as ro,da as ao,fa as $e,ha as rn,ma as so,wa as gt}from"./stacks-chunk-4DR7XXHY.js";import{d as H,e as no,f as io,g as _}from"./stacks-chunk-BQUMHSGM.js";import{$c as qi,D as ai,I as qt,J as si,K as di,Ka as jt,L as li,M as ci,Pc as Fi,Zc as Hi,_c as Zt,ad as ji,c as Ht,ga as pi,m as pe}from"./stacks-chunk-CP6AKZ5W.js";import{b as Vi}from"./stacks-chunk-NGV2FYV3.js";import{b as R,f as p,g as Y,h as ni,i as g,l as ii}from"./stacks-chunk-HLU4S7DW.js";import{Bd as me,Cd as Mi,Od as Ni,Pd as _i,Rd as lt,Sd as Ki,bd as Ti,c as Pi,cd as j,d as fe,dd as ne,gd as Li,h as $i,id as Ai,jd as dt,kd as Oi,md as Ii,nd as Wi,od as Ci,qd as Di,sd as Jt,td as Ri,ud as Qt,v as Si,vd as Xt,wd as Ei,x as st,xd as ke,y as Yt,yd as xe,zd as ge}from"./stacks-chunk-VYZ5PINQ.js";import{G as L,H as yi,I as Ie,J as S,K as We,L as nt,S as $,T as P,U as it,V as Bt,Y as wi,a as zt,b as ue,d as ui,da as ot,e as hi,ea as bi,g as Oe,ga as vi,h as U,i as Ut,j as Gt,ja as rt,k as J,l as fi,m as Vt,ma as ki,n as gi,na as xi,oa as te,p as he,q as tt,r as ve,sa as Ce,t as mi,ta as at}from"./stacks-chunk-F2ZBQNWQ.js";import{a as E}from"./stacks-chunk-U7P7X4RS.js";var pr={36:[[12,24],[18],[12],[24]],24:[[12]]},Ha={24:2/3,36:1/2},qa=4,Ke=t=>t.row+t.rowSpan;function ja(t,e,n){return new Set((pr[n-e]??[]).flat().filter(i=>t.every(o=>o.col>=e+i||o.col+o.colSpan<=e+i)))}function za(t,e,n){let i=pr[n-e]??[],o=[],r=0;for(let s of[...t].sort((d,l)=>d.row-l.row||d.col-l.col))o.length>0&&s.row<r?o.at(-1).push(s):o.push([s]),r=Math.max(r,Ke(s));let a=[];for(let s of o){let d=ja(s,e,n),l=a.at(-1),c=new Set([...l?.cuts??[]].filter(u=>d.has(u)));l!==void 0&&i.some(u=>u.every(f=>c.has(f)))?(l.cuts=c,l.tiles.push(...s)):a.push({cuts:d,tiles:[...s]})}return a.map(s=>({way:i.find(d=>d.every(l=>s.cuts.has(l)))??[],tiles:s.tiles}))}function Ua(t,e,n){let i=new Map,o=0;for(let r of[...new Set(t.flatMap(a=>[a.row,Ke(a)]))].sort((a,s)=>a-s)){let a=t.filter(s=>Ke(s)===r).map(s=>i.get(s.row)+1);o=Math.max(Math.round((r-e)*n),o,...a),i.set(r,o)}return i}function ur(t){let e=new Array(t.length),n=(o,r,a,s)=>{let d=Math.min(...o.map(h=>h.row)),l=Math.max(...o.map(Ke))-d,c=12/(a-r),u=l<=qa?1:Ha[a-r]??1,f=Ua(o,d,u);for(let h of o){let y=Math.min(Math.round((h.col-r)*c),11),b=Math.round((h.col-r+h.colSpan)*c),v=f.get(h.row),m=f.get(Ke(h));e[h.at]={col:y,row:s+v,colSpan:Math.min(Math.max(b-y,1),12-y),rowSpan:m-v}}return s+f.get(d+l)},i=(o,r,a,s)=>{let d=s;for(let{way:l,tiles:c}of za(o,r,a)){if(l.length===0){d=n(c,r,a,d);continue}let u=[r,...l.map(f=>r+f),a];for(let f=1;f<u.length;f++){let h=u[f-1],y=u[f],b=c.filter(v=>h<=v.col&&v.col<y);b.length>0&&(d=y-h>18?i(b,h,y,d):n(b,h,y,d))}}return d};return i(t.map((o,r)=>({...o,at:r})),0,36,0),e}var hr=5;function Ga(t){let{homeMapLive:e,...n}=t;if(!L(n.live)||n.live.face!=="roompane")return n;let i=L(n.live.set)?n.live.set.area:void 0;return{...n,live:{face:"room",...i?{set:{area:i}}:{}},rowSpan:Math.min(typeof n.rowSpan=="number"?n.rowSpan:hr,hr)}}function fr(t){let e=S(t).map(Ga),n=ur(e.map(te)),i=e.map((d,l)=>{let{col:c,row:u,colSpan:f,rowSpan:h}=n[l];return{...d,gridCol:c,gridRow:u,colSpan:f,rowSpan:h}}),{fitToScreen:o,tileGap:r,...a}=he(t,"iphone"),s=r===void 0||r===ue.tileGap?{}:{tileGap:r};return{...a,...s,items:i}}function gr(t){let e=S(t),n=t.mapPage===!0?e.map((i,o)=>o===0?{...i,gridCol:0,gridRow:0,colSpan:36,rowSpan:Po}:i):$o(e);return he({...t,...ue,items:n},"ipad")}var Z=12;function vn(t,e){return e.some(n=>Oe(n,t))?zt.filter(n=>n!==t&&e.some(i=>U(i)===n)):[]}function wl(t,e){return zt.filter(n=>n!==e&&t.pages.some(i=>ro(i,n)))}function bl(t,e){return`Copy to my ${H(t,e)}`}function Va(t){let e=n=>/ on this one$/.test(n)?"joined":/ on this page already$/.test(n)?"twice":/\bpage\b/.test(n)?"page":"tile";return t.map(({name:n,reason:i})=>({name:n,why:e(i)}))}function we(t,e,n){let i=H(e,n),o=(r,a,s)=>{let d=t.filter(l=>l.why===r).map(l=>l.name);return d.length===0?[]:[`Left out: ${_(d)}. ${d.length===1?a:s}`]};return[...o("tile",`The ${i} cannot show it.`,`The ${i} cannot show them.`),...o("page",`The ${i} does not have the page it opens.`,`The ${i} does not have the pages they open.`),...o("joined","The page it opens is on the new one.","The pages they open are on the new one."),...o("twice","The new page has it once.","The new page has them once.")]}var kn=new Set(["divider","spacer","designer"]),wr=new Set(["divider","designer"]);function bn(t,e,n,i){if(kn.has(P($(t))))return!0;let o=typeof t.tileControl=="string"?t.tileControl:void 0,r=me(t),a=s=>Mo({...o===void 0?{}:{control:o},...s===void 0?{}:{live:s}},J(e),n,i);return r.length===0?a():r.every(s=>a(s.id))}function Ba(t,e,n,i){if(kn.has(P($(t))))return{colSpan:e,rowSpan:n};let o=Math.max(e,2),r=Math.max(n,2),a=me(t);if(bn(t,i,o,r))return{colSpan:o,rowSpan:r};let s=a.length===0?5:Math.max(...a.flatMap(l=>l.size[J(i)].least.map(([,c])=>c))),d;for(let l=o;l<=Z;l++)for(let c=r;c<=Math.max(r,s);c++)bn(t,i,l,c)&&(d===void 0||l*c<d.colSpan*d.rowSpan)&&(d={colSpan:l,rowSpan:c});return d??{colSpan:o,rowSpan:r}}function mr(t,e){return t.row<e.row+e.rowSpan&&e.row<t.row+t.rowSpan&&t.col<e.col+e.colSpan&&e.col<t.col+t.colSpan}function Ya(t,e,n){let i={...te(t)},o=xt(t,e),r=Ba(o,i.colSpan,i.rowSpan,n),a={...i,...r,col:Math.max(0,Math.min(i.col,Z-r.colSpan))};return{tile:t,is:P($(t)),was:i,size:r,place:a,works:()=>bn(o,n,a.colSpan,a.rowSpan)}}var ee=t=>t.row+t.rowSpan;function St(t,e,n){let i=t.map(s=>Ya(s,e,n)).sort((s,d)=>s.was.row-d.was.row||s.was.col-d.was.col),o=S(e).map(s=>({...te(s)})),r=t.some(s=>me(xt(s,e)).length>0),a=0;for(let[s,d]of r?Ja(o):[[0,1/0]]){let l=u=>u.row>=s&&u.row<d,c=i.filter(u=>l(u.was));if(c.length!==0){Qa(c,o.filter(l),r);for(let u of c)u.place.row+=a;a=Math.max(...c.map(u=>ee(u.place)))}}return i.sort((s,d)=>s.place.row-d.place.row||s.place.col-d.place.col).map(({place:s,tile:d})=>({...d,gridCol:s.col,gridRow:s.row,colSpan:s.colSpan,rowSpan:s.rowSpan}))}function Ja(t){let e=[];for(let n of[...t].sort((i,o)=>i.row-o.row)){let i=e.at(-1);i!==void 0&&n.row<i[1]?i[1]=Math.max(i[1],ee(n)):e.push([n.row,ee(n)])}return e}function Qa(t,e,n){let i=[];for(let{place:d}of t){for(;;){let l=i.filter(c=>mr(c,d));if(l.length===0)break;d.row=Math.min(...l.map(ee))}i.push(d)}let o=t.every(d=>d.place.row===d.was.row);Za(i);let r=e.length>t.length,a=t.some(({was:d,size:l})=>d.colSpan!==l.colSpan||d.rowSpan!==l.rowSpan);if(!n||!(r||a)||o&&!r&&!yr(e))return;let s=Math.max(...i.map(ee));for(let{place:d,is:l}of t)if(!wr.has(l))for(;ee(d)<s&&!i.some(c=>c!==d&&mr(c,{...d,rowSpan:d.rowSpan+1}));)d.rowSpan++;(!yr(i)||!t.every(d=>d.works()))&&Xa(t)}function Xa(t){let e=o=>o.reduce((r,a)=>r+a.place.colSpan,0),n=[];for(let o of t){Object.assign(o.place,o.size,o.is==="divider"?{colSpan:Z}:{});let r=n.at(-1);r!==void 0&&e(r)+o.place.colSpan<=Z?r.push(o):n.push([o])}let i=0;for(let o of n){let r=o.filter(d=>!wr.has(d.is));for(let d=r.length===0?0:Z-e(o);d>0;d--)r.reduce((l,c)=>c.place.colSpan<l.place.colSpan?c:l).place.colSpan++;let a=Math.max(...o.map(d=>d.place.rowSpan));for(let d=0;d<Z;d++){for(let l of r)l.place.rowSpan=a+d;if(r.every(l=>l.works()))break}let s=0;for(let{place:d}of o)d.row=i,d.col=s,s+=d.colSpan;i=Math.max(...o.map(d=>ee(d.place)))}}function Za(t){let e=new Set(t.flatMap(i=>Array.from({length:i.rowSpan},(o,r)=>i.row+r))),n=new Map([...e].sort((i,o)=>i-o).map((i,o)=>[i,o]));for(let i of t)i.row=n.get(i.row)}function yr(t){if(t.length===0)return!1;let e=new Set;for(let n of t)for(let i=n.row;i<ee(n);i++)for(let o=n.col;o<Math.min(n.col+n.colSpan,Z);o++)e.add(i*Z+o);return e.size===Z*(Math.max(...t.map(ee))-Math.min(...t.map(n=>n.row)))}function br(t,e,n,i){if(!wi(t,J(e)))return"tile";let o=$(t),r=P(o)==="page"||P(o)==="show_page"?it(o):void 0;if(!(r===void 0||i!==void 0&&w(r,i)))return n.hasPage?.(r)===!1?"page":void 0}function vr(t,e,n){return lt(t,i=>e.hasPage?.(i)===!1&&!(n!==void 0&&w(i,n)))}function Fe(t,e){let n=(e.nameOf??(i=>rt(i)))(t).trim();return n===""?ot(P($(t))):n}function xn(t,e,n={}){let i=[],o=[];for(let r of S(t)){let a=br(r,e,n,We(t));a===void 0?o.push(vr(r,n,We(t))):i.push({name:Fe(r,n),why:a})}return{tiles:o,leftOut:i}}function He(t,e,n={}){if(!Array.isArray(t.items))return{page:he(t,e),leftOut:[]};let i=gi(t)?fr(t):void 0,o=i===void 0?t:{...i,items:St(S(i),i,"iphone")},{tiles:r,leftOut:a}=xn(o,e,n),s={...o,items:St(r,o,e)};return{page:e==="ipad"?gr(s):s,leftOut:a}}function Tt(t,e,n){return e.filter(i=>Oe(i,t)&&n?.(i.ownerId)!==!0)}function kr(t,e,n){return{what:"page",itemId:t.id,name:t.name,kind:e,owners:n.slice(0,1).map(i=>i.ownerId),busy:!1}}function xr(t,e,n,i){let{note:o,...r}=t;return{...r,owners:e.filter(a=>w(a.ownerId,n)?i:t.owners.some(s=>w(s,a.ownerId))).map(a=>a.ownerId)}}function Pr(t,e){let{note:n,beside:i,...o}=t;return{...o,...e===void 0?{}:{beside:e}}}function $r(t){return _(t.map(e=>e.trim()).filter(e=>e!=="")).slice(0,80).trim()}function Sr(t,e){let{note:n,...i}=t;return{...i,joinName:e}}function Pn(t,e,n){if(t.beside?.length===0)return"Pick a page to put beside it.";if(t.beside!==void 0&&t.joinName?.trim()==="")return"Give the page a name.";if(!(t.owners.length>0||n))return e.length===0?"Only a Home Assistant administrator can make a page no device has.":"Tick a device for the copy."}async function Tr(t,e,n,i,o){let r=Pn(e,Tt(e.kind,n),i);if(r!==void 0)return{...e,busy:!1,note:{kind:"warn",text:r}};let a=e.beside===void 0?void 0:e.joinName?.trim()??o,s=await t.copyToKind(e.itemId,e.kind,{ownerIds:e.owners,...e.beside===void 0?{}:{withItemIds:e.beside},...a?{name:a}:{}});if(!s.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${s.text}`}};let{note:d,...l}=e,c=n.filter(h=>e.owners.some(y=>w(y,h.ownerId))).map(h=>h.name),u=H(e.kind,n),f=c.length===0?", on no device yet":`, on ${_(c)}`;return{...l,busy:!1,done:{itemId:s.reply.id,said:e.beside===void 0?`${e.name} is now ${tt(u)} page too${f}.`:a?`${a} is a new ${u} page, with the ${e.beside.length===1?"two":"three"} pages side by side${f}.`:`${e.name} and ${e.beside.length===1?"the other page":"the two others"} are side by side on a new ${u} page${f}.`,leftOut:we(Va(s.reply.left_out??[]),e.kind,n)}}}function qe(t,e){return S(t).filter(n=>e.some(i=>fe(i,n.id)))}function es(t,e,n,i,o={}){let r={page:n,added:[],there:0,leftOut:[]};for(let a of qe(t,e)){let s=br(a,i,o);if(s!==void 0){r.leftOut.push({name:Fe(a,o),why:s});continue}if(De(r.page,$(a))!==void 0){r.there+=1;continue}let{groupId:d,...l}=xt(a,t),c=st({...vr(l,o),...ns(l,i)});r.page=Si(r.page,Ko(_o(c,t,r.page),r.page),!0),r.added.push(String(c.id))}return r}function ts(t){let[e]=me(t);return e===void 0?{}:{live:e.id}}function ns(t,e){let n=te(t),i=P($(t));return kn.has(i)?{colSpan:n.colSpan,rowSpan:n.rowSpan}:vt({id:"",kind:i,control:X(t),...ts(t)},J(e))}function is(t,e){let n=e.filter(r=>t.some(a=>w(a,r.ownerId)));if(n.length===0)return"Not shown yet";if(n.length===1)return n[0].name;let i=U(n[0]),o=n.every(r=>U(r)===i)?no(i,n):"devices";return`On ${n.length} ${o}`}function Lr(t,e,n,i){return ao(t,e).filter(o=>!L(o.item.dynamicConfig)&&o.item.mapPage!==!0).map(o=>{let r=n.length>0&&n.every(a=>De(o.item,$(a))!==void 0);return{itemId:o.id,name:o.name,off:r,where:r?"Already there":is(o.owners,i)}})}var os=4;async function Ar(t,e,n,i,o,r={}){try{for(let a=os;;a--){let s=await t.readItem("pages",i),d=Array.isArray(s.document.pages)?s.document.pages:[],l=d.find(L);if(l===void 0)return{ok:!1,text:"That page is gone."};let c=es(e,n,l,o,r),u=s.name??(typeof l.name=="string"?l.name:"the page"),f={ok:!0,itemId:i,pageName:u,added:c.added,there:c.there,leftOut:c.leftOut};if(c.added.length===0)return f;try{return await t.saveItem("pages",i,s.revision,{...s.document,pages:d.map(h=>h===l?c.page:h)}),f}catch(h){if(pt(h)!=="conflict"||a<=1)throw h}}}catch(a){return{ok:!1,text:ie(a)}}}function Or(t,e={}){return t.length===1?Fe(t[0],e):`${t.length} tiles`}function Ir(t,e){let n=t.added.length;return n===0?t.there>0?`${t.pageName} has ${t.there===1?"it":"them"} already.`:`Nothing went to ${t.pageName}.`:t.there>0||t.leftOut.length>0?`${n} ${n===1?"tile is":"tiles are"} on ${t.pageName} too.`:`${e} ${n===1?"is":"are"} on ${t.pageName} too.`}function Wr(t,e){return n=>oo(t,e,n)!==void 0}var Cr="wrist_assistant/ready_page";async function Tl(t,e=!1){return t.connection.sendMessagePromise({type:`${Cr}/choices`,...e?{device_kind:"ipad"}:{}})}async function Ll(t,e){return(await t.connection.sendMessagePromise({type:`${Cr}/build`,...e})).page}var rs=["id","gridCol","gridRow","colSpan","rowSpan","customLabel","icon","tileControl","live","dress","cameraTileLive","cameraTileStream","showWhen","showWhenTemplate","requiresConfirmation"];function Dr(t,e){let n=(Array.isArray(t.items)?t.items:[]).map(i=>{let o=$(i);if(!Object.hasOwn(e.states,o)||ht(o)===void 0)return i;let r={...Xi(ft(e,o),t)};!Xt(i)&&i.icon!==void 0&&i.icon!==r.icon&&i.color!==void 0&&(r.color=i.color);for(let a of rs)Object.hasOwn(i,a)&&(r[a]=i[a]);return Xt(i)&&!Object.hasOwn(i,"customLabel")&&delete r.customLabel,Object.fromEntries(Object.entries(r).sort(([a],[s])=>a<s?-1:a>s?1:0))});return{...t,items:n}}var as={light:"Turns it on or off.",switch:"Turns it on or off.",fan:"Turns it on or off.",input_boolean:"Turns it on or off."},ss=new Set(["light","switch","fan","input_boolean","automation","siren","humidifier"]);function Ml(t,e){if(!/^(Toggle|None)\b/.test(e))return e===""?void 0:e;let n=P(t);return e.startsWith("None")?n==="divider"?void 0:"Nothing":ss.has(n)?"Turns it on or off":n==="lock"?"Locks or unlocks it":void 0}var be=t=>j.sets.filter(e=>e.domains.includes(P(t))),ds=(t,e)=>be(t).find(n=>n.label===e||n.same?.includes(e)===!0);function Sn(t,e,n){let i=t.states[e];if(n.modes!==void 0||n.id==="brightness"){let r=i?.attributes?.supported_color_modes;return!Array.isArray(r)||r.length===0?!0:n.modes===void 0?r.some(a=>a!=="onoff"&&a!=="unknown"):r.some(a=>n.modes.includes(String(a)))}if(n.features===void 0||P(e)==="media_player"&&["off","standby","idle","unavailable","unknown"].includes(String(i?.state)))return!0;let o=i?.attributes?.supported_features;return typeof o=="number"?(o&n.features)!==0:be(e)[0]===n}var Tn=(t,e)=>P(e)==="cover"&&["garage","gate","door"].includes(String(t.states[e]?.attributes?.device_class)),Ln=(t,e)=>be(e).filter(n=>Sn(t,e,n)).map(({id:n,label:i})=>({id:n,label:i}));function An(t,e){let n=be(e)[0];return n!==void 0&&P(e)!=="climate"&&Sn(t,e,n)}function ls(t,e,n){if(n.face===void 0){let l=n.control==="slider"||n.control==="speaker",c=l?Ln(t,e):[];return{...c[0]===void 0?{}:{up:c[0]},...c[1]===void 0||n.control!=="slider"?{}:{side:c[1]},tap:as[P(e)]??"Its main action.",buttons:n.control!==ae&&!l,guarded:!1}}let{y:i,x:o,tap:r}=n.face,a=(l,c)=>{if(l===void 0)return;let u=ds(e,l);return u!==void 0?Sn(t,e,u)?{id:u.id,label:u.label}:void 0:{id:c,label:/^Its own name/.test(l)?"Level":l}},s=a(i?.label,j.own.up),d=a(o?.label,j.own.side);return{...s===void 0?{}:{up:s},...d===void 0?{}:{side:d.id===s?.id?{...d,id:j.own.side}:d},tap:r??"",guarded:[i,o].some(l=>l!=null&&j.guards.includes(l.label)),buttons:/\b[Aa] tap on a |^Each key /.test(r??"")||/(^|[.;] )(?!On:|Off:|Wide:|Low:|Else:|Elsewhere:|A sensor|The name:|A plant|For a)[^.:]{1,40}:/.test(r??"")}}var cs=j.key,Nl=j.own,M={id:j.none,label:"Nothing"};function Er(t){let e=t[cs];if(typeof e!="object"||e===null||typeof e.on!="boolean")return;let{on:n,up:i,side:o}=e;return{on:n,...typeof i=="string"&&i!==""?{up:i}:{},...typeof o=="string"&&o!==""?{side:o}:{}}}function Rr(t,e,n){let i=ps(t,e,n);return i!==void 0&&!i.on&&Tn(t,$(e))?{...i,fixed:!0}:i}function ps(t,e,n){let i=$(e),o=ls(t,i,n),r=n.face!==void 0,a=r?ne:X(e);if(a==="slider"&&!An(t,i)||!r&&a!=="slider"&&a!==ae&&a!=="player")return;let s=Ln(t,i).filter(m=>!r||be(i).find(T=>T.id===m.id).face!==void 0),d=r?[o.up,o.side].filter(m=>m!==void 0):[],l=[...s,...d.filter(m=>!s.some(T=>T.id===m.id))];if(l.length===0)return;let c=l[1]?.id??M.id,u=d.length>0?{on:!0,up:o.up?.id??M.id,side:o.side?.id??M.id}:a==="slider"?{on:!0,up:l[0].id,side:M.id}:{on:!1,up:l[0].id,side:c},f=o.guarded||be(i).length===0,h=f?void 0:Er(e);if(h===void 0)return{...u,options:l,fixed:f};let y=(m,T)=>{if(m===void 0)return T;if(m===M.id)return m;let K=m===j.own.up?o.up?.id:m===j.own.side?r?o.side?.id:void 0:m;return K!==void 0&&l.some(D=>D.id===K)?K:be(i).some(D=>D.id===m)?M.id:T},b=y(h.up,d.length>0||a==="slider"?u.up:M.id),v=y(h.side,d.length>0?u.side:M.id);return{on:h.on&&(b!==M.id||v!==M.id),up:b,side:v,options:l,fixed:f}}function _l(t,e){let n=X(e);if(n!==ne)return Rr(t,e,{control:n});let i=ke(e,re(t,$(e)));return i===void 0?void 0:Rr(t,e,{control:n,face:i})}function Kl(t,e,n){let i=e==="up"?"side":"up",o={on:t.on,up:t.up,side:t.side,[e]:n,...n!==M.id&&t[i]===n?{[i]:t[e]}:{}};return{...o,on:t.on&&(o.up!==M.id||o.side!==M.id)}}function Fl(t){return t.up!==M.id||t.side!==M.id?{on:!t.on,up:t.up,side:t.side}:{on:!0,up:t.options[0].id,side:t.options[1]?.id??M.id}}function us(t,e){let[n,i]=An(t,e)&&!Tn(t,e)?Ln(t,e):[];return n===void 0||i===void 0?void 0:{on:!0,up:n.id,side:i.id}}function Hl(t,e){let n=Er(e),i=us(t,$(e));return n!==void 0&&i!==void 0&&n.on&&n.up===i.up&&n.side===i.side}function ql(t,e,n){let i=t.plain.find(r=>r.name===se),o=Di(e,n);return o.face!==void 0?t.live.find(r=>r.key===o.face.id)??(Wi(e,n)===void 0?i:t.live[0])??i:(o.control===void 0?void 0:t.plain.find(r=>r.control===o.control))??i??t.live[0]}var se="Simple tile";function jl(t,e,n){let i=n.plain.find(a=>a.control==="slider"),o=n.plain.find(a=>a.control===ae),r=i!==void 0&&An(t,e)&&!Tn(t,e)?i:o??i;return r===void 0?n:{...n,plain:[{...r,name:se},...n.plain.filter(a=>a!==i&&a!==o)]}}var hs={up:Y`<path d="M8 2v12M4.8 5 8 1.8 11.2 5M4.8 11 8 14.2 11.2 11"/>`,side:Y`<path d="M2 8h12M5 4.8 1.8 8 5 11.2M11 4.8 14.2 8 11 11.2"/>`,tap:Y`<circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="5.6"/>`,hold:Y`<circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/><path d="M8 1.9a6.1 6.1 0 1 1-6.1 6.1" stroke-width="2"/>`,slide:Y`<circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none"/><path d="M8 4V1.6M8 14.4V12M4 8H1.6M14.4 8H12"/>`,device:Y`<path d="M2.5 7.5 8 2.8l5.5 4.7M4 6.6v6.6h8V6.6"/>`},$n=t=>p`<svg class="way" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${hs[t]}</svg>`,fs="Just tap";function Mr(t){let e=t.up!==void 0||t.side!==void 0;return p`<span class="tl-does">${t.up===void 0?g:p`<span>${$n("up")}${t.up.label}</span>`}${t.side===void 0||t.side.label===t.up?.label?g:p`<span>${$n("side")}${t.side.label}</span>`}${e?g:p`<span>${$n("tap")}${t.buttons?"Tap its buttons":fs}</span>`}</span>`}var zl=(t,e)=>Object.create(t,{tile:{value:e,enumerable:!0},tileId:{value:String(e.id),enumerable:!0}});var de=17;function On(t,e,n){let i=e===void 0?void 0:t?.render(e,de,"#ffffff");return p`<span class="at-chip" style=${`--k:${xi(ki(n),"#8E8E93")}`}>
    <svg width=${de} height=${de} viewBox=${`0 0 ${de} ${de}`} aria-hidden="true">${i??Y`<circle cx=${de/2} cy=${de/2} r=${de/5} fill="#ffffff" />`}</svg>
  </span>`}function Nr(t,e,n,i){let o=ut(ft({states:e},n),i);return On(t,o.icon,o.color)}var _r=R`
  .at-chip {
    flex: none; width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--k, #8E8E93) 62%, #17191d);
  }
  .at-chip > svg { width: 17px; height: 17px; display: block; }
`;function gs(t,e){return t.name.localeCompare(e.name)}function ms(t){let{hass:e,onPage:n,hidden:i}=t,o={},r=new Map,a=0;for(let[f,h]of Object.entries(e.states??{})){if(h===void 0)continue;let y=ht(f);if(y===void 0){a+=1;continue}i?.has(f)===!0&&!n.has(f)||(r.set(f,bi(y.domain)),o[f]=h)}let s=Do(e),d=f=>({...f,kind:r.get(f.entityId)??""}),l=Co(o,void 0,s,(f,h)=>Gi(e,f,h)).map(d),c=new Map;for(let f of l)c.set(f.kind,(c.get(f.kind)??0)+1);let u=[...c].map(([f,h])=>({name:f,count:h})).sort(gs);return{candidates:l,kinds:u,leftOut:a}}function dc(t,e,n,i){let o=n===""?t:t.filter(r=>r.kind===n);return Ro(o,e,Number.POSITIVE_INFINITY,i===void 0?void 0:r=>r.area===i)}var Kr=class{constructor(){this.ids=[];this.names=[];this.registries=[];this.shownKey=""}poolFor(e){let{hass:n}=e,i=[],o=[];for(let d in n.states)i.push(d),o.push(n.states[d]?.attributes?.friendly_name);let r=[n.entities,n.devices,n.areas],a=[...e.onPage].filter(d=>e.hidden?.has(d)===!0).sort().join(`
`);return this.pool!==void 0&&a===this.shownKey&&e.hidden===this.hidden&&In(i,this.ids)&&In(o,this.names)&&In(r,this.registries)||(this.pool=ms(e),this.ids=i,this.names=o,this.registries=r,this.shownKey=a,this.hidden=e.hidden),this.pool}};function In(t,e){if(t.length!==e.length)return!1;for(let n=0;n<t.length;n+=1)if(t[n]!==e[n])return!1;return!0}function ys(t,e,n){return n===0?-1:Math.max(0,Math.min(n-1,t+e))}function qr(t,e,n){if(n.length===0)return-1;let i=n[e];if(i===void 0)return 0;if(t==="ArrowLeft"||t==="ArrowRight")return ys(e,t==="ArrowLeft"?-1:1,n.length);let o=t==="ArrowDown",r=c=>o?c>i.top+1:c<i.top-1,a=n.map((c,u)=>({b:c,i:u})).filter(({b:c})=>r(c.top));if(a.length===0)return e;let s=a.reduce((c,u)=>o?Math.min(c,u.b.top):Math.max(c,u.b.top),o?1/0:-1/0),d=c=>c.left+c.width/2,l=c=>Math.abs(d(c)-d(i));return a.filter(({b:c})=>Math.abs(c.top-s)<=1).reduce((c,u)=>l(u.b)<l(c.b)?u:c).i}function lc(t,e){return t.findIndex(n=>!e.has(n.entityId))}var cc={label:ws("designer"),hint:"Draw the tile yourself in the complication editor: values, gauges, charts, lists and taps"};function ws(t){return Bt[t]??t}var N=t=>Bt[t]??t,Fr=t=>ut({entityId:t},void 0).icon,pc=[{key:"musicHub",label:N("music_hub"),chip:"Media",icon:W.musicHub.add.icon,hint:"Now playing, on your Music Assistant speakers",done:`Added a ${N("music_hub")} tile.`},{key:"template",label:N("template"),chip:"Others",icon:W.template.add.icon,hint:"Shows text from a Home Assistant template",done:`Added a ${N("template")} tile.`},{key:"assist",label:N("assist"),chip:"Others",icon:Fr(tn),hint:"Ask Home Assistant's Assist by voice",done:`Added an ${N("assist")} tile.`},{key:"speak",label:N("speak_message"),chip:"Others",icon:Fr(nn),hint:"Says a message out loud on your speakers",done:`Added a ${N("speak_message")} tile. Pick its speakers in the tile's settings before saving.`},{key:"pointControl",label:N("point_control"),chip:"Others",icon:W.pointControl.add.icon,hint:"Aim at a device to control it",done:`Added a ${N("point_control")} tile.`},{key:"leaving",label:W.house.add.leaving.customLabel,chip:"Others",icon:W.house.add.leaving.icon,hint:"Turns off lights, fans and players, with Undo",done:`Added the ${W.house.add.leaving.customLabel} tile.`},{key:"hush",label:W.house.add.hush.customLabel,chip:"Others",icon:W.house.add.hush.icon,hint:"Quiets the players, and plays them again",done:`Added the ${W.house.add.hush.customLabel} tile.`},{key:"lockup",label:W.house.add.lockup.customLabel,chip:"Others",icon:W.house.add.lockup.icon,hint:"Locks up and arms, after a look at what is open",done:`Added the ${W.house.add.lockup.customLabel} tile.`},{key:"check",label:W.house.add.check.customLabel,chip:"Others",icon:W.house.add.check.icon,hint:"Low batteries, offline devices, updates, backups",done:`Added the ${W.house.add.check.customLabel} tile.`}],uc={spacer:{label:N("spacer"),icon:void 0,hint:"Empty space between tiles",also:"spacer"},header:{label:N("divider"),icon:void 0,hint:"A line across the page, with a title if you like"},pageLink:{label:N("page"),icon:en.pageLink.icon,hint:"Goes to another page"},peekLink:{label:N("show_page"),icon:en.peekLink.icon,hint:"Opens a page over this one for a quick look"},httpAction:{label:N("http_action"),icon:on("httpAction").icon,hint:"Runs one of your HTTP actions"},statusPage:{label:N("status_page"),icon:on("statusPage").icon,hint:"Opens one of your status pages"}};function hc(t){return t.startsWith("live:")?Ai(t.slice(5)):void 0}var bs="Other tiles",fc={rooms:"Rooms and scenes",lights:"Lights and shades",doors:"Doors and locks",warm:"Warm and cool",music:"Music and TV",people:"People",safety:"Cameras and safety",energy:"Energy and water",sky:"Sky and weather",time:"Days and time",things:"Things you have",any:"For anything",go:"Go somewhere",layout:"Layout",house:"House buttons",do:"Do something",show:"Show something"},Wn=[{key:"rooms",boards:[1,10,23],faces:["nursery","roompane"]},{key:"lights",boards:[31,32,41]},{key:"doors",boards:[35,42]},{key:"warm",boards:[9,34,43]},{key:"music",boards:[36,44,45]},{key:"people",boards:[15,46]},{key:"safety",boards:[7,18,47]},{key:"energy",boards:[21,48]},{key:"sky",boards:[49],faces:["sunpath"]},{key:"time",boards:[37,50]},{key:"things",boards:[22,33,38,51]},{key:"any",boards:[52],faces:["count","head"]}];function vs(t){return(Wn.find(e=>e.faces?.includes(t.id))??Wn.find(e=>t.board!==null&&e.boards.includes(t.board)))?.key??"things"}function ks(){let t=Ri();return Wn.map(({key:e})=>({key:e,cards:t.filter(n=>vs(n)===e).map(n=>`live:${n.id}`)}))}var Hr=12;function gc(t,e,n,i){let o=t.trim().toLowerCase().split(/\s+/).filter(a=>a!=="");return o.join("").length<3?[]:Li.filter(a=>{let s=a.name.toLowerCase();return o.every(d=>s.includes(d))&&!a.fits.some(d=>d.none)&&(i.later||!xe(a))&&(i.subjects!==!1||!ge(a))&&bt(n,a)}).slice(0,Hr).flatMap(a=>{let s=a.fits.some(c=>c.roles!==void 0),d=e.filter(c=>Ii(a,re(n,c.entityId),s?Se(n,c.entityId):[])),l=[...d.filter(c=>c.area===i.room),...d.filter(c=>c.area!==i.room)].slice(0,Hr);return l.length===0?[]:[{face:a,devices:l}]})}var mc=[...ks(),{key:"go",cards:["pageLink","peekLink","statusPage"]},{key:"layout",cards:["spacer","header"]},{key:"house",cards:["leaving","hush","lockup","check"]},{key:"do",cards:["assist","speak","httpAction","pointControl"]},{key:"show",cards:["musicHub","template","homeMap","mapPage","designer"]}];function yc(t,e,n){let i=t.trim().toLowerCase().split(/\s+/).filter(a=>a!=="");if(i.length===0)return!0;let o=/page/i.test(e.label)?" link open shortcut":"",r=`${e.label}${o} ${e.hint} ${e.also??""} ${n}`.toLowerCase();return i.every(a=>r.includes(a))}function wc(t,e){return t<=0?"":e?"On the page":`${t} on the page`}var bc="On this page";function vc(t,e,n){let i=t.trim().toLowerCase();return i===""||!e.some(o=>o.toLowerCase().startsWith(i))?!1:!n.some(o=>o.name.toLowerCase().startsWith(i))}var kc=24,xc="addTile:maybe",Pc={title:"Add a tile",back:"Page",backTitle:"Back to the page's settings",start:"Click a device to add it. To change how it looks, click its tile on the page.",startTouch:"Tap a device to add it. To change how it looks, tap its tile.",pickLook:"pick a look",looksOpen:"looks open",addFirst:"Add it",takeOut:"Take it out again",undo:"Undo",done:"Done",devices:"Your devices",all:"Add all",add:"Add",cancel:"Cancel",suggested:"Suggested for this page",others:bs,othersLine:"Rooms, energy, links, house actions and more",looks:"Looks",whichDevice:"Which device should it be for?",whichRoom:"Which room is the tile for?",whichCar:"Which car is the tile for?",search:"Search your home",noKinds:"No tile of that name."};function $c(t,e){switch(t){case"template":case"pointControl":return{kind:t};case"musicHub":return{kind:"musicHub",players:eo(e)};case"assist":return{kind:"entity",entityId:tn,picker:W.assist.add.picker};case"speak":return{kind:"entity",entityId:nn,picker:W.speak.add.picker};case"leaving":case"hush":case"lockup":case"check":return{kind:"entity",entityId:Qi[t]}}}function Sc(t,e){if(t==="musicHub"&&e===!1)return to}function Tc(){return pe("iPhone only","Phone only")}function Lc(){return`Only the ${pe("iPhone","phone")} draws these. A watch's page cannot have them.`}var Lt=t=>W.phoneTiles[t]?.add.icon,Ac=[{key:"map",label:"Map",icon:Lt("map"),hint:"Shows people and places on a map",done:"Added a Map tile."},{key:"chart",label:"Chart",icon:Lt("chart"),hint:"Graphs a sensor's history",done:"Added a Chart tile."},{key:"textField",label:"Text field",icon:Lt("textField"),hint:"Sends typed text to a Home Assistant entity",done:"Added a Text field tile."},{key:"web",label:"Web card",icon:Lt("web"),hint:"Shows a web page",done:"Added a Web card tile."}];function Oc(t){return{kind:t}}function Ic(t,e){switch(t){case"onPage":return e?`${e} is already on this page.`:"That tile is already on this page.";case"smartPage":return"This page fills itself with tiles, so none can be added by hand.";case"mapPage":return"This is a map page: it holds its Home map tile alone, so no tiles can be added. Press Make it a normal page in its settings to add some.";case"systemPage":return"This page belongs to the app, so no tiles can be added to it.";case"noPage":return"This page is gone. It may have been deleted somewhere else.";case"badItems":return"The tiles on this page could not be read, so adding one would lose them."}}var Wc="Not added: a tile is being moved. Try it again.",Cc="This screen is full, so it was not added.",Dc="This screen has no room for all of them, so none were added.";function Rc(t){return`Add ${t} tiles?`}function Ec(t){return t<=0?"":t===1?"1 tile added.":`${t} tiles added.`}function Mc(t,e="watch"){if(t<=0)return;let n=jt(e);return t===1?`1 entity is left out: the ${n} has no tile for its kind.`:`${t} entities are left out: the ${n} has no tile for their kind.`}function Nc(t,e,n,i="watch"){return n===0?`Home Assistant has no entity the ${jt(i)} has a tile for.`:t.trim()!==""?e===""?"Nothing matches that search.":"Nothing of that kind matches the search.":e===""?"Nothing to add.":"There is nothing of that kind."}var jr=t=>`plain:${t}`;function xs(t){return{key:t.id,name:t.name,hint:t.for,control:ne,face:t}}function Jc(t,e,n=!0,i=!0){if(Oi(e))return{live:[],plain:[]};let o=re(t,e),r=Jt(o,Se(t,e)).filter(u=>(n||!xe(u))&&(i||!ge(u))&&bt(t,u)),a=r[0]&&Ci(r[0],o),s=Ps((a!==void 0&&r.includes(a)?[a,...r.filter(u=>u!==a)]:r).map(xs)),d=Uo({entityId:e},t.states).filter(u=>u.value!==ne),c=(d.length>0?d:s.length>0?[{value:ae,label:"Button"}]:[]).map(u=>({key:jr(u.value),name:u.label,hint:Yo(P(e),u.value),control:u.value}));return{live:s,plain:c}}function Qc(t,e){return t.looksOff!==void 0||t.subjectsOff===void 0?t.looksOff:Jt(re(t.hass,e),Se(t.hass,e)).some(ge)?t.subjectsOff:void 0}function Ps(t){let e=t[0];if(e===void 0)return[];let n=Ti.filter(o=>o!==e.face?.feel).flatMap(o=>t.find(r=>r.face?.feel===o)??[]),i=[e,...n];return[...i,...t.filter(o=>!i.includes(o))]}function Xc(t,e){return t.tileControl===ne?ke(t,e)?.id:jr(X(t))}function $s(t,e,n,i,o){let r=Ie(e).find(l=>fe(l.id,n)),a=r===void 0?void 0:S(r).find(l=>fe(l.id,i));if(a===void 0)return e;if(o.face===void 0)return Go(e,n,i,o.control);let s=$(a),d=Ni(e,n,i,o.face.id,re(t,s),Se(t,s));for(let[l,c]of Object.entries(Ei(a).with)){let u=Mi(o.face,l);if(u===void 0||c.every(h=>u.domains.includes(P(h))))continue;let f=c.filter(h=>u.domains.includes(P(h)));d=_i(d,n,i,u,f.length===0?null:f)}return d}function Zc(t,e,n){let i=Number(n.colSpan)||1,o=Number(n.rowSpan)||1;if(t.name===se||(t.face===void 0?Vo(t.control,i,o):Qt(t.face,e,i,o)))return;let r=At(t,e,P($(n)));return{id:String(n.id??""),cols:r.colSpan,rows:r.rowSpan,whole:!0}}function ep(t,e,n){let{face:i}=t,o=Number(n[0]?.colSpan)||1,r=Number(n[0]?.rowSpan)||1;if(i===void 0||n.length<2||!n.every(l=>Number(l.colSpan)===o&&Number(l.rowSpan)===r))return[];let{first:a,drawn:s}=i.size[e],d=[...s].map(([l,c])=>[l,c]).sort((l,c)=>Math.abs(l[0]-o)-Math.abs(c[0]-o));return[[o,a[1]],...d].filter(([l,c])=>Qt(i,e,l,c))}function At(t,e,n){if(t.face!==void 0){let[i,o]=t.face.size[e].first;return{colSpan:i,rowSpan:o}}return vt({id:"",kind:n,...t.control===ae?{}:{control:t.control}},e)}function tp(t,e,n,i){let o=typeof e.id=="string"&&e.id!==""?e.id:"T";n.name===se&&typeof e.id=="string"&&[ae,"slider"].includes(X(e))&&e.tileControl!==ne&&(n={...n,control:X(e)});let r={pages:[{id:"P",items:[{...e,id:o}]}]};return{...S(Ie($s(t,r,"P",o,n))[0])[0],...n.name===se&&Ho(e)?{[Fo]:!0}:{},gridCol:0,gridRow:0,...At(n,i,P($(e)))}}function Cn(t,e,n){let{colSpan:i,rowSpan:o}=At(t,e,n);return i>=o*1.9}function zr(t,e,n){return e==="iphone"&&At(t,e,n).colSpan>9&&!Cn(t,e,n)}var Ur="240px",Ss=7,Rn=new WeakMap,En;function Ts(t,e){return typeof IntersectionObserver>"u"?!1:(En??=new IntersectionObserver(n=>{for(let i of n)Rn.get(i.target)?.(i.isIntersecting)},{rootMargin:Ur,scrollMargin:Ur}),Rn.set(t,e),En.observe(t),!0)}function Ls(t){Rn.delete(t),En?.unobserve(t)}var je=new Set,Dn=0;function As(t){if(je.add(t),Dn!==0)return;let e=()=>{let n=performance.now()+Ss;for(let i of je)if(je.delete(i),i(),performance.now()>=n)break;Dn=je.size>0?requestAnimationFrame(e):0};Dn=requestAnimationFrame(e)}var Mn=class extends Ji{constructor(){super(...arguments);this.seen=!1;this.stale=!0;this.job=()=>{!this.isConnected||!this.seen||!this.stale||this.draw===void 0||(this.stale=!1,this.setValue(this.draw()))}}render(n,i){return i()}update(n,[i,o]){let r=this.deps,a=r!==void 0&&r.length===i.length&&i.every((s,d)=>Object.is(s,r[d]));return this.deps=i,this.draw=o,a||(this.stale=!0),this.el===void 0&&n.parentNode instanceof Element&&this.look(n.parentNode),!this.stale||!this.seen&&this.el!==void 0?ni:(this.stale=!1,o())}look(n){Ts(n,o=>{this.seen=o,o&&this.stale&&As(this.job)})&&(this.el=n)}disconnected(){this.el!==void 0&&Ls(this.el),this.seen=!1,je.delete(this.job)}reconnected(){this.el!==void 0&&this.look(this.el)}},Ot=Vi(Mn);var Os=2.6;function Is(t,e,n){let i=t?.(e.page),o=i?.layout.tiles??[];if(i===void 0||o.length===0)return;let r=Math.min(...o.map(m=>m.x)),a=Math.min(...o.map(m=>m.y)),s=Math.max(...o.map(m=>m.x+m.width))-r,d=Math.max(...o.map(m=>m.y+m.height))-a;if(!(s>0&&d>0))return;let l=Math.min(n.width/s,n.height/d,Os),c={...i.input(l),kindOnly:!0},u=e.states??{},f=e.pages??[],h=e.templates??new Map,y=Object.keys(u),b=y.length===0&&h.size===0&&f.length===0?c:{...c,pages:[...c.pages,...f],states:{...c.states,...u},testedIds:new Set([...c.testedIds??[],...y]),templates:new Map([...c.templates??[],...h])},v=m=>Math.round(m*l*100)/100;return p`<span class="at-pic" style=${`width:${v(s)}px;height:${v(d)}px`}>${o.map(m=>p`<span
    class="at-pic-tile ${e.outline===!0&&m.tile.id===e.tile.id?"outline":""}"
    style=${`left:${v(m.x-r)}px;top:${v(m.y-a)}px;width:${v(m.width)}px;height:${v(m.height)}px`}>${Bo(m.tile,{width:m.width,height:m.height},b,i.layout.unit)}</span>`)}</span>`}var Nn={one:{width:112,height:92},wide:{width:244,height:92},big:{width:244,height:158}};function Ws(t,e,n){let i=t.on(e),o=zr(e,t.device,t.kind),r=o||Cn(e,t.device,t.kind);return p`<button type="button" role="radio" data-look=${e.key} class="tl-card ${i?"on":""} ${r?"wide":""} ${o?"big":""}" ?disabled=${t.disabled===!0}
    tabindex=${n?"0":"-1"} aria-checked=${i?"true":"false"} aria-label=${`${e.name}. ${e.hint}`} title=${e.hint} @click=${()=>t.press(e)}>
    <span class="tl-well" style=${`--k:${e.face?.color??"#8E8E93"}`}>${Ot([e.key,...t.deps],()=>{let a=t.sample(e);return(a===void 0?void 0:Is(t.frame,a,o?Nn.big:r?Nn.wide:Nn.one))??p`<span class="tl-none">${x("shape")}</span>`})}</span>
    <span class="tl-name"><span>${e.name}</span>${i?p`<i class="tl-tick" aria-hidden="true">${x("check")}</i>`:g}</span>
    ${e.key===t.best?p`<span class="tl-own">Recommended</span>`:g}${e.name===se?p`<span class="tl-own">Customizable</span>`:g}${Mr(t.does(e))}
  </button>`}function Cs(t,e,n){let i=t==="ArrowLeft"||t==="ArrowUp";if(t==="ArrowLeft"||t==="ArrowRight"){let r=n.map((a,s)=>s).sort((a,s)=>Math.abs(n[a].top-n[s].top)>1?n[a].top-n[s].top:n[a].left-n[s].left);return r[r.indexOf(e)+(i?-1:1)]??(i?-1:n.length)}let o=qr(t,e,n);return o!==e?o:i?-1:n.length}function _n(t,e){if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(t.key))return;let n=[...t.currentTarget.querySelectorAll(e)],i=n.indexOf(t.target);if(i<0)return;t.preventDefault();let o=n.map(a=>a.getBoundingClientRect()),r=t.key==="Home"?0:t.key==="End"?n.length-1:Cs(t.key,i,o);n[r]?.focus()}function kp(t){let{groups:e}=t,n=e.flatMap(r=>r.looks),i=n.find(t.on)??n[0],o=(r,a)=>r.currentTarget.closest(".tl-all")?.querySelector(`[data-g="${a}"]`)?.scrollIntoView({block:"start",behavior:"smooth"});return p`<div class="tl-all">
    ${e.length<2||n.length<9?g:p`<div class="tl-chips" role="group" aria-label="Go to">${e.map(r=>p`<button type="button" class="tl-chip" @click=${a=>o(a,r.id)}>${r.title}<i>${r.looks.length}</i></button>`)}</div>`}
    <div class="tl" role="radiogroup" aria-label=${t.label} @keydown=${r=>_n(r,".tl-card:not(:disabled)")}>
      ${e.map(r=>p`<section class="tl-g" data-g=${r.id}>${e.length<2?g:p`<h4 class="tl-gt">${r.title}</h4>`}
        <div class="tl-grid">${r.looks.map(a=>Ws(t,a,a===i))}</div></section>`)}
    </div>
    ${t.note===void 0?g:p`<div class="tl-note">${t.note}</div>`}
  </div>`}var xp=R`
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
`;function ze(t){return si(t.appVersion,t.appBuild)}function It(t){return t.some(e=>e.platform!==void 0||ai(e.appVersion,qt))?"a newer HouseLit":`HouseLit ${pi(qt)}`}function Ds(t){let e=t.filter(n=>!ze(n));if(e.length!==0)return`${_(e.map(n=>n.name))} ${e.length===1?"needs":"need"} ${It(e)} for live tiles.`}function Kn(t){return di(t.appVersion,t.appBuild)}function Gr(t,e="the newer looks"){let n=t.filter(i=>!Kn(i));if(n.length!==0)return`${_(n.map(i=>i.name))} ${n.length===1?"needs":"need"} ${It(n)} for ${e}.`}function Vr(t){return li(t.appVersion,t.appBuild,Ht(t.platform))}function Rs(t){let e=t.filter(n=>!Vr(n));if(e.length!==0)return`${_(e.map(n=>n.name))} ${e.length===1?"needs":"need"} ${It(e)} for the newest tiles.`}function Np(t){let e=t.filter(n=>!ci(n.appVersion,n.appBuild,Ht(n.platform)));if(e.length!==0)return`${_(e.map(n=>n.name))} ${e.length===1?"needs":"need"} a newer HouseLit to pick what each way sets.`}function Ue(t,e){let n=S(t),i=n.map(me).filter(l=>l.length>0),o=i.length===0?void 0:Ds(e),r=i.some(l=>l.every(xe))?Gr(e.filter(ze)):void 0,a=i.some(l=>l.every(ge))?Rs(e.filter(Kn)):void 0,d=[t,...n].some(l=>typeof l[kt]=="string"&&l[kt]!==""&&l[kt]!==No)?Gr(e,"the style"):void 0;return[...o===void 0?[]:[`${o} Live tiles are buttons there.`],...r===void 0?[]:[`${r} Those tiles are buttons there.`],...a===void 0?[]:[`${a} Those tiles are buttons there.`],...d===void 0?[]:[`${d} The app's own look is drawn there.`]]}var Es=41;function Br(t){return t!==void 0&&(dt(t)?.board??0)>=Es}var Ms=80;function Ns(t){return t!==void 0&&(dt(t)?.board??0)>=Ms}function Yr(t,e){let n=Ns(e)?Vr:Br(e)?Kn:ze,i=t.filter(a=>!n(a));if(i.length===0)return;let o=_(i.map(a=>a.name)),r=i.length===1;return`${o} ${r?"needs":"need"} ${It(i)}. Update ${r?"it, or untick it":"them, or untick them"}.`}function Jr(t,e){let n=t.ask?.options??[];return n.find(i=>i.id===e?.[t.kind])?.id??n[0]?.id}function Qr(t,e){let n=Jr(t,e);return{kind:t.kind,live:!0,...n===void 0?{}:t.ask?.send==="area_id"?{area_id:n}:{entity_ids:[n]}}}function _s(t){return t.length>0&&t.every(e=>e==="ipad")}function _p(t,e){return t==="ipad"?e?62:118:J(t)==="iphone"?e?70:78:e?50:104}var Xr=[{key:"home",title:"Around the home",line:"One subject each"},{key:"rooms",title:"Rooms",line:"For the room you are in"},{key:"moments",title:"Moments",line:"For what you are doing"},{key:"glance",title:"At a glance",line:"To be read from across the room"}],Ks={bathroom:"rooms",bedroom:"rooms",living:"rooms",laundry:"rooms",garage:"rooms",hallway:"rooms",movie:"moments",dinner:"moments",game:"moments",focus:"moments",workout:"moments",holidays:"moments",gameday:"moments",cookout:"moments",chores:"home",health:"home",baby:"home",lab:"home"};function Zr(t){return Br(t.kind)?Ks[t.kind]??"glance":"home"}function Fs(t){let e=Xr.flatMap(({key:n})=>t.filter(i=>Zr(i)===n));return[...e.filter(n=>n.ready),...e.filter(n=>!n.ready)]}function ea(t,e){return On(t.icons,e.icon,dt(e.kind)?.wash[0])}function Hs(t,e,n){let i=t.on===e.kind,o=Jr(e,t.picks);return p`<div class="rp-card ${i?"on":""}">
    <button type="button" class="rp-b" role="radio" aria-checked=${i?"true":"false"} data-ready=${e.kind} title=${e.line} tabindex=${n?"0":"-1"}
      ?disabled=${t.busy} @click=${()=>t.onPage(e.kind)}>
      <span class="rp-art ${t.kinds.includes("iphone")?"":_s(t.kinds)?"p":"w"}">${Ot([e.kind,o,t.kinds.join(),t.pictureKey?.(e),t.icons,t.picture===void 0],()=>t.kinds.map(r=>t.picture?.(e,r)??p`<span class="rp-wait ${r==="watch"?"":r==="ipad"?"pd":"ph"}"></span>`))}</span>
      <span class="rp-n">${ea(t,e)}<span>${e.name}</span></span>
      <span class="rp-line">${e.line}</span>
      <span class="pick-tick ${i?"":"off"}" aria-hidden="true">${i?p`<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>`:g}</span>
    </button>
    ${!i||e.ask===void 0?g:p`<label class="rp-ask"><span>${e.ask.words}</span>
      <select ?disabled=${t.busy} @change=${r=>t.onPick(e.kind,r.target.value)}>
        ${e.ask.options.map(r=>p`<option value=${r.id} ?selected=${r.id===o}>${r.name}</option>`)}
      </select></label>`}
  </div>`}function ta(t){if(t.pages?.length===0)return g;let e=t.pages===void 0?[]:Fs(t.pages),n=e.filter(r=>!r.ready),i=e.filter(r=>r.ready),o=i.find(r=>r.kind===t.on)??i[0];return p`<div class="rp" role="radiogroup" aria-label="Ready-made pages" @keydown=${r=>_n(r,".rp-b:not(:disabled)")}>
    <p class="rp-head"><b>Ready-made pages</b><span>Filled with your own devices. Change anything after.</span></p>
    ${t.pages===void 0?p`<p class="rp-none" role="status">Looking at your home…</p>`:Xr.map(r=>{let a=i.filter(d=>Zr(d)===r.key);if(a.length===0)return g;let s=a.length===i.length;return p`${s?g:p`<p class="rp-group"><b>${r.title}</b><span>${r.line}</span></p>`}
          <div class="rp-grid ${t.kinds.includes("ipad")?"wide":""}" role="group" aria-label=${s?g:r.title}>${a.map(d=>Hs(t,d,d===o))}</div>`})}
    ${n.length===0?g:p`<p class="rp-none">Not for your home yet</p>
      <ul class="rp-no">${n.map(r=>p`<li title=${r.line}>${ea(t,r)}<span><b>${r.name}</b><i>${r.why??"Nothing for it yet"}</i></span></li>`)}</ul>`}
  </div>`}var na=R`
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
`;var Fn="houselitPage",oa=2,qs=1,js=2*1024*1024,jn=/^[a-z0-9_]+\.[a-z0-9_]+$/,ra=new Set(["id"]);function aa(t,e){let n=t[e];if(!L(n))return"";let i=n.attributes;return L(i)&&typeof i.friendly_name=="string"?i.friendly_name:""}function Hn(t,e,n,i=0){if(!(i>64)){if(typeof t=="string"){e(t,n);return}if(Array.isArray(t)){for(let o of t)Hn(o,e,n,i+1);return}if(L(t))for(let[o,r]of Object.entries(t))Hn(r,e,o,i+1)}}function qn(t,e,n,i=0){if(i>64)return t;if(typeof t=="string")return n!==void 0&&ra.has(n)?t:e(t);if(Array.isArray(t))return t.map(o=>qn(o,e,n,i+1));if(L(t)){let o={};for(let[r,a]of Object.entries(t))o[r]=qn(a,e,r,i+1);return o}return t}function sa(t,e){let n=new Set,i=[],o=r=>{n.has(r)||!e(r)||(n.add(r),i.push(r))};return Hn(t,(r,a)=>{if(!(a!==void 0&&ra.has(a)))if(jn.test(r))o(r);else for(let s of oi(r))o(s)}),i}function zs(t){return Array.isArray(t.items)?{...t,items:t.items.map(e=>L(e)?Ki(e):e)}:t}function Jp(t,e,n){let i=zs(Ne(t)),o={};for(let r of sa(i,a=>Object.hasOwn(e,a)))o[r]=aa(e,r);return Lo({[Fn]:Vt(i)===36?oa:qs,name:nt(i),...n===void 0?{}:{device_kind:n},page:i,entities:o})}function Qp(t){let e=nt(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);return`houselit-page-${e===""?"page":e}.json`}var ia="This is not a shared page. In Pages, open a page's \xB7\xB7\xB7 and pick Share page, then copy all of the text.";function Wt(t){if(L(t)&&!(!Array.isArray(t.items)&&!L(t.dynamicConfig)))return t}function le(t){let e=t.trim();if(e==="")return{ok:!1,error:"Paste the text of a shared page."};if(new TextEncoder().encode(e).length>js)return{ok:!1,error:"This text is too big for one page."};let n;try{n=JSON.parse(e)}catch{return{ok:!1,error:"This text is cut short or changed. Copy all of it again."}}if(!L(n))return{ok:!1,error:ia};let i,o={},r;if(Fn in n){let a=n[Fn];if(typeof a!="number"||a>oa)return{ok:!1,error:"This page was shared from a newer version. Update the integration, then paste it again."};if(i=Wt(n.page),r=ui(n.device_kind),L(n.entities))for(let[s,d]of Object.entries(n.entities))jn.test(s)&&(o[s]=typeof d=="string"?d:"")}else if(Array.isArray(n.pages)){let a=n.pages.filter(s=>Wt(s)!==void 0);if(a.length>1)return{ok:!1,error:"This text has more than one page. Share one page at a time."};i=Wt(a[0])}else i=Wt(n);if(i===void 0)return{ok:!1,error:ia};if(Ao(i))return{ok:!1,error:"This page has a color in it that is not a color, so it was not read."};if(Vt(i)===36&&(r="ipad"),Object.keys(o).length===0)for(let a of sa(i,s=>vi(s)==="entity"))o[a]="";return{ok:!0,share:{page:i,entities:o,...r===void 0?{}:{deviceKind:r}}}}function zn(t,e){let n=new Map;for(let i of Object.keys(e)){let o=i.split(".")[0]??"",r=n.get(o)??[];r.push({entityId:i,name:aa(e,i)||i}),n.set(o,r)}for(let i of n.values())i.sort((o,r)=>o.name.localeCompare(r.name));return Object.entries(t.entities).filter(([i])=>!Object.hasOwn(e,i)).map(([i,o])=>{let r=i.split(".")[0]??"";return{entityId:i,domain:r,name:o,choices:n.get(r)??[]}})}function Xp(t){let e={};for(let n of t){if(n.name==="")continue;let i=n.choices.filter(o=>o.name.toLowerCase()===n.name.toLowerCase());i.length===1&&(e[n.entityId]=i[0].entityId)}return e}function Us(t){let e=0,n=t.backgroundImageId;typeof n=="string"&&n.trim()!==""&&!fn(n)&&(e+=1);for(let i of S(t))typeof i.iconPhotoId=="string"&&i.iconPhotoId.trim()!==""&&(e+=1);return e}function Un(t,e){return{name:nt(t.page),tiles:S(t.page).length,entities:Object.keys(t.entities).length,missing:zn(t,e).length,photos:Us(t.page)}}function da(t){let e=(i,o,r=`${o}s`)=>`${i} ${i===1?o:r}`,n=`${t.name}: ${e(t.tiles,"tile")}, ${e(t.entities,"entity","entities")}.`;return t.missing>0&&(n+=` ${t.missing} ${t.missing===1?"is":"are"} not in this home. Pick yours below, or leave ${t.missing===1?"it":"them"}.`),t.photos>0&&(n+=` ${e(t.photos,"photo")} stay${t.photos===1?"s":""} behind.`),n}function Gn(t,e){if(t.deviceKind===e)return{page:Ce(t.page,e),leftOut:[]};let n=He(t.page,e);return t.deviceKind===void 0?{page:Ce(t.page,e),leftOut:n.leftOut}:n}function la(t,e,n){let i=new Map;for(let[s,d]of Object.entries(e))d!==""&&d!==s&&jn.test(d)&&i.set(s,d);let o=Gn(t,n).page,r=i.size===0?structuredClone(o):qn(o,s=>i.get(s)??ri(s,i)),a=r.backgroundImageId;if(typeof a=="string"&&a.trim()!==""&&!fn(a)&&delete r.backgroundImageId,Array.isArray(r.items))for(let s of r.items)L(s)&&(delete s.iconPhotoId,delete s.iconPhotoLook);return r}var Bn=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function Dt(t,e){let n=t?.entities?.[e];return n?.hidden!==!0&&(n?.entity_category??null)===null}function ou(t,e,n){return t.rows.filter(i=>Bn.has(i.entityId.slice(0,i.entityId.indexOf(".")))&&Dt(e,i.entityId)&&!n.has(i.entityId))}var Gs="In no room",Vs="On no floor",ca=["light","climate","water_heater","humidifier","cover","valve","media_player","fan","switch","input_boolean","lock","alarm_control_panel","vacuum","lawn_mower","camera","scene","script","button","input_button","remote","siren","person","weather","calendar","todo","input_select","input_number","timer","automation","binary_sensor","sensor"],Bs=new Map(ca.map((t,e)=>[t,e]));function Ys(t,e){let n=Bs.get(P(t))??ca.length;return(e.entities?.[t]?.entity_category??null)===null?n:n+1e3}var Vn=(t,e)=>typeof t=="string"&&t.trim()!==""?t.trim():e;function ru(t,e,n){let i=e.areas??{},o=new Map;for(let h of t){if(e.entities?.[h.entityId]?.hidden===!0)continue;let y=Pe(e,h.entityId),b=y!==void 0&&Object.hasOwn(i,y)?y:"",v=o.get(b);v===void 0?o.set(b,[h]):v.push(h)}let r=(h,y)=>{let b=o.get(h);if(b===void 0)return;let v=b.map(m=>({c:m,at:Ys(m.entityId,e)})).sort((m,T)=>m.at-T.at);return{id:h,name:y,rows:v.map(m=>m.c)}},a=Object.entries(i).flatMap(([h,y])=>{let b=r(h,Vn(y?.name,h));return b===void 0?[]:[{room:b,floor:y?.floor_id??""}]}),s=n===void 0?void 0:a.find(h=>h.room.id===n)?.room,d=a.filter(h=>h.room!==s),l=Object.entries(e.floors??{}).map(([h,y])=>({id:h,name:Vn(y?.name,h)})),c=new Set(l.map(h=>h.id)),u=l.flatMap(h=>{let y=d.filter(b=>b.floor===h.id).map(b=>b.room);return y.length===0?[]:[{...h,rooms:y}]}),f=d.filter(h=>!c.has(h.floor)).map(h=>h.room);return f.length>0&&u.push({id:"",name:u.length===0?void 0:Vs,rooms:f}),{page:s,floors:u,none:r("",Gs)}}function au(t){return[...t.page===void 0?[]:[t.page],...t.floors.flatMap(e=>e.rooms),...t.none===void 0?[]:[t.none]]}var Ct=t=>` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()} `;function su(t,e){let n=Object.entries(e.areas??{}).map(([d,l])=>({id:d,said:Ct(Vn(l?.name,d))})).filter(d=>d.said.trim()!==""),i=Ct(typeof t.name=="string"?t.name:""),o=n.find(d=>d.said===i)??n.filter(d=>i.includes(d.said)).sort((d,l)=>l.said.length-d.said.length)[0];if(o!==void 0)return o.id;let r=new Map,a=0;for(let d of S(t)){let l=Pe(e,$(d));l===void 0||!Object.hasOwn(e.areas??{},l)||(a+=1,r.set(l,(r.get(l)??0)+1))}let s=[...r].sort((d,l)=>l[1]-d[1])[0];return s!==void 0&&s[1]>=2&&s[1]*2>a?s[0]:void 0}function du(t){return t?.state==="unavailable"?"Unavailable":void 0}function lu(t,e,n){let i=(o,r)=>o.trim().toLowerCase()===r.trim().toLowerCase();return n===void 0||!e.some(o=>i(o,t))||Ct(t).includes(Ct(n))?t:`${n} ${t}`}function Cu(t,e){if(e===t.start)return t;let{ticksBeforePaste:n,ticksHint:i,...o}=t,r=e==="map"&&o.forKind!==void 0&&o.forKind!=="ipad"?{...o,forKind:"iphone"}:o;return e==="shared"?{...r,start:e,owners:[],ticksBeforePaste:{owners:t.owners,...i===void 0?{}:{hint:i}}}:t.start==="shared"&&n!==void 0&&t.owners.length===0?{...r,start:e,owners:n.owners,...n.hint===void 0?{}:{ticksHint:n.hint}}:{...r,start:e,...i===void 0?{}:{ticksHint:i}}}function Du(t,e){let{note:n,made:i,...o}=t;return{...o,forKind:e,...t.start==="map"&&e!=="iphone"&&e!=="ipad"?{start:"empty"}:{}}}var Js="dialog.lib-new-page";function Qs(t){let e=new Set;for(let n of Object.keys(t?.states??{})){if(!Dt(t,n))continue;let i=Pe(t,n);i!==void 0&&e.add(i)}return Object.entries(t?.areas??{}).filter(([n])=>e.has(n)).map(([n,i])=>({id:n,name:typeof i?.name=="string"&&i.name.trim()!==""?i.name.trim():n})).sort((n,i)=>n.name.localeCompare(i.name))}function Rt(t,e){let n={controls:[],more:[]};if(e===void 0)return n;for(let[o,r]of Object.entries(t?.states??{})){if(!Dt(t,o)||Pe(t,o)!==e)continue;let a=r?.attributes?.friendly_name,s=typeof a=="string"&&a.trim()!==""?a.trim():o,d=o.slice(0,o.indexOf("."));(Bn.has(d)?n.controls:n.more).push({entityId:o,name:s})}let i=(o,r)=>o.name.localeCompare(r.name)||o.entityId.localeCompare(r.entityId);return n.controls.sort(i),n.more.sort(i),n}function Ge(t,e){let n=[...e.controls,...e.more].map(i=>i.entityId);return t.picked===void 0?e.controls.map(i=>i.entityId):n.filter(i=>t.picked.includes(i))}function Ru(t,e,n,i){let o=Ge(t,e),r=i?[...o.filter(d=>d!==n),n]:o.filter(d=>d!==n),{note:a,...s}=t;return{...s,picked:r}}var ua=12;function Ve(t){let e=t.speakers??[],n=e.map(r=>r.entity_id),i=e.filter(r=>r.on===!0).map(r=>r.entity_id),o=i.length===0?n:i;return(t.pickedSpeakers===void 0?o:n.filter(r=>t.pickedSpeakers.includes(r))).slice(0,ua)}function Eu(t,e,n){let i=Ve(t),{note:o,...r}=t;return{...r,pickedSpeakers:n?[...i.filter(a=>a!==e),e]:i.filter(a=>a!==e)}}var ha="wa-new-page-devices",Jn;function Mu(t){try{let e=(t??globalThis.localStorage)?.getItem(ha),n=e?JSON.parse(e):void 0;if(Array.isArray(n))return n.filter(i=>typeof i=="string")}catch{}return Jn===void 0?void 0:[...Jn]}function Nu(t,e){Jn=[...t];try{(e??globalThis.localStorage)?.setItem(ha,JSON.stringify(t))}catch{}}function Xs(t,e,n){let i=t.filter(o=>n?.(o.ownerId)!==!0);return e===void 0?i.map(o=>o.ownerId):i.filter(o=>e.some(r=>w(r,o.ownerId))).map(o=>o.ownerId)}var _u="Ticked like your last new page.",Ku="Ticked for the watch you just paired.";function Fu(t,e,n){return["watch","iphone","ipad"].flatMap(i=>{let o=t.filter(r=>U(r)===i);return Xs(o,e?.some(r=>o.some(a=>w(r,a.ownerId)))===!0?e:void 0,n)})}function Hu(t,e,n,i){return{name:t,busy:!1,owners:e,start:"empty",...n===void 0?{}:{ticksHint:n},...i===void 0?{}:{forKind:i}}}function qu(t,e,n,i){let o=i?e.filter(r=>w(r.ownerId,n)||t.owners.some(a=>w(a,r.ownerId))).map(r=>r.ownerId):t.owners.filter(r=>!w(r,n));return{...t,owners:o}}function fa(t,e){return t.start==="ready"?e.ready?.find(n=>n.kind===t.ready):void 0}function Et(t,e,n){let i=Le(t,e,n);return n.filter(o=>Gt(o,i)!==void 0&&t.owners.some(r=>w(r,o.ownerId)))}function Be(t,e){return t.fromPage===void 0?void 0:e.pages.find(n=>w(n.id,t.fromPage))}function Le(t,e,n){if(t.start==="map")return[t.forKind==="ipad"||t.forKind===void 0&&n.length>0&&n.every(hi)?"ipad":"iphone"];if(t.forKind!==void 0)return t.forKind==="both"?Zs(n).filter(r=>!t.made?.includes(r)):[t.forKind];let i=r=>["watch","iphone","ipad"].filter(a=>r.some(s=>U(s)===a)),o=i(n.filter(r=>t.owners.some(a=>w(a,r.ownerId))));if(o.length>0)return o;if(t.start==="page"){let r=Be(t,e)?.deviceKind;if(r!==void 0)return[r]}if(t.start==="shared"){let r=le(t.shared??"");if(r.ok&&r.share.deviceKind!==void 0)return[r.share.deviceKind]}return[i(n)[0]??"watch"]}function Zs(t){let e=Ut(t);return e.includes("ipad")?e:["iphone","watch"]}function ju(t,e,n){if(t.start!=="page")return!1;let i=Be(t,e)?.deviceKind;return i!==void 0&&i!==n}function Mt(t,e){if(t.name.trim()==="")return"Type a name to start.";if(t.start==="ready"){let n=fa(t,e);if(n===void 0)return"Pick a ready-made page.";if(!n.ready)return n.why??"Your home has nothing for this page yet.";let i=Yr(Et(t,e,e.devices??[]),n.kind);if(i!==void 0)return i}if(t.start==="room"){if(t.areaId===void 0)return"Pick a room.";if(Ge(t,Rt(e.hass,t.areaId)).length===0)return"Tick something in the room."}if(t.start==="music"){if(t.speakers===void 0)return ma(t);if(t.speakers.length===0)return"Home Assistant has no speaker yet.";if(Ve(t).length===0)return"Tick at least one speaker."}if(t.start==="page"&&(t.fromPage===void 0||Be(t,e)===void 0))return"Pick a page to start from.";if(t.start==="map"&&e.mapFloorId===void 0)return e.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(t.start==="shared"){let n=le(t.shared??"");if(!n.ok)return n.error}}function ed(t,e){let n=t.start==="shared"?le(t.shared??""):void 0,i=t.start==="page"?Be(t,e)?.item:n?.ok===!0?n.share.page:void 0;return i===void 0?[]:Ue(i,Et(t,e,e.devices??[]))}function zu(t,e,n,i){if(Mt(t,e)!==void 0)return;let o={page_id:n.toUpperCase(),name:t.name.trim(),device_kind:i},r=fa(t,e);if(r!==void 0)return{...o,...Qr(r,t.readyPicks)};if(t.start==="room"){let a=Et(t,e,e.devices??[]).filter(s=>Oe(s,i)).every(ze);return{...o,kind:"room",area_id:t.areaId,entity_ids:Ge(t,Rt(e.hass,t.areaId)),live:a}}if(t.start==="music")return{...o,kind:"music",entity_ids:Ve(t)}}function Uu(t,e,n,i,o){if(Mt(t,e)!==void 0)return;let r=t.name.trim(),a=n.toUpperCase();if(t.start==="map")return{schemaVersion:1,pages:[So(a,r,e.mapFloorId,void 0,i==="ipad")]};if(t.start==="shared"){let d=le(t.shared??"");return d.ok?{schemaVersion:1,pages:[Yt(la(d.share,t.sharedPicks??{},i),a,r)]}:void 0}if(t.start==="page"){let d=Be(t,e);return{schemaVersion:1,pages:[Yt(Ce(d.item,i),a,r)]}}if(t.start==="room"||t.start==="music"||t.start==="ready"){if(o===void 0)return;let d={states:e.hass?.states??{},...e.hass?.entities===void 0?{}:{entities:e.hass.entities}};return{schemaVersion:1,pages:[Dr(o,d)]}}let s={schemaVersion:1,pages:[td(a,r,i)]};return t.start==="auto"?jo(s,a):s}function td(t,e,n){let i=$i(t,e);return n==="ipad"?{...i,[fi]:36,...ue}:i}function nd(t,e,n){let i=Mt(t,e);if(i!==void 0)return i;let o=t.name.trim(),r=Le(t,e,n),a=Et(t,e,n),s=a.length===0?"on no device yet. Tick a device any time.":a.length===1?`on ${a[0].name}.`:`on ${a.length} devices.`;if(t.start==="room"){let d=Ge(t,Rt(e.hass,t.areaId)).length;return`${o}, ${d} ${d===1?"thing":"things"}, ${s}`}if(t.start==="music"){let d=Ve(t).length;return`${o}, ${d} ${d===1?"speaker":"speakers"}, ${s}`}if(t.start==="shared"){let d=le(t.shared??""),l=d.ok?Un(d.share,e.hass?.states??{}).tiles:0;return`${o}, ${l} ${l===1?"tile":"tiles"}, ${s}`}if(t.start==="ready")return`${o}, ${r.length>1?"a page for each, ":""}filled from your home, ${s}`;if(t.start==="map")return`${o}, a map page ${s}`;if(r.length>1){let[d,...l]=["watch","iphone","ipad"].filter(c=>r.includes(c)).map(c=>H(c,n));return`${o}, a page for the ${_([d,...l.map(c=>`one for the ${c}`)])}, ${s}`}return`${o}, ${t.start==="auto"?"an auto page":"a page"} ${s}`}var id={empty:"Empty",room:"Room",music:"Music",page:"From a page",auto:gn.kind,map:"Home map",shared:"Paste a page",ready:"Ready-made"};function pa(t,e,n){switch(t){case"empty":return"Add tiles yourself.";case"room":return"Everything in one room, already in place.";case"music":return"What plays, your speakers and search.";case"page":return"A copy of a page's tiles, to change on its own.";case"auto":return gn.note;case"map":return e??(n?"The whole screen is your home's live map.":"On the iPhone the whole page is your home's live map. The watch shows it as one tile.");case"shared":return"A page someone shared with you.";case"ready":return"Filled with your own devices."}}function od(t){return t==="room"?"home":t==="music"?"music":t==="page"?"duplicate":t==="auto"?"states":t==="map"?"place":t==="shared"?"paste":"grid"}function ga(t,e,n,i,o,r){return p`<label class="np-check" title=${n}>
    ${Nr(t.icons,t.hass?.states??{},n)}
    <span class="np-check-t"><span class="np-check-n">${i}</span><span class="np-check-k">${ot(P(n))}</span></span>
    <input type="checkbox" .checked=${Q(e)} ?disabled=${o} @change=${a=>r(a.target.checked)} />
    <span class="np-check-m" aria-hidden="true">${x("check")}</span>
  </label>`}function Yn(t,e,n){return p`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${t}</span>
    <span class="new-step-title">${e}</span>
    <span class="new-step-hint">${n}</span>
  </div>`}function rd(t){return t?p`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:p`<span class="pick-tick off" aria-hidden="true"></span>`}function ad(t,e,n){let i=Ut(e.devices),o=[...i.map(r=>[r,mi(H(r,e.devices))]),["both",i.length>2?"All three":"Both"]];return p`<div class="np-for">
      <div class="np-seg" role="radiogroup" aria-label="What the page is for">${o.map(([r,a])=>p`<button type="button" role="radio"
        class=${t.forKind===r?"on":""} aria-checked=${t.forKind===r?"true":"false"} data-for=${r} ?disabled=${t.busy}
        @click=${()=>n.onFor(r)}>${a}</button>`)}</div>
      ${t.forKind==="both"?p`<p class="np-none">${t.made!==void 0?"This makes the pages that are left":i.length>2?"All three makes three pages":"Both makes two pages"}, one for each. You can change them apart.</p>`:t.forKind==="ipad"?p`<p class="np-none">One page that fills the iPad. iPhone pages stand side by side there.</p>`:g}
    </div>`}function sd(t,e,n,i,o,r){return p`<button type="button" class="np-chip ${t?"on":""}" aria-pressed=${t?"true":"false"} data-owner=${e.ownerId}
    title=${r??g} style=${n===void 0?g:`--c:${n}`} ?disabled=${i} @click=${()=>o(!t)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${e.name}</span>
  </button>`}function dd(t,e,n){let i=t.forKind===void 0?void 0:Le(t,e,e.devices),o=(r,a)=>{let s=e.devices.filter(d=>U(d)===r&&(i===void 0||Gt(d,i)!==void 0));return s.length===0?g:p`<div class="np-group" role="group" aria-label=${a}>
      <span class="np-kind">${x(ve(r))}<span>${a}</span></span>
      <div class="np-chips">${s.map(d=>{let l=e.locked?.(d.ownerId);return sd(t.owners.some(c=>w(c,d.ownerId)),d,e.colorOf?.(d.ownerId),t.busy||l!==void 0,c=>n.onDevice(d.ownerId,c),l)})}</div>
    </div>`};return p`<div class="np-devices">${o("watch","Watches")}${o("iphone",pe("iPhones","Phones"))}${o("ipad","iPads")}</div>`}function ld(t,e,n){let i=Qs(e.hass);if(i.length===0)return p`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let o=Rt(e.hass,t.areaId),r=new Set(Ge(t,o)),a=s=>s.map(d=>ga(e,r.has(d.entityId),d.entityId,d.name,t.busy,l=>n.onEntity(d.entityId,l)));return p`<label class="np-area"><span>Room</span>
      <select ?disabled=${t.busy} @change=${s=>n.onArea(s.target.value)}>
        <option value="" ?selected=${t.areaId===void 0} disabled>Pick a room</option>
        ${i.map(s=>p`<option value=${s.id} ?selected=${s.id===t.areaId}>${s.name}</option>`)}
      </select></label>
    ${t.areaId===void 0?g:p`<div class="np-room">
      ${o.controls.length===0?p`<p class="np-none">Nothing to tap in this room.</p>`:a(o.controls)}
      ${o.more.length===0?g:p`<p class="np-more">More in this room</p>${a(o.more)}`}
    </div>`}`}function ma(t){return t.note?.kind==="err"?"Home Assistant did not say which speakers it has. Press Music to ask again.":"Looking for your speakers\u2026"}function cd(t,e,n){if(t.speakers===void 0)return p`<p class="np-none" role="status">${ma(t)}</p>`;if(t.speakers.length===0)return p`<p class="np-none">Home Assistant has no speaker yet. Add one there first.</p>`;let i=new Set(Ve(t)),o=i.size>=ua;return p`<div class="np-room">
    ${t.speakers.map(r=>ga(e,i.has(r.entity_id),r.entity_id,r.name,t.busy||o&&!i.has(r.entity_id),a=>n.onSpeaker(r.entity_id,a)))}
  </div>`}function pd(t,e){return t.deviceKind===void 0||!io(e)?t.name:`${t.name} (${H(t.deviceKind,e)})`}function ud(t,e,n){return e.pages.length===0?p`<p class="np-none">Your home has no page to start from yet.</p>`:p`<label class="np-area"><span>Page</span>
    <select ?disabled=${t.busy} @change=${i=>n.onFromPage(i.target.value)}>
      <option value="" ?selected=${t.fromPage===void 0} disabled>Pick a page</option>
      ${e.pages.map(i=>p`<option value=${i.id} ?selected=${t.fromPage!==void 0&&w(t.fromPage,i.id)}>${pd(i,e.devices)}</option>`)}
    </select></label>`}function hd(t,e,n,i){let o=t.name===""?t.entityId:`${t.name} (${t.entityId})`;return p`<label class="np-miss" title=${t.entityId}>
    <span class="np-miss-n">${o}</span>
    <select ?disabled=${n.busy} aria-label=${`Use for ${o}`} @change=${r=>i.onSharedPick(t.entityId,r.target.value)}>
      <option value="" ?selected=${e===""}>Leave it (shows as missing)</option>
      ${t.choices.map(r=>p`<option value=${r.entityId} ?selected=${r.entityId===e}>${r.name}</option>`)}
    </select>
  </label>`}function fd(t,e){let n=le(t.shared??"");return n.ok?Le(t,e,e.devices).flatMap(i=>we(Gn(n.share,i).leftOut,i,e.devices)):[]}function gd(t,e,n){let i=t.shared??"",o=i.trim()===""?void 0:le(i),r=e.hass?.states??{},a=o?.ok===!0?zn(o.share,r):[],s=d=>{let l=d.target,c=l.files?.[0];l.value="",c!==void 0&&c.text().then(u=>n.onShared(u))};return p`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${Q(i)} ?disabled=${t.busy} @input=${d=>n.onShared(d.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${t.busy} @change=${s} /></label>
      ${o===void 0?p`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:o.ok?p`<span class="np-none">${[da(Un(o.share,r)),...fd(t,e)].join(" ")}</span>`:p`<span class="np-none np-bad">${o.error}</span>`}
    </div>
    ${a.length===0?g:p`<div class="np-room np-misses">
      ${a.map(d=>hd(d,t.sharedPicks?.[d.entityId]??"",t,n))}
    </div>`}`}function Gu(t,e,n){let i=Mt(t,e),o=["empty","room","music","page","shared","auto","map"],r=e.devices.length>0,a=Le(t,e,e.devices).length,s=a>2?"Make all three pages":a>1?"Make both pages":"Make the page";return p`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>n.onClose()}
    @cancel=${d=>{d.preventDefault(),t.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${d=>{d.preventDefault(),i===void 0&&!t.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="new-head-note">${r?"Name it, tick its devices, pick a start.":"Name it, pick a start."}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${t.busy} @click=${()=>n.onClose()}>${x("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${Yn(1,"Name it","The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${Q(t.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${t.busy} @input=${d=>n.onName(d.target.value)} />
        </section>
        ${r?p`<section class="new-step np-step-devices">
          ${Yn(2,t.forKind===void 0?"Which devices":"What it is for",t.ticksHint??"The devices that show it. Change it any time.")}
          ${t.forKind===void 0?g:ad(t,e,n)}
          ${dd(t,e,n)}
          ${e.waitOuts??g}
        </section>`:g}
        <section class="new-step step-shapes">
          ${Yn(r?3:2,"How it starts","Empty, from something you have, or a ready-made page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${o.map(d=>{let l=t.start===d,c=d==="map"&&e.mapFloorId===void 0;return p`<button type="button" class="shape-card np-start ${l?"on":""}" role="radio" aria-checked=${l?"true":"false"}
                data-start=${d} ?disabled=${t.busy||c} title=${pa(d,e.mapRefusal,t.forKind==="ipad")} @click=${()=>n.onStart(d)}>
                ${d==="map"?Oo("ALPHA"):g}
                <span class="shape-arts">${x(od(d))}</span>
                <span class="shape-card-name">${id[d]}</span>
                <span class="shape-card-note np-start-n">${pa(d,d==="map"?e.mapRefusal:void 0,t.forKind==="ipad")}</span>
                ${rd(l)}
              </button>`})}
          </div>
          ${t.start==="room"?ld(t,e,n):t.start==="music"?cd(t,e,n):t.start==="page"?ud(t,e,n):t.start==="shared"?gd(t,e,n):g}
          ${ta({pages:e.ready,on:t.start==="ready"?t.ready:void 0,picks:t.readyPicks,kinds:Le(t,e,e.devices),busy:t.busy,icons:e.icons,onPage:n.onReady,onPick:n.onReadyPick,...e.readyPicture===void 0?{}:{picture:e.readyPicture},...e.readyPictureKey===void 0?{}:{pictureKey:e.readyPictureKey}})}
        </section>
        ${ed(t,e).map(d=>p`<p class="lt-line warn" role="status">${d}</p>`)}
        ${t.note===void 0?g:p`<p class="lt-line ${t.note.kind}" role="status">${t.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${nd(t,e,e.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${i!==void 0||t.busy} title=${i??s}>${t.busy?"Making\u2026":s}</button>
      </div>
    </form>
  </dialog>`}function Vu(t){let e=t?.querySelector?.(Js);e&&(!e.open&&typeof e.showModal=="function"&&e.showModal(),e.querySelector("input.new-name")?.select())}var Bu=R`
  ${_r}
  ${na}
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
`;var wa=3;function ya(t,e){return $e(t,e)!=="ipad"&&!L(t.item.dynamicConfig)}function ba(t,e,n){let i=Re(t,"pages",e);if(i===void 0||!ya(i,n))return[];let o=$e(i,n);return t.pages.filter(r=>!w(r.id,e)&&$e(r,n)===o&&ya(r,n))}function va(t,e={}){let n=36/t.length,i=h=>t.some(y=>w(We(y)??"",h)),o=[],r=[],a=[],s={id:"",items:[]};t.forEach((h,y)=>{let b=xn(h,"ipad",e);o.push(...b.leftOut);let v=[];for(let D of b.tiles){let k=bd(D,i)?"joined":De(s,$(D))!==void 0?"twice":void 0;k!==void 0?o.push({name:Fe(D,e),why:k}):(s={...s,items:[...S(s),D]},v.push(lt(D,i)))}let m=wd(Ne({...h,items:St(v,h,"iphone")}),a);a.push(...Qn(m));let T=yd(m,t[0].dress),K=y*n;r.push({...vd(h),gridCol:K,gridRow:0,colSpan:n,rowSpan:1});for(let[D,k]of md(S(T))){let[V,B]=[k.col,k.col+k.colSpan].map(Fa=>Math.floor(Fa*n/12+.5));r.push({...st(D),gridCol:K+V,colSpan:B-V,gridRow:k.row+1,rowSpan:k.rowSpan})}}),r.sort((h,y)=>Number(h.gridRow)-Number(y.gridRow)||Number(h.gridCol)-Number(y.gridCol));let{mapPage:d,slideRightAway:l,watchFitToScreen:c,...u}=Ne({...t[0],items:[]}),f=e.name?.trim();return{page:he({...u,...f?{name:f}:{},groups:a,items:r,...ue},"ipad"),leftOut:o}}var ka=t=>P($(t))==="divider"||ke(t)?.id==="head";function md(t){let e=t.map(n=>[n,{...te(n)}]);for(let[n,i]of e){let o=i.row+i.rowSpan,r=e.map(([,a])=>a).filter(a=>a!==i);if(!(i.rowSpan===1||!ka(n)||r.some(a=>a.row<o&&a.row+a.rowSpan>i.row))){for(let a of r)a.row>=o&&(a.row-=i.rowSpan-1);i.rowSpan=1}}return e}function yd(t,e){if(t.dress===e)return t;let n=i=>"dress"in i||ka(i)?i:{...i,dress:t.dress||"none"};return{...t,items:S(t).map(n)}}var Qn=t=>Array.isArray(t.groups)?t.groups:[];function wd(t,e){let n=a=>L(a)&&typeof a.id=="string"?a.id:void 0,i=e.map(n),o=Qn(t).map(n).filter(a=>a!==void 0&&i.some(s=>s!==void 0&&w(s,a))).map(a=>[a,Pi().toUpperCase()]);if(o.length===0)return t;let r=a=>typeof a=="string"?o.find(([s])=>w(s,a))?.[1]:void 0;return{...t,groups:Qn(t).map(a=>r(n(a))===void 0?a:{...a,id:r(n(a))}),items:S(t).map(a=>r(a.groupId)===void 0?a:{...a,groupId:r(a.groupId)})}}function bd(t,e){let n=$(t),i=P(n)==="page"||P(n)==="show_page"?it(n):void 0;return i!==void 0&&e(i)}function vd(t){let e=typeof t.name=="string"&&t.name!==""?t.name:"Page";return{...Zi({face:"head",device:"iphone",name:e}),live:{face:"head",set:{count:!1}}}}var kd=210,xd="dialog.lib-copy-kind",xa=t=>p`<p class="lt-line warn" role="status">${t}</p>`;function Pd(t,e,n,i,o){let r=i.flatMap(a=>a.off?[]:n?.pages.find(s=>w(s.id,a.itemId))?.owners??[]);return Ue({...t,items:qe(t,e)},o.filter(a=>r.some(s=>w(s,a.ownerId))))}var Pa=class{constructor(e,n){this.host=e;this.input=n;e.addController(this)}hostUpdated(){if(this.form===void 0)return;let n=this.host.renderRoot?.querySelector?.(xd);n&&!n.open&&typeof n.showModal=="function"&&n.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(e,n=vn($e(e,this.input().devices),this.input().devices)[0]){if(n===void 0)return;let i=this.input();this.form=kr(e,n,Tt(n,i.devices,i.locked)),this.from=e,this.look(this.form,i),this.host.requestUpdate()}look(e,n){let i=this.from?.item;if(i===void 0)return;let o=(e.beside??[]).flatMap(s=>{let d=n.library===void 0?void 0:Re(n.library,"pages",s)?.item;return d===void 0?[]:[d]}),r=this.options(n,e.kind),a=o.length===0?He(i,e.kind,r):va([i,...o],{...r,name:e.joinName??this.prefilledName(e,n)});this.seen={page:a.page,leftOut:we(a.leftOut,e.kind,n.devices)}}prefilledName(e,n){let i=(e.beside??[]).map(o=>(n.library===void 0?void 0:Re(n.library,"pages",o)?.name)??"");return $r([e.name,...i])}setBeside(e,n){let i=Pr(e,n);this.look(i,this.input()),this.set(i)}openTiles(e,n,i,o=vn(n,this.input().devices)[0]){i.length===0||o===void 0||(this.form={what:"tiles",page:e,tileIds:[...i],kind:o,busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let e=this.form;if(e===void 0)return g;let n=this.input(),i=e.what==="page"?`Copy ${e.name} to ${tt(H(e.kind,n.devices))}`:`Copy ${this.tilesName(e,n)} to which ${H(e.kind,n.devices)} page?`;return p`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${i} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${i}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${x("close")}</button></div>
        ${e.done!==void 0?this.renderDone(e.done,n):e.what==="page"?this.renderPage(e,n):this.renderTiles(e,n)}
      </div>
    </dialog>`}renderPage(e,n){let i=Tt(e.kind,n.devices,n.locked),o=H(e.kind,n.devices),r=Pn(e,i,n.admin),a=e.kind==="watch",s=e.kind==="ipad",d=n.library?.pages.some(c=>w(c.id,e.itemId)&&c.deviceKind==="ipad")===!0,l=this.seen===void 0?void 0:n.picture?.(this.seen.page,e.kind,a?132:s?kd:112);return p`<div class="new-body ck-page ${s?"pad":""}">
        ${l===void 0?g:p`<div class="ck-pic ${a?"watch":""}">${l}</div>`}
        <div class="ck-words">
          ${s?this.renderBeside(e,n):g}
          ${e.beside===void 0?p`<p>You get a new ${o} page with the same tiles, arranged for the ${a?"small":d?"smaller":"bigger"} screen.</p>
              <p>After that they are two pages. A change to one never touches the other.</p>`:p`<p>You get a new ${o} page with ${e.beside.length>1?"the three pages":"both pages"} side by side, each under its name.</p>
              <label class="ck-name"><span>Name</span><input type="text" .value=${Q(e.joinName??this.prefilledName(e,n))} maxlength="80" ?disabled=${e.busy}
                @input=${c=>this.set(Sr(e,c.target.value))} /></label>
              <p>After that it is a page of its own. A change to it never touches the others.</p>`}
          ${(this.seen?.leftOut??[]).map(c=>p`<p class="ck-left">${c}</p>`)}
          ${i.length===0?p`<p class="ck-left">Your home has no ${o} that can take it yet. The copy waits in your pages.</p>`:p`<div class="ck-devs" role="group" aria-label="Show it on">${un(i.map(c=>({ownerId:c.ownerId,name:c.name,kind:c.kind,color:n.colorOf?.(c.ownerId),on:e.owners.some(u=>w(u,c.ownerId)),title:`Show the copy on ${c.name}`,busy:e.busy}))).map(c=>hn(c,(u,f)=>this.set(xr(e,i,u,f))))}</div>`}
          ${this.pageOff(e,n).map(xa)}
          ${e.note===void 0?g:p`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${r??g}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${e.busy||r!==void 0||n.store===void 0}
          title=${r??"Make the copy"} @click=${()=>{this.makePage(e)}}>${e.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}renderBeside(e,n){let i=n.library===void 0?[]:ba(n.library,e.itemId,n.devices);if(i.length===0)return g;let o=e.beside,r=(d,l,c)=>p`<button type="button" role="radio" class=${d?"on":""}
      aria-checked=${d?"true":"false"} ?disabled=${e.busy} @click=${()=>{d||this.setBeside(e,c)}}>${l}</button>`,a=(o?.length??0)>=wa-1,s=un(i.map(d=>{let l=o?.some(c=>w(c,d.id))===!0;return{ownerId:d.id,name:d.name,kind:"iphone",color:void 0,on:l,busy:e.busy,title:l?`Take ${d.name} away`:`Put ${d.name} beside it`,...a&&!l?{stuck:"Three pages fill the screen."}:{}}}));return p`<div class="ck-ways" role="radiogroup" aria-label="How it fills the iPad">
        ${r(o===void 0,"Fill the screen",void 0)}${r(o!==void 0,"Beside other pages",[])}</div>
      ${o===void 0?g:p`<div class="ck-devs ck-beside" role="group" aria-label="Beside it">${s.map(d=>hn(d,(l,c)=>this.setBeside(e,c?[...o,l]:o.filter(u=>!w(u,l)))))}</div>`}`}pageOff(e,n){return this.seen===void 0?[]:Ue(this.seen.page,n.devices.filter(i=>e.owners.some(o=>w(o,i.ownerId))))}async makePage(e){let n=this.input();if(n.store===void 0||e.busy)return;let i={...e,busy:!0};this.set(i);let o=await Tr(n.store,e,n.devices,n.admin,this.prefilledName(e,n)),r=this.pageOff(e,n);this.form===i&&this.set(o.done===void 0?o:{...o,done:{...o.done,leftOut:[...o.done.leftOut,...r]}})}renderTiles(e,n){let i=H(e.kind,n.devices),o=qe(e.page,e.tileIds),{leftOut:r}=He({...e.page,id:"",items:o},e.kind,this.options(n,e.kind)),a=r.length===o.length,s=n.library===void 0||a?[]:Lr(n.library,e.kind,o,n.devices);return p`<div class="new-body">
        ${we(r,e.kind,n.devices).map(d=>p`<p class="ck-left">${d}</p>`)}
        ${a?g:s.length===0?p`<p class="ck-left">Your home has no ${i} page these can go on yet. Make one with New page, or copy the whole page.</p>`:p`<div class="ck-list">${s.map(d=>p`<button type="button" class="ck-to" ?disabled=${d.off||e.busy} @click=${()=>{this.makeTiles(e,d.itemId)}}>
              ${x(ve(e.kind))}<span>${d.name}</span><small>${d.where}</small></button>`)}</div>
            ${Pd(e.page,e.tileIds,n.library,s,n.devices).map(xa)}`}
        ${e.note===void 0?g:p`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
      </div>`}async makeTiles(e,n){let i=this.input();if(i.store===void 0||e.busy)return;let{note:o,...r}=e,a={...r,busy:!0};this.set(a);let s=await Ar(i.store,e.page,e.tileIds,n,e.kind,this.options(i,e.kind));this.form===a&&this.set(s.ok?{...r,done:{itemId:n,said:Ir(s,this.tilesName(e,i)),leftOut:we(s.leftOut,e.kind,i.devices)}}:{...r,note:{kind:"err",text:`Not copied. ${s.text}`}})}renderDone(e,n){return p`<div class="new-body ck-done" role="status">
        <p>${e.said}</p>
        ${e.leftOut.map(i=>p`<p class="ck-left">${i}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),n.onOpen(e.itemId)}}>Open it</button>
      </div>`}tilesName(e,n){return Or(qe(e.page,e.tileIds),this.options(n,e.kind))}options(e,n){return{...e.library===void 0?{}:{hasPage:Wr(e.library,n)},...e.nameOf===void 0?{}:{nameOf:e.nameOf}}}set(e){this.form=e,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},bh=R`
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
`;var Ye=236,Xn=86,Ta={topCenter:-90,topRight:-45,rightCenter:0,bottomRight:45,bottomCenter:90,bottomLeft:135,leftCenter:180,topLeft:-135},Nt=["topCenter","topRight","rightCenter","bottomRight","bottomCenter","bottomLeft","leftCenter","topLeft"];function $d(t,e){if(Math.hypot(t,e)<44)return;let n=Math.atan2(e,t)*180/Math.PI,i,o=1/0;for(let[r,a]of Object.entries(Ta)){let s=Math.abs((n-a+540)%360-180);s<o&&(o=s,i=r)}return i}function Sd(t,e){let n=[];for(let i of e){let o=t===void 0?void 0:so(t,i)?.menus?.entity,r=t===void 0?void 0:rn(t,o),a=n.find(s=>s.menuId===void 0?r===void 0:r!==void 0&&w(s.menuId,r.id));a!==void 0?a.owners.push(i):n.push({menuId:r?.id,name:r?.name??"The app's own menu",owners:[i]})}return n}function La(t){let e=Ee(t);return sn(e)===void 0?"all":e}function Td(t){return`${sn(La(t))?.label??"All"} menu`}function Ld(t){return Ee(t)!==""}function Zn(t,e,n){if(!ye(e).includes(n))return yt(t,n);let i={list:"entity",entityId:n};return dn(t,i,structuredClone(Me(e,i)))}function $a(t,e){if(ye(t).includes(e))return t;let n=structuredClone(cn(t,Ee(e)));return n.length===0?bo(t,e):dn(t,{list:"entity",entityId:e},n)}function Je(t,e,n){let i=r=>ye(r).includes(n);if(i(t)!==i(e))return!1;if(!i(t))return!0;let o={list:"entity",entityId:n};return JSON.stringify(Me(t,o))===JSON.stringify(Me(e,o))}function _t(t){return t.length<=1?t[0]??"":`${t.slice(0,-1).join(", ")} and ${t[t.length-1]}`}var ei=class t{constructor(){this.held=new Map;this.pending=new Map;this.reading=new Set;this.listeners=new Set;this.saving=!1;this.made=new Map;this.waiting=[];this.making=!1}listen(e){return this.listeners.add(e),()=>this.listeners.delete(e)}changed(){this.making||(this.waiting=this.waiting.filter(e=>!e()));for(let e of[...this.listeners])e()}get dirty(){return this.pending.size>0}static keyOf(e){return e.menuId===void 0?`app:${e.owners.map(n=>n.toUpperCase()).join(",")}`:e.menuId.toUpperCase()}get waits(){return this.making}heldDocument(e){return this.held.get(e.toUpperCase())?.document}documentOf(e){let n=this.pending.get(t.keyOf(e));return n!==void 0?n.document:e.menuId===void 0?an():this.heldDocument(e.menuId)}follow(e,n,i,o){let r=n.toUpperCase(),a=this.held.get(r);a!==void 0&&(i===void 0||a.revision>=i)||this.pending.has(r)||this.saving||this.reading.has(r)||(this.reading.add(r),ct(e,"menus",n).then(s=>{this.held.set(r,{revision:s.revision,document:s.document}),this.changed()},s=>o(ie(s))).finally(()=>this.reading.delete(r)))}ownElsewhere(e,n,i){let o=this.documentOf(n);if(o===void 0)return[];let r=t.keyOf(n);return e.filter(a=>{if(t.keyOf(a)===r)return!1;let s=this.documentOf(a);return s!==void 0&&ye(s).includes(i)&&!Je(s,o,i)})}editEvery(e,n,i,o,r=!1,a){if(this.making)return!1;let s=e.map(f=>this.documentOf(f)),d=e.findIndex(f=>t.keyOf(f)===t.keyOf(n));if(d<0||s.some(f=>f===void 0))return!1;let l=r?new Set:new Set(this.ownElsewhere(e,n,i).map(f=>t.keyOf(f))),c=o(s[d]),u=[];return e.forEach((f,h)=>{if(l.has(t.keyOf(f)))return;let y=s[h],b=h===d?c:Zn(y,c,i);h!==d&&Je(y,b,i)||this.put(f,i,y,b)&&u.push({set:f,before:y,after:b})}),u.length===0?!1:(this.noteStep(i,u,a),this.changed(),!0)}endRun(){this.run=void 0}noteStep(e,n,i){let o=i===void 0?void 0:`${e}|${i}|${n.map(a=>t.keyOf(a.set)).join("|")}`;if(o!==void 0&&this.run?.key===o){this.run.parts.forEach((a,s)=>{a.after=n[s].after});return}this.run=o===void 0?void 0:{key:o,parts:n};let r=a=>()=>{this.run=void 0;for(let s of n)this.waiting.push(()=>this.restore(s.set,e,s[a]));this.changed()};this.onStep?.({back:r("before"),again:r("after")})}restore(e,n,i){let o=e.menuId===void 0?this.made.get(t.keyOf(e)):void 0,r=o===void 0?e:{...e,menuId:o},a=this.documentOf(r);return a===void 0?!1:(Je(a,i,n)||this.put(r,n,a,Zn(a,i,n)),!0)}put(e,n,i,o){if(o===i)return!1;let r=t.keyOf(e);e.menuId===void 0&&this.made.delete(r);let a=this.pending.get(r),s=a?.base??(e.menuId===void 0?void 0:this.held.get(r)?.revision);if(e.menuId!==void 0&&s===void 0)return!1;let d=new Set(a?.entities??[]);d.add(n);let l=e.menuId===void 0?an():this.held.get(r).document;return!this.saving&&[...d].every(c=>Je(o,l,c))?(this.pending.delete(r),!0):(this.pending.set(r,{menuId:e.menuId,owners:[...e.owners],document:o,base:s,entities:d}),!0)}discard(){return this.saving||this.pending.size===0?!1:(this.pending.clear(),this.run=void 0,this.waiting=[],this.changed(),!0)}async save(e,n){if(this.saving||this.pending.size===0)return;this.saving=!0,this.changed();let i=[];try{for(let[o,r]of[...this.pending]){this.making=r.menuId===void 0;let a=r.menuId===void 0?await this.makeMenu(e,n,o,r):await this.saveMenu(e,n,o,r);this.making=!1;let s=this.pending.get(o);if(a!==void 0)i.push(a);else if(s===r)this.pending.delete(o);else if(s!==void 0){let d=this.held.get(o);d!==void 0&&this.pending.set(o,{...s,base:d.revision,document:Sa(d.document,s.document,s.entities)})}}}finally{this.making=!1,this.saving=!1,this.changed()}return i.length===0?void 0:`The quick menu was not saved. ${i.join(" ")}`}async saveMenu(e,n,i,o){let r=o.menuId,a=o.document,s=o.base;for(let d=0;d<2;d++)try{let l=await n.saveItem("menus",r,s,vo(a));this.held.set(i,{revision:l.revision,document:a});return}catch(l){if(d>0||pt(l)!=="conflict")return ie(l);try{let c=await ct(e,"menus",r);a=Sa(c.document,o.document,o.entities),s=c.revision,this.held.set(i,{revision:c.revision,document:c.document})}catch(c){return ie(c)}}}async makeMenu(e,n,i,o){let[r,...a]=o.owners;if(r===void 0)return;let s=await n.createMenu("entity","Entity quick menu",nr("entity",o.document),r);if(!s.ok)return s.text;this.made.set(i,s.reply.id),await ct(e,"menus",s.reply.id).then(d=>{this.held.set(s.reply.id.toUpperCase(),{revision:d.revision,document:d.document})},()=>{});for(let d of a){let l=await n.pickMenu(d,"entity",s.reply.id);if(!l.ok)return l.text}}};function Sa(t,e,n){return[...n].reduce((i,o)=>Zn(i,e,o),t)}var I=new ei,C=class extends ii{constructor(){super(...arguments);this.entityId="";this.owners=[];this.devices=[];this.device="";this.targets=po;this.catalogKnown=!1;this.statusPagesKnown=!1;this.httpLibrary=void 0;this.dragged=!1;this.uiState=new Map;this.symbols=new To(()=>this.requestUpdate())}connectedCallback(){super.connectedCallback(),this.unlisten=I.listen(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this.unlisten?.(),this.unlisten=void 0}willUpdate(n){n.has("entityId")&&n.get("entityId")!==void 0&&(this.selected=void 0,this.note=void 0)}updated(){let n=this.hass;if(n!==void 0)for(let i of this.sets()){if(i.menuId===void 0)continue;let o=this.library===void 0?void 0:rn(this.library,i.menuId)?.revision;I.follow(n,i.menuId,o,r=>{this.note=r})}}sets(){return Sd(this.library,this.owners)}shownSet(){let n=this.sets(),i=r=>{let a=I.documentOf(r);return a!==void 0&&ye(a).includes(this.entityId)},o=n.find(r=>r.owners.some(a=>w(a,this.device)));return o!==void 0&&i(o)?o:n.find(i)??o??n[0]}documentOf(n){return I.documentOf(n)}edit(n,i,o=!1,r){return this.note=void 0,I.editEvery(this.sets(),n,this.entityId,i,o,r)}viewHost(n,i){let o=this.hass,r=this.icons;if(!(o===void 0||r===void 0))return{hass:o,icons:r,symbols:this.symbols,document:i,targets:this.targets,catalogKnown:this.catalogKnown,...this.httpLibrary===void 0?{}:{httpLibrary:this.httpLibrary},statusPagesKnown:this.statusPagesKnown,get busy(){return I.waits},uiState:this.uiState,screen:{width:205,height:251},scale:1,switcherPages:[],edit:(a,s)=>this.edit(n,a,!1,s),endCoalesce:()=>I.endRun(),requestUpdate:()=>this.requestUpdate()}}render(){let n=this.entityId;if(!Ld(n)||this.hass===void 0)return g;let i=this.sets();if(i.length===0)return p`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;let o=this.shownSet()??i[0],r=this.documentOf(o),a=Td(n);if(r===void 0||i.some(k=>I.documentOf(k)===void 0))return p`<p class="qm-line">Reading the menu…</p>`;let s=ye(r).includes(n),d={list:"entity",entityId:n},l=s?Me(r,d):cn(r,Ee(n)),c=Io("Which menu",s?"own":"type",[["type",a],["own","Its own menu"]],k=>{k==="own"?this.edit(o,V=>$a(V,n)):this.edit(o,V=>yt(V,n)),this.selected=void 0}),u=this.viewHost(o,r),f=s&&this.selected!==void 0?l.find(k=>w(oe(k),this.selected)):void 0,h=i.filter(k=>Je(I.documentOf(k),r,n)),y=gt(h.flatMap(k=>k.owners),this.devices),b=this.entityName(),v=I.ownElsewhere(i,o,n),m=gt(v.flatMap(k=>k.owners),this.devices),T=m.length===1,K=i.filter(k=>!h.includes(k)&&!v.includes(k)),D=gt(K.flatMap(k=>k.owners),this.devices);return p`
      <div class="qm-mode">${c}</div>
      <div class="qm-grid ${s?"own":"type"}">
        ${this.renderRing(o,r,l,s)}
        ${this.renderList(o,r,l,s)}
      </div>
      ${s?p`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${f!==void 0&&u!==void 0?this.renderSlotCard(u,o,d,f):g}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${b}${y.length===0?"":p`, on ${_t(y)}`}.</p>
          <button type="button" class="pe-btn" @click=${()=>{this.edit(o,k=>yt(k,n)),this.selected=void 0}}>
            ${x("undo")}<span>Back to the ${a.toLowerCase()}</span></button>
        </div>
        ${K.length===0?g:p`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${D.length===0?"Some devices":_t(D)} still ${D.length===1?"uses":"use"} the ${a.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>k)}>
            ${x("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(o,v,m,T)}`:p`
        <p class="qm-line">${La(n)==="all"?"This tile uses the All menu":`Every ${a.replace(/ menu$/,"").toLowerCase()} uses the ${a.toLowerCase()}`}.${i.length===1?p` It is part of ${o.name}${y.length===0?"":p`, on ${_t(y)}`}.`:g}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>$a(k,n))}>
            ${x("plus")}<span>Give it its own menu</span></button>
          ${o.menuId===void 0||i.length>1?g:p`<button type="button" class="pe-btn"
            @click=${()=>{lr(void 0,dr("menus",o.menuId))}}>
            ${x("radial")}<span>Edit the ${a.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(o,v,m,T)}`}
      ${this.note===void 0?g:p`<p class="qm-line warn" role="alert">${this.note}</p>`}`}renderElsewhere(n,i,o,r){if(i.length===0)return g;let a=o.length===0?"Some devices have their":`${_t(o)} ${r?"has its":"have their"}`;return p`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${a} own menu for this. Your edits leave ${r?"it as it is":"them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${()=>this.edit(n,s=>s,!0)}>
        ${x("duplicate")}<span>${r?"Make it the same too":"Make them the same too"}</span></button>
    </div>`}entityName(){let n=this.hass?.states[this.entityId]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:this.entityId}slotName(n,i){let o=this.hass===void 0?void 0:{hass:this.hass,targets:this.targets,document:n};return o===void 0?"":$t(o,i)}pick(n,i,o,r){if(!i)return;if(r!==void 0){let s=oe(r);this.selected=w(s,this.selected)?void 0:s;return}let a;this.edit(n,s=>{let d=uo(s,{list:"entity",entityId:this.entityId},{position:o,targets:this.targets});return a=d.id,d.document}),a!==void 0&&(this.selected=a,this.actionsOpen=a)}move(n,i,o){this.edit(n,r=>fo(r,{list:"entity",entityId:this.entityId},i,o))}onDotDown(n,i){if(n.button!==0)return;let o=n.currentTarget.closest(".qm-ring");o!==null&&(this.press={id:i,pointerId:n.pointerId,x:n.clientX,y:n.clientY,ring:o},n.currentTarget.setPointerCapture(n.pointerId))}onDotMove(n){let i=this.press;if(i===void 0||i.pointerId!==n.pointerId||this.drag===void 0&&Math.hypot(n.clientX-i.x,n.clientY-i.y)<5)return;let o=i.ring.getBoundingClientRect(),r=n.clientX-o.left,a=n.clientY-o.top;this.drag={id:i.id,x:r,y:a,to:$d(r-Ye/2,a-Ye/2)}}onDotUp(n,i){let o=this.press;if(o===void 0||o.pointerId!==n.pointerId)return;let r=this.drag;this.press=void 0,this.drag=void 0,r!==void 0&&(this.dragged=!0,r.to!==void 0&&(this.move(i,r.id,r.to),this.selected=r.id))}onDotCancel(){this.press=void 0,this.drag=void 0}onDotKey(n,i,o){let r=n.key==="ArrowRight"||n.key==="ArrowDown"?1:n.key==="ArrowLeft"||n.key==="ArrowUp"?-1:0;if(r===0||typeof o.position!="string")return;n.preventDefault();let a=Nt.indexOf(o.position);a<0||this.move(i,oe(o),Nt[(a+r+Nt.length)%Nt.length])}renderRing(n,i,o,r){let a=this.icons,s=Ye/2,d=r?this.drag:void 0,l=u=>{let f=(Ta[u]??0)*Math.PI/180;return{x:s+Xn*Math.cos(f),y:s+Xn*Math.sin(f)}},c=ln().map(u=>({position:u,slot:o.find(f=>f.position===u)}));return p`<div class="qm-ring ${d===void 0?"":"dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${Ye} ${Ye}`} aria-hidden="true"><circle cx=${s} cy=${s} r=${Xn}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${d?.to===void 0?g:p`<span class="qm-drop" style=${`left:${l(d.to).x}px;top:${l(d.to).y}px`} aria-hidden="true"></span>`}
      ${wt(c,u=>u.slot===void 0?`free:${u.position}`:`slot:${oe(u.slot)}`,({position:u,slot:f})=>{let{x:h,y}=l(u),b=mt(u).toLowerCase();if(f===void 0)return r?p`<button type="button" class="qm-dot free" style=${`left:${h}px;top:${y}px`}
              title=${`Add a slot at ${b}`} aria-label=${`Add a slot at ${b}`}
              @click=${()=>this.pick(n,r,u,void 0)}>${x("plus")}</button>`:p`<span class="qm-dot empty" style=${`left:${h}px;top:${y}px`} aria-hidden="true"></span>`;let v=Pt(f),m=oe(f),T=r&&w(m,this.selected),K=this.slotName(i,f),D=a===void 0?g:mn({icons:a},v.icon,18,v.color);if(!r)return p`<span class="qm-dot ro" style=${`left:${h}px;top:${y}px;--c:${v.color}`} title=${`${K}, ${b}`}>${D}</span>`;let k=d!==void 0&&w(d.id,m),V=k?{x:d.x,y:d.y}:{x:h,y};return p`<button type="button" class="qm-dot ${T?"on":""} ${k?"held":""} ${f.isVisible===!1?"off":""}"
            style=${`left:${V.x}px;top:${V.y}px;--c:${v.color}`}
            title=${`${K}, ${b}. Drag to move it.`} aria-label=${`${K}, ${b}. The arrow keys move it.`} aria-pressed=${T?"true":"false"}
            @pointerdown=${B=>this.onDotDown(B,m)} @pointermove=${B=>this.onDotMove(B)}
            @pointerup=${B=>this.onDotUp(B,n)} @pointercancel=${()=>this.onDotCancel()}
            @keydown=${B=>this.onDotKey(B,n,f)}
            @click=${()=>{if(this.dragged){this.dragged=!1;return}this.pick(n,r,u,f)}}>${D}</button>`})}
    </div>`}renderList(n,i,o,r){let a=ln().flatMap(s=>{let d=o.find(l=>l.position===s);return d===void 0?[]:[{position:s,slot:d}]});return p`<ul class="qm-list">
      ${a.map(({position:s,slot:d})=>{let l=mt(s),c=l.charAt(0)+l.slice(1).toLowerCase(),u=Pt(d),f=r&&w(oe(d),this.selected),h=p`<i class="qm-c" style=${`--c:${u.color}`}></i><b>${this.slotName(i,d)}</b><small>${c}${d.isVisible===!1?", hidden":""}</small>`;return p`<li>${r?p`<button type="button" class="qm-row ${f?"on":""} ${d.isVisible===!1?"off":""}" aria-pressed=${f?"true":"false"} @click=${()=>this.pick(n,r,s,d)}>${h}</button>`:p`<div class="qm-row ro">${h}</div>`}</li>`})}
      ${a.length===0?p`<li class="qm-line">${r?"No slots yet. Click a + on the ring to add one.":"This menu is empty."}</li>`:g}
    </ul>`}renderSlotCard(n,i,o,r){let a=oe(r),s=Pt(r),d=Xo(r),l=co(r),c=r.isVisible!==!1,u=typeof r.position=="string"?mt(r.position):"",f=er(n,o,r),h=w(this.actionsOpen,a)||!f.known,y=this.icons===void 0?g:mn({icons:this.icons},s.icon,16,s.color),b=Zo(n,o,r),v=b.flatMap(m=>m.tiles).find(m=>m.raw===l)?.label??lo(l);return p`<div class="qs" aria-label=${`Slot: ${$t(n,r)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${s.color}`}>${y}</span>
        <span class="qs-title"><b>${$t(n,r)}</b><small>${u.charAt(0)+u.slice(1).toLowerCase()}${c?"":", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${c?"":"off"}" aria-pressed=${c?"false":"true"}
          title=${c?"Shown on the watch. Click to hide it.":"Hidden on the watch. Click to show it."}
          aria-label=${c?"Hide on the watch":"Show on the watch"}
          @click=${()=>this.edit(i,m=>go(m,o,a,!c))}>${x(c?"show":"hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${()=>{this.edit(i,m=>ho(m,o,a)),this.selected=void 0}}>${x("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${h?p`${f.known?g:p`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${Jo(n.icons,l,b,m=>{this.edit(i,T=>wo(T,o,a,m,n.targets)),this.actionsOpen=void 0})}
            <button type="button" class="qs-change" @click=${()=>{this.actionsOpen=void 0}}>Done</button>`:p`<button type="button" class="qs-action" aria-expanded="false" @click=${()=>{this.actionsOpen=a}}>
              <span class="qs-glyph sm" style=${`--c:${s.color}`}>${y}</span><b>${v}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${f.fields}</div>
      </div>
      ${f.voice===void 0?g:p`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${f.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${Eo({icons:n.icons,symbols:n.symbols},typeof r.icon=="string"?r.icon:"",m=>this.edit(i,T=>mo(T,o,a,m)),`qm:icon:${a}`,{plainNames:!0,tint:typeof r.color=="string"?r.color:d?.color})}</div>
          <div class="ts-no-alpha ts-stack">${Wo("Color",typeof r.color=="string"?r.color:void 0,m=>{m!==void 0&&this.edit(i,T=>yo(T,o,a,m))},!1,d?.color)}</div>
        </div>
      </div>
    </div>`}static{this.styles=[Yi,Bi,tr,Qo,R`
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
  `]}};E([F({attribute:!1})],C.prototype,"hass",2),E([F({attribute:!1})],C.prototype,"icons",2),E([F({attribute:!1})],C.prototype,"entityId",2),E([F({attribute:!1})],C.prototype,"library",2),E([F({attribute:!1})],C.prototype,"store",2),E([F({attribute:!1})],C.prototype,"owners",2),E([F({attribute:!1})],C.prototype,"devices",2),E([F({attribute:!1})],C.prototype,"device",2),E([F({attribute:!1})],C.prototype,"targets",2),E([F({attribute:!1})],C.prototype,"catalogKnown",2),E([F({attribute:!1})],C.prototype,"statusPagesKnown",2),E([F({attribute:!1})],C.prototype,"httpLibrary",2),E([Ae()],C.prototype,"note",2),E([Ae()],C.prototype,"selected",2),E([Ae()],C.prototype,"actionsOpen",2),E([Ae()],C.prototype,"drag",2);customElements.get("wa-tile-quick-menu")||customElements.define("wa-tile-quick-menu",C);var Aa=[2e3,5e3,1e4,2e4,3e4],Ad={set:(t,e)=>setTimeout(t,e),clear:t=>clearTimeout(t)},Qe=class{constructor(e,n=Ad){this.target=e;this.clock=n;this.at="saved";this.misses=0}get state(){return this.at}get onItsWay(){return this.at==="soon"||this.at==="editing"||this.at==="saving"}changed(){if(this.running===void 0){if(!this.target.dirty()){this.stop(),this.misses=0,this.go("saved");return}this.at!=="offline"&&this.go("soon"),this.later(1e3)}}wake(){this.running!==void 0||this.at!=="offline"&&this.at!=="trouble"||(this.misses=0,this.later(0))}async now(){for(let e=0;e<3;e++)if(this.running!==void 0)await this.running;else if(this.target.dirty()){if(await this.send()!=="saved")return!1}else return this.changed(),!0;return!this.target.dirty()}stop(){this.timer!==void 0&&this.clock.clear(this.timer),this.timer=void 0}later(e){this.stop(),this.timer=this.clock.set(()=>{this.timer=void 0,this.due()},e)}due(){if(this.running===void 0){if(!this.target.dirty()){this.changed();return}if(this.hold?.()===!0){this.go("editing"),this.later(400);return}if(this.ask?.()===!0){this.go("asking");return}this.send()}}send(){this.stop();let e,n=new Promise(i=>{e=i});return this.running=n,this.go("saving"),this.target.send().catch(()=>"trouble").then(i=>{this.running=void 0,this.ended(i),e(i)}),n}ended(e){if(e==="saved"){this.misses=0,this.at="saved",this.target.dirty()?this.changed():this.onState?.();return}if(!this.target.dirty()){this.changed();return}e!=="refused"&&(this.later(Aa[Math.min(this.misses,Aa.length-1)]),this.misses++),this.go(e)}go(e){e!==this.at&&(this.at=e,this.onState?.())}};var Od=5e3,Id=new Set(["unavailable","conflict","timeout","unknown_command","unknown_error","home_assistant_error","busy","unknown"]);function Wa(t){return t.ok?"saved":t.code==="offline"?"offline":Id.has(t.code??"unknown")?"trouble":"refused"}function Ze(t){return t.connection.connected===!1}var Wd="No connection to Home Assistant.",ti=class{constructor(e,n,i){this.key=e;this.draft=n;this.env=i;this.auto=new Qe({dirty:()=>Te(this.key)===this.draft&&this.draft.dirty,send:()=>this.send()}),n.listen(()=>this.auto.changed()),n.dirty&&this.auto.changed()}flush(){if(this.draft.saving)return this.auto.now();if(!(!this.draft.dirty||this.auto.state==="refused"||Ze(this.env.hass)))return this.auto.now()}async send(){let{hass:e,store:n,item:i,kind:o}=this.env,r;if(Ze(e))r={ok:!1,revision:this.draft.revision,merged:!1,code:"offline",message:Wd};else{let a=sr(e,n,i);r=await or(this.draft,{prepare:zo(()=>this.draft.base,()=>this.env.hass.states),...a,fetch:async()=>{let s=await a.fetch(),d=yi(s.document);return d===void 0?s:{...s,document:at(d,o)}}})}return this.last=r,this.onEnd?.(r),Wa(r)}},Kt=new WeakMap,ce,Ft,q=new Qe({dirty:()=>I.dirty,send:async()=>ce===void 0?"trouble":Ze(ce.hass)?"offline":(Ft=await I.save(ce.hass,ce.store),Ft===void 0?"saved":Ze(ce.hass)?"offline":"trouble")}),Oa=new Set;var Xe;function rf(){for(let[,t]of yn())if(t.dirty&&!t.saving&&Kt.get(t)?.auto.onItsWay!==!0)return!0;return I.dirty&&!I.saving&&!q.onItsWay}function et(){Xe?.writeTyped();let t=[];for(let[,e]of yn()){let n=Kt.get(e),i=n===void 0?e.saveDone:n.flush();i!==void 0&&t.push(i)}return I.dirty&&(ce===void 0||!Ze(ce.hass))&&t.push(q.now()),t.length===0?void 0:Cd(Promise.allSettled(t))}function Cd(t){return Promise.race([t,new Promise(e=>{setTimeout(e,Od)})])}typeof window<"u"&&(window.document?.addEventListener?.("visibilitychange",()=>{window.document.visibilityState==="hidden"&&et()}),window.addEventListener("beforeunload",t=>{Xe?.writeTyped(),!(!ar()&&!I.dirty)&&(et(),t.preventDefault(),t.returnValue="")}));var Dd=new Set(["text","search","url","email","password","number","tel",""]);function Rd(t){let e=t?.activeElement??null;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;if(e==null)return!1;let n=e.tagName.toUpperCase();return n==="TEXTAREA"||n==="INPUT"&&Dd.has(e.type)||e.isContentEditable}var Ed=["refused","asking","offline","trouble","saving","editing","soon","saved"],Ia=class{constructor(e){this.host=e;this.said=new Set}follow(){let{draft:e,hass:n,item:i,recordKey:o}=this.host;if(this.stopMenus===void 0&&this.host.isConnected&&(Xe=this,this.stopMenus=I.listen(()=>q.changed()),I.onStep=s=>this.host.draft?.aside(s),q.hold=()=>this.holding(),q.onState=()=>this.menusMoved()),n!==void 0&&this.host.lib.store!==void 0&&(ce={hass:n,store:this.host.lib.store}),e===void 0||n===void 0||i===void 0||o===void 0){this.leavePage();return}let r={hass:n,store:this.host.lib.store,item:i,kind:this.host.previewKind};e.device=J(r.kind);let a=Kt.get(e);a===void 0&&(a=new ti(o,e,r),Kt.set(e,a)),a.env=r,a!==this.page&&(this.leavePage(),this.said.clear(),this.page=a,a.auto.hold=()=>this.holding(),a.auto.ask=()=>this.mustAsk()&&this.ask(),a.auto.onState=()=>{a.auto.state==="saved"&&this.unsay(),this.host.requestUpdate()},a.onEnd=s=>this.ended(s))}detach(){this.writeTyped(),Xe===this&&(Xe=void 0),this.leavePage(),this.after=void 0,this.stopMenus?.(),this.stopMenus!==void 0&&(I.onStep=void 0),this.stopMenus=void 0,q.hold=void 0,q.onState=void 0}writeTyped(){this.host.writeTypedName()}leavePage(){let e=this.page;this.page=void 0,e!==void 0&&(e.auto.hold=void 0,e.auto.ask=void 0,e.auto.onState=void 0,e.onEnd=void 0,e.auto.state==="asking"&&e.auto.changed())}holding(){let{draft:e,gesture:n,scrub:i,selectedTileId:o}=this.host;return n!==void 0||i.active||e?.inRun===!0&&Rd(this.host.renderRoot)?!0:o!==void 0&&this.speakerWarning()?.tiles.some(r=>fe(r.tile.id,o))===!0}get state(){let e=this.page?.auto.state??"saved",n=this.host.nameTyped?"editing":"saved";return Ed.find(i=>i===e||i===q.state||i===n)??"saved"}get words(){let e=this.page?.last,n=this.state==="refused"&&e!==void 0?Zt(e,this.host.previewKind)?.text:void 0;return qi(this.state,n)}speakerWarning(){let{draft:e,recordKey:n}=this.host;if(!(e?.dirty!==!0||n===void 0||Oa.has(n)))return qo(e.document,this.host.context.voiceDefaults,e.base)}mustAsk(){return this.speakerWarning()!==void 0}ask(){return this.host.saveAsk=!0,this.host.requestUpdate(),!0}answered(e){let n=this.host.recordKey;n!==void 0&&Oa.add(n),this.host.saveAsk=!1;let i=this.after;this.after=void 0,e&&(i===void 0?this.now(!0):this.go(i))}async now(e=!1){if(this.follow(),this.host.writeTypedName(),this.host.gesture!==void 0)return;if(!e&&this.mustAsk()){this.ask();return}this.said.clear();let n=this.page,i=n!==void 0&&(this.host.draft?.dirty===!0||this.host.draft?.saving===!0);return n!==void 0&&i&&await n.auto.now(),I.dirty&&await q.now(),i?n.last:void 0}go(e){if(this.follow(),this.host.writeTypedName(),this.mustAsk()){this.after=e,this.ask();return}let n=et();n===void 0?e():n.then(e,e)}wake(){this.page?.auto.wake(),q.wake()}menusMoved(){this.host.requestUpdate(),q.state==="trouble"&&Ft!==void 0?this.say({kind:"warn",text:Ft}):q.state==="saved"&&!I.dirty&&this.host.note===void 0&&this.say({kind:"ok",text:"The quick menu is saved. It reaches its devices the next time they check."})}ended(e){let n=this.host.draft;e.ok&&this.unsay(),this.host.pageSaved(e);let i=this.news(),o=Md(e)?void 0:Zt(e,this.host.previewKind);o!==void 0&&e.code==="unauthorized"&&(o={...o,action:this.copyAction}),i!==void 0&&this.say(i),o!==void 0&&!(i!==void 0&&o.kind==="ok")&&this.say(i===void 0?o:{...i,kind:o.kind,text:`${i.text} ${o.text}`}),n!==void 0&&this.host.requestUpdate()}unsay(){this.mine!==void 0&&this.host.note===this.mine&&this.mine.kind==="err"&&(this.host.note=void 0)}get copyAction(){return{label:"Make a copy",run:()=>{this.host.note=void 0,this.host.openCopy()}}}notYours(){let e=Hi(this.host.previewKind);this.said.has(e)||this.host.note!==void 0||this.say({kind:"warn",text:e,action:this.copyAction})}say(e){e.action===void 0&&this.said.has(e.text)||(this.said.add(e.text),this.mine=e,this.host.note=e)}cameIn(e){let n=this.news();n!==void 0?this.say(n):e&&this.say({kind:"ok",text:"Changes made somewhere else came in. Yours are kept."})}news(){let e=this.host.draft;if(e===void 0)return;let n=e.takeMergeNews(),i=ji(n,o=>this.nameOf(o));if(i!==void 0)return n.clashes.length===0?{kind:"warn",text:i}:{kind:"warn",text:i,action:{label:"Use theirs",run:()=>this.useTheirs(n.clashes)}}}nameOf(e){let n=Ie(this.host.draft?.document??{schemaVersion:1,pages:[]}),i=n.flatMap(r=>S(r)).find(r=>L(r)&&r.id===e),o=i===void 0?"":rt(i,this.host.hass?.states,n);return o===""?"A tile":o}useTheirs(e){let n=this.host.draft;if(n===void 0)return;n.endCoalesce();let i=ir(n.document,Fi(n.document,e),n.device);this.host.note=this.host.edit(i)?this.undoable("Theirs is used now."):{kind:"ok",text:"That was changed again meanwhile."}}putBack(){this.host.across("putBack",()=>{this.host.draft?.putBack()===!0&&(this.host.note=this.undoable("Back to how it was when you opened it."),this.host.requestUpdate())})}undoable(e){return{kind:"ok",text:e,action:{label:"Undo",run:()=>{this.host.note=void 0,this.host.undo()}}}}};function Md(t){return t.ok?t.alreadySaved===!0:Wa(t)!=="refused"}var G={title:"Earlier versions",hint:"How this page was before each time it was changed",none:"No earlier versions yet. They appear here after you change the page.",use:"Use this version",back:"The page is back to how it was.",unsaved:"Your last change is not saved yet. Try again when it is.",gone:"This version is not kept any more."};function Ca(t,e=Date.now(),n){let i=new Date(t*1e3),o=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),r=Math.round((o(new Date(e))-o(i))/864e5),a=i.getFullYear()===new Date(e).getFullYear();return`Before ${r===0?"today":r===1?"yesterday":i.toLocaleDateString(n,{month:"short",day:"numeric",...a?{}:{year:"numeric"}})}, ${i.toLocaleTimeString(n,{hour:"numeric",minute:"2-digit"}).replace(/\s/g,"\xA0")}`}function Da(t){return t===null||t===""?"Changed in Home Assistant":`Changed on ${t}`}var Nd="dialog.lib-versions",Na={watch:[112,136],iphone:[84,176],ipad:[172,124]},_d={watch:[220,268],iphone:[188,380],ipad:[440,310]},Kd=3,Ra=class{constructor(e,n){this.host=e;this.input=n;e.addController(this)}hostUpdated(){if(this.at===void 0)return;let n=this.host.renderRoot?.querySelector?.(Nd);n&&!n.open&&typeof n.showModal=="function"&&n.showModal(),this.focusNext!==void 0&&(n?.querySelector(this.focusNext)?.focus(),this.focusNext=void 0)}hostDisconnected(){this.at=void 0}get open(){return this.at!==void 0}async openPage(e){let n={page:e,pages:new Map,busy:!1};if(this.set(n),!await Ma(e.id))return this.fail(n,G.unsaved);let{hass:i}=this.input();if(i!==void 0)try{let{versions:o}=await zi(i,e.id);if(this.at?.page!==e)return;this.set({...this.at,versions:o}),await Promise.all(o.map(r=>this.read(i,e,r.id)))}catch(o){this.fail(n,ie(o))}}async read(e,n,i){let o=null;try{let r=await Ui(e,n.id,i);o=Ea(r.page,n.kind).pages[0]??null}catch{}this.at?.page===n&&this.set({...this.at,pages:new Map(this.at.pages).set(i,o)})}fail(e,n){this.at?.page===e.page&&this.set({...this.at,busy:!1,problem:n})}close(){this.at===void 0||this.at.busy||(this.at=void 0,this.host.requestUpdate())}show(e){let n=this.at;if(n===void 0||n.busy)return;this.focusNext=e!==void 0?".pv-use":n.large===void 0?void 0:`[data-version="${n.large}"]`;let{large:i,problem:o,...r}=n;this.set(e===void 0?r:{...r,large:e})}async use(){let e=this.at,{store:n}=this.input();if(e===void 0||e.busy||e.large===void 0||n===void 0)return;let{problem:i,...o}=e;this.set({...o,busy:!0});let{page:r,large:a}=e,s=await this.goBack(n,r,a);if(typeof s=="string")return this.fail(e,s);this.at=void 0,this.host.requestUpdate();let{undo:d}=s;if(d===null)return xo(G.back);ko({text:G.back,undo:async()=>{if(!await Ma(r.id))return pn(G.unsaved);let l=await this.goBack(n,r,d);return typeof l=="string"?pn(l):void 0}})}async goBack(e,n,i){let o=wn({kind:"pages",id:n.id}),r=Te(o)?.base,a=await e.restorePage(n.id,i);if(!a.ok)return a.code==="not_found"?G.gone:a.text;let s=Ea(a.reply.page,n.kind),d=rr(o,s,a.reply.revision,r);return this.input().wentBack?.(n.id,s,a.reply.revision),d!==void 0&&Te(o)?.apply(d),this.host.requestUpdate(),a.reply}render(){let e=this.at;if(e===void 0)return g;let{title:n}=G,i=e.versions?.find(o=>o.id===e.large);return p`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${n} of ${e.page.name}`} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),i===void 0?this.close():this.show(void 0)}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${n}</h2><span class="pv-name">${e.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${x("close")}</button></div>
        ${i===void 0?this.renderList(e):this.renderLarge(e,i)}
      </div>
    </dialog>`}renderList(e){let{versions:n}=e,i=Fd(e.page.kind);return e.problem!==void 0&&n===void 0?p`<div class="new-body pv-body pv-empty"><p role="alert">${e.problem}</p></div>`:n?.length===0?p`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${x("undo")}</span><p>${G.none}</p></div>`:p`<div class="new-body pv-body" aria-busy=${n===void 0?"true":"false"}>
      <p class="pv-hint">${G.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${i}>${n===void 0?Array.from({length:Kd},()=>p`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`):wt(n,o=>o.id,o=>{let r=e.pages.get(o.id);return p`<button type="button" class="pv-card" data-version=${o.id} ?disabled=${r===null} title=${r===null?G.gone:g} @click=${()=>this.show(o.id)}>
            <span class="pv-pic ${r===void 0?"waiting":""}" aria-hidden="true">${r===void 0?g:r===null?x("close"):this.picture(e,r,Na)}</span>
            <span class="pv-when">${Ca(o.until)}</span><span class="pv-by">${Da(o.by)}</span>
          </button>`})}</div>
    </div>`}renderLarge(e,n){let i=e.pages.get(n.id);return p`<div class="new-body pv-body pv-one">
        <span class="pv-large">${i==null?g:this.picture(e,i,_d)}</span>
        <div class="pv-words">
          <h3>${Ca(n.until)}</h3>
          <p>${Da(n.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${e.problem===void 0?g:p`<p class="lt-line err" role="alert">${e.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${e.busy} @click=${()=>this.show(void 0)}>${x("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${e.busy||!i} @click=${()=>{this.use()}}>${e.busy?"Putting it back\u2026":G.use}</button>
      </div>`}picture(e,n,i){let{kind:o}=e.page,r=this.input().picture(n,o,...i[o]);return p`<span class="pv-screen ${o}">${r}</span>`}set(e){this.at=e,this.host.requestUpdate()}shut(){this.at!==void 0&&(this.at=void 0,this.host.requestUpdate())}};function Fd(t){return`--pv-h:${Na[t][1]}px`}function Ea(t,e){return at({schemaVersion:1,pages:[t]},e)}async function Ma(t){let e=()=>Te(wn({kind:"pages",id:t}))?.dirty===!0;return e()&&await et(),!e()}var bf=R`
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
`;var Hd="dialog.lib-share-page";function qd(t,e){try{let n=URL.createObjectURL(new Blob([t],{type:"application/json"})),i=document.createElement("a");return i.href=n,i.download=e,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e4),!0}catch{return!1}}function Tf(t,e){let n=async r=>{let a=r.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),s=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(t.text),s=!0}catch{}if(!s&&a){a.focus(),a.select(),a.setSelectionRange(0,a.value.length);try{s=document.execCommand("copy")}catch{s=!1}}s||(s=await cr(t.text)),e.onSaid(s?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},i=()=>{let r=qd(t.text,t.fileName);e.onSaid(r?{kind:"ok",text:`Saved as ${t.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},o=t.entities===1?"1 entity":`${t.entities} entities`;return p`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>e.onClose()}
    @cancel=${r=>{r.preventDefault(),e.onClose()}}>
    <div class="lib-new-form">
      <div class="new-head">
        <h2>Share ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" @click=${()=>e.onClose()}>${x("close")}</button>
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
        <button type="button" class="lib-new-btn" @click=${i}>${x("download")} Download</button>
        <button type="button" class="lib-new-btn primary" @click=${r=>{n(r)}}>Copy text</button>
      </div>
    </div>
  </dialog>`}function Lf(t){let e=t?.querySelector?.(Hd);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var Af=R`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var jd="These become two pages. A change to one never reaches the other.",Kf="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",zd="dialog.lib-copy";function Ff(t,e){let n=e.filter(i=>t.some(o=>w(o,i.ownerId)));return[...n.filter(i=>i.kind==="watch"),...n.filter(i=>i.kind==="iphone")]}function Ud(t){return`${t} (copy)`}function Hf(t,e,n,i=[],o=!1){let r=n.filter(a=>i.some(s=>w(s,a.ownerId))).map(a=>a.ownerId);return{itemId:t,name:e,owners:r,busy:!1,copyName:Ud(e),...o?{others:o}:{}}}function qf(t,e,n,i){let o=i?e.filter(s=>w(s.ownerId,n)||t.owners.some(d=>w(d,s.ownerId))).map(s=>s.ownerId):t.owners.filter(s=>!w(s,n)),{note:r,...a}=t;return{...a,owners:o}}function Ka(t,e){if(t.owners.length===0)return"Tick the devices that get the copy.";if(t.others!==!0&&e.length>0&&e.every(n=>t.owners.some(i=>w(i,n.ownerId))))return`Leave ${t.name} on at least one device. To change it everywhere, just edit it.`;if(t.copyName.trim()==="")return"Give the copy a name."}function _a(t,e){return(t??[]).map(n=>{let i=e.find(o=>w(o.ownerId,n.owner_id))?.name;return i===void 0?n.what:`${i}: ${n.what}`})}function Gd(t,e){return`${t.name} is on ${_(t.devices)} now. ${e} stays on the other devices.`}async function jf(t,e,n,i){let o=Ka(e,n);if(o!==void 0)return{...e,note:{kind:"warn",text:o}};let r=e.copyName.trim(),a=await t.forkPage(e.itemId,e.owners,r);if(!a.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${a.text}`}};let s=a.reply,{note:d,...l}=e;return{...l,busy:!1,done:{itemId:s.item_id,name:r,devices:n.filter(c=>e.owners.some(u=>w(u,c.ownerId))).map(c=>c.name),rewritten:_a(s.rewritten,i),kept:_a(s.kept,i)}}}function Vd(t,e,n){let i=(o,r)=>{let a=e.filter(s=>U(s)===o);return a.length===0?g:p`<div class="lib-copy-group" role="group" aria-label=${r}>
      <span class="lib-copy-kind">${x(ve(o))}<span>${r}</span></span>
      ${a.map(s=>{let d=t.owners.some(l=>w(l,s.ownerId));return p`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${Q(d)} ?disabled=${t.busy}
            @change=${l=>n.onTick(s.ownerId,l.target.checked)} />
          <span>${s.name}</span>
        </label>`})}
    </div>`};return p`${i("watch","Watches")}${i("iphone",pe("iPhones","Phones"))}${i("ipad","iPads")}`}function zf(t,e,n){let i=t.done,o=Ka(t,e);return p`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>n.onClose()}
    @cancel=${r=>{r.preventDefault(),t.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${r=>{r.preventDefault(),i===void 0&&o===void 0&&!t.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>Make a copy of ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>n.onClose()}>${x("close")}</button>
      </div>
      ${i===void 0?p`<div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">For which devices?</span>
            <span class="new-step-hint">They get the copy. The others keep ${t.name}.</span></div>
          ${Vd(t,e,n)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${Q(t.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${t.busy} @input=${r=>n.onName(r.target.value)} />
        </section>
        <p class="lib-copy-warn">${jd} Anything on those devices that opened ${t.name} (menu slots, complications, page links) opens the copy.</p>
        ${t.note===void 0?g:p`<p class="lt-line ${t.note.kind}" role="status">${t.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${o??`${t.copyName.trim()}, for ${t.owners.length===1?"1 device":`${t.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${o!==void 0||t.busy}
          title=${o??"Make the copy"}>${t.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:p`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${Gd(i,t.name)}</p>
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
  </dialog>`}var Uf=R`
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
`;function Gf(t){let e=t?.querySelector?.(zd);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}export{vn as a,wl as b,bl as c,qe as d,is as e,Lr as f,Or as g,Dt as h,ou as i,ru as j,au as k,su as l,du as m,lu as n,Nr as o,_r as p,Tl as q,Ll as r,Dr as s,Ml as t,An as u,ls as v,cs as w,Nl as x,M as y,Er as z,Rr as A,_l as B,Kl as C,Fl as D,us as E,Hl as F,ql as G,se as H,jl as I,$n as J,zl as K,dc as L,Kr as M,ys as N,lc as O,cc as P,pc as Q,uc as R,hc as S,fc as T,gc as U,mc as V,yc as W,wc as X,bc as Y,vc as Z,kc as _,xc as $,Pc as aa,$c as ba,Sc as ca,Tc as da,Lc as ea,Ac as fa,Oc as ga,Ic as ha,Wc as ia,Cc as ja,Dc as ka,Rc as la,Ec as ma,Mc as na,Nc as oa,xs as pa,Jc as qa,Qc as ra,Xc as sa,$s as ta,Zc as ua,ep as va,At as wa,tp as xa,Ot as ya,Is as za,_n as Aa,kp as Ba,xp as Ca,Ds as Da,Gr as Ea,Rs as Fa,Np as Ga,Jr as Ha,Qr as Ia,_s as Ja,_p as Ka,Fs as La,sa as Ma,Jp as Na,Qp as Oa,le as Pa,zn as Qa,Xp as Ra,Cu as Sa,Du as Ta,Qs as Ua,Rt as Va,Ru as Wa,Eu as Xa,Mu as Ya,Nu as Za,Xs as _a,_u as $a,Ku as ab,Fu as bb,Hu as cb,qu as db,Le as eb,ju as fb,Mt as gb,zu as hb,Uu as ib,td as jb,Gu as kb,Vu as lb,Bu as mb,xa as nb,Pd as ob,Pa as pb,bh as qb,Ld as rb,I as sb,rf as tb,et as ub,Ia as vb,G as wb,Ra as xb,bf as yb,Tf as zb,Lf as Ab,Af as Bb,Kf as Cb,Ff as Db,Hf as Eb,qf as Fb,jf as Gb,zf as Hb,Uf as Ib,Gf as Jb};
