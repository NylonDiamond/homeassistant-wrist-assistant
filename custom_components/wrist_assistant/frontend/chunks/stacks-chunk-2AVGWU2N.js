import{v as Vo}from"./stacks-chunk-H6NJ7PBO.js";import{a as Bo,c as Yo,d as ye,h as Jo,j as Qo,k as fn}from"./stacks-chunk-QQ5SF5R4.js";import{Aa as qo,Ha as hn,Ia as yt,Ja as jo,La as wt,bb as Uo,cb as zo,db as Go,w as Fo,za as Ho}from"./stacks-chunk-AA27YF2D.js";import{a as Oo,b as ht,n as gt,o as Ae,q as Wo}from"./stacks-chunk-6HPY3O6T.js";import{D as ta}from"./stacks-chunk-L3Q5RXAH.js";import{r as gn,u as Xo}from"./stacks-chunk-TH3TTV76.js";import{e as dn,g as ln}from"./stacks-chunk-ATLHS6BC.js";import{Ga as xo,Ha as Po,La as $o,Oa as To,Pa as So,Qa as Lo,S as vo,Ua as Ao,W as ko,a as pt,h as bo}from"./stacks-chunk-GH3LUD7R.js";import{B as me,E as ut,T as ft,U as Io,X as Co,Yh as Do,dk as Ko,li as pn,mi as Ro,pe as cn,sj as un,uj as Mo,vi as Eo,wj as mt,xj as No,yj as _o,z as ge}from"./stacks-chunk-QSEQWGHM.js";import{Ia as Zo,_a as ea}from"./stacks-chunk-2NXIDS4V.js";import{d as wo}from"./stacks-chunk-WOQ2RVZJ.js";import{a as mo,b as yo}from"./stacks-chunk-DA7EGFZG.js";import{a as ji}from"./stacks-chunk-H5FS5NGW.js";import{d as fo,e as go,q as sn}from"./stacks-chunk-74DE5M5A.js";import{$ as le,A as on,C as an,D as lt,K as oo,L as ao,M as ro,N as so,R as lo,S as co,T as po,aa as rn,b as tn,ba as uo,ca as ct,h as to,ia as ho,j as no,l as io,n as Se,t as nn,y as Le,z as Z}from"./stacks-chunk-6AYFEQLL.js";import{k as Hi}from"./stacks-chunk-6Y7XLYAU.js";import{Bb as st,Cb as Qt,Db as Xt,Eb as Ui,Fb as zi,Gb as Gi,Ib as Zt,Jb as Vi,Kb as Bi,Ob as $e,d as he,lb as Jt,mb as I,yb as at,zb as rt}from"./stacks-chunk-RUWT32WE.js";import{a as B,j as qi}from"./stacks-chunk-NRNTLCOA.js";import{b as N,c as be}from"./stacks-chunk-VXSFNIAQ.js";import{Nh as x,hg as it,mg as Ni,ng as _i,pf as Zn,qf as ei,wg as X,xg as ot,zg as Ki}from"./stacks-chunk-VMABQ6ZU.js";import{$ as Te,X as w,aa as Qi,ca as Xi,da as Zi,fa as fe,ha as en,ma as eo,wa as dt}from"./stacks-chunk-EIBNBGXJ.js";import{d as _,e as Yi,f as Ji,g as K}from"./stacks-chunk-U2KRM7BK.js";import{$c as Mi,D as ni,I as _t,J as ii,Ja as Kt,K as oi,L as ai,Oc as Di,Yc as Ri,Zc as Yt,_c as Ei,c as ti,fa as ri,m as ie}from"./stacks-chunk-VSJPWSPW.js";import{b as Fi}from"./stacks-chunk-NGV2FYV3.js";import{b as W,f as p,g as Jn,h as Qn,i as g,l as Xn}from"./stacks-chunk-HLU4S7DW.js";import{Ld as Ii,Md as Ci,Od as nt,Pd as Wi,bd as Gt,c as wi,cd as Ze,d as re,fd as ki,h as bi,hd as xi,id as et,jd as Pi,ld as $i,nd as Ti,pd as Vt,qd as Si,rd as Li,sd as Bt,td as Ai,ud as tt,v as vi,vd as ue,wd as se,x as Xe,y as zt,yd as de,zd as Oi}from"./stacks-chunk-OBRGG6RD.js";import{G as $,H as ui,I as ke,J as P,K as xe,L as Ve,S as L,T,U as Be,V as Ut,Y as hi,a as Ft,b as oe,d as si,da as Ye,e as di,ea as fi,g as ve,ga as gi,h as q,i as Ht,j as qt,ja as Je,k as V,l as li,m as jt,ma as mi,n as ci,na as yi,oa as Q,p as ae,q as Ge,r as pe,sa as Pe,t as pi,ta as Qe}from"./stacks-chunk-JRAUMBLZ.js";import{a as D}from"./stacks-chunk-U7P7X4RS.js";var na={36:[[12,24],[18],[12],[24]],24:[[12]]},Wr={24:2/3,36:1/2},Dr=4,Ie=e=>e.row+e.rowSpan;function Rr(e,t,n){return new Set((na[n-t]??[]).flat().filter(i=>e.every(o=>o.col>=t+i||o.col+o.colSpan<=t+i)))}function Er(e,t,n){let i=na[n-t]??[],o=[],a=0;for(let s of[...e].sort((d,l)=>d.row-l.row||d.col-l.col))o.length>0&&s.row<a?o.at(-1).push(s):o.push([s]),a=Math.max(a,Ie(s));let r=[];for(let s of o){let d=Rr(s,t,n),l=r.at(-1),c=new Set([...l?.cuts??[]].filter(h=>d.has(h)));l!==void 0&&i.some(h=>h.every(f=>c.has(f)))?(l.cuts=c,l.tiles.push(...s)):r.push({cuts:d,tiles:[...s]})}return r.map(s=>({way:i.find(d=>d.every(l=>s.cuts.has(l)))??[],tiles:s.tiles}))}function Mr(e,t,n){let i=new Map,o=0;for(let a of[...new Set(e.flatMap(r=>[r.row,Ie(r)]))].sort((r,s)=>r-s)){let r=e.filter(s=>Ie(s)===a).map(s=>i.get(s.row)+1);o=Math.max(Math.round((a-t)*n),o,...r),i.set(a,o)}return i}function ia(e){let t=new Array(e.length),n=(o,a,r,s)=>{let d=Math.min(...o.map(u=>u.row)),l=Math.max(...o.map(Ie))-d,c=12/(r-a),h=l<=Dr?1:Wr[r-a]??1,f=Mr(o,d,h);for(let u of o){let m=Math.min(Math.round((u.col-a)*c),11),b=Math.round((u.col-a+u.colSpan)*c),k=f.get(u.row),y=f.get(Ie(u));t[u.at]={col:m,row:s+k,colSpan:Math.min(Math.max(b-m,1),12-m),rowSpan:y-k}}return s+f.get(d+l)},i=(o,a,r,s)=>{let d=s;for(let{way:l,tiles:c}of Er(o,a,r)){if(l.length===0){d=n(c,a,r,d);continue}let h=[a,...l.map(f=>a+f),r];for(let f=1;f<h.length;f++){let u=h[f-1],m=h[f],b=c.filter(k=>u<=k.col&&k.col<m);b.length>0&&(d=m-u>18?i(b,u,m,d):n(b,u,m,d))}}return d};return i(e.map((o,a)=>({...o,at:a})),0,36,0),t}var oa=5;function Nr(e){let{homeMapLive:t,...n}=e;if(!$(n.live)||n.live.face!=="roompane")return n;let i=$(n.live.set)?n.live.set.area:void 0;return{...n,live:{face:"room",...i?{set:{area:i}}:{}},rowSpan:Math.min(typeof n.rowSpan=="number"?n.rowSpan:oa,oa)}}function aa(e){let t=P(e).map(Nr),n=ia(t.map(Q)),i=t.map((d,l)=>{let{col:c,row:h,colSpan:f,rowSpan:u}=n[l];return{...d,gridCol:c,gridRow:h,colSpan:f,rowSpan:u}}),{fitToScreen:o,tileGap:a,...r}=ae(e,"iphone"),s=a===void 0||a===oe.tileGap?{}:{tileGap:a};return{...r,...s,items:i}}function ra(e){let t=P(e),n=e.mapPage===!0?t.map((i,o)=>o===0?{...i,gridCol:0,gridRow:0,colSpan:36,rowSpan:mo}:i):yo(t);return ae({...e,...oe,items:n},"ipad")}var Y=12;function yn(e,t){return t.some(n=>ve(n,e))?Ft.filter(n=>n!==e&&t.some(i=>q(i)===n)):[]}function al(e,t){return Ft.filter(n=>n!==t&&e.pages.some(i=>Xi(i,n)))}function rl(e,t){return`Copy to my ${_(e,t)}`}function _r(e){let t=n=>/ on this one$/.test(n)?"joined":/ on this page already$/.test(n)?"twice":/\bpage\b/.test(n)?"page":"tile";return e.map(({name:n,reason:i})=>({name:n,why:t(i)}))}function ce(e,t,n){let i=_(t,n),o=(a,r,s)=>{let d=e.filter(l=>l.why===a).map(l=>l.name);return d.length===0?[]:[`Left out: ${K(d)}. ${d.length===1?r:s}`]};return[...o("tile",`The ${i} cannot show it.`,`The ${i} cannot show them.`),...o("page",`The ${i} does not have the page it opens.`,`The ${i} does not have the pages they open.`),...o("joined","The page it opens is on the new one.","The pages they open are on the new one."),...o("twice","The new page has it once.","The new page has them once.")]}var wn=new Set(["divider","spacer","designer"]),la=new Set(["divider","designer"]);function mn(e,t,n,i){if(wn.has(T(L(e))))return!0;let o=typeof e.tileControl=="string"?e.tileControl:void 0,a=de(e),r=s=>Oo({...o===void 0?{}:{control:o},...s===void 0?{}:{live:s}},V(t),n,i);return a.length===0?r():a.every(s=>r(s.id))}function Kr(e,t,n,i){if(wn.has(T(L(e))))return{colSpan:t,rowSpan:n};let o=Math.max(t,2),a=Math.max(n,2),r=de(e);if(mn(e,i,o,a))return{colSpan:o,rowSpan:a};let s=r.length===0?5:Math.max(...r.flatMap(l=>l.size[V(i)].least.map(([,c])=>c))),d;for(let l=o;l<=Y;l++)for(let c=a;c<=Math.max(a,s);c++)mn(e,i,l,c)&&(d===void 0||l*c<d.colSpan*d.rowSpan)&&(d={colSpan:l,rowSpan:c});return d??{colSpan:o,rowSpan:a}}function sa(e,t){return e.row<t.row+t.rowSpan&&t.row<e.row+e.rowSpan&&e.col<t.col+t.colSpan&&t.col<e.col+e.colSpan}function Fr(e,t,n){let i={...Q(e)},o=gt(e,t),a=Kr(o,i.colSpan,i.rowSpan,n),r={...i,...a,col:Math.max(0,Math.min(i.col,Y-a.colSpan))};return{tile:e,is:T(L(e)),was:i,size:a,place:r,works:()=>mn(o,n,r.colSpan,r.rowSpan)}}var J=e=>e.row+e.rowSpan;function bt(e,t,n){let i=e.map(s=>Fr(s,t,n)).sort((s,d)=>s.was.row-d.was.row||s.was.col-d.was.col),o=P(t).map(s=>({...Q(s)})),a=e.some(s=>de(gt(s,t)).length>0),r=0;for(let[s,d]of a?Hr(o):[[0,1/0]]){let l=h=>h.row>=s&&h.row<d,c=i.filter(h=>l(h.was));if(c.length!==0){qr(c,o.filter(l),a);for(let h of c)h.place.row+=r;r=Math.max(...c.map(h=>J(h.place)))}}return i.sort((s,d)=>s.place.row-d.place.row||s.place.col-d.place.col).map(({place:s,tile:d})=>({...d,gridCol:s.col,gridRow:s.row,colSpan:s.colSpan,rowSpan:s.rowSpan}))}function Hr(e){let t=[];for(let n of[...e].sort((i,o)=>i.row-o.row)){let i=t.at(-1);i!==void 0&&n.row<i[1]?i[1]=Math.max(i[1],J(n)):t.push([n.row,J(n)])}return t}function qr(e,t,n){let i=[];for(let{place:d}of e){for(;;){let l=i.filter(c=>sa(c,d));if(l.length===0)break;d.row=Math.min(...l.map(J))}i.push(d)}let o=e.every(d=>d.place.row===d.was.row);Ur(i);let a=t.length>e.length,r=e.some(({was:d,size:l})=>d.colSpan!==l.colSpan||d.rowSpan!==l.rowSpan);if(!n||!(a||r)||o&&!a&&!da(t))return;let s=Math.max(...i.map(J));for(let{place:d,is:l}of e)if(!la.has(l))for(;J(d)<s&&!i.some(c=>c!==d&&sa(c,{...d,rowSpan:d.rowSpan+1}));)d.rowSpan++;(!da(i)||!e.every(d=>d.works()))&&jr(e)}function jr(e){let t=o=>o.reduce((a,r)=>a+r.place.colSpan,0),n=[];for(let o of e){Object.assign(o.place,o.size,o.is==="divider"?{colSpan:Y}:{});let a=n.at(-1);a!==void 0&&t(a)+o.place.colSpan<=Y?a.push(o):n.push([o])}let i=0;for(let o of n){let a=o.filter(d=>!la.has(d.is));for(let d=a.length===0?0:Y-t(o);d>0;d--)a.reduce((l,c)=>c.place.colSpan<l.place.colSpan?c:l).place.colSpan++;let r=Math.max(...o.map(d=>d.place.rowSpan));for(let d=0;d<Y;d++){for(let l of a)l.place.rowSpan=r+d;if(a.every(l=>l.works()))break}let s=0;for(let{place:d}of o)d.row=i,d.col=s,s+=d.colSpan;i=Math.max(...o.map(d=>J(d.place)))}}function Ur(e){let t=new Set(e.flatMap(i=>Array.from({length:i.rowSpan},(o,a)=>i.row+a))),n=new Map([...t].sort((i,o)=>i-o).map((i,o)=>[i,o]));for(let i of e)i.row=n.get(i.row)}function da(e){if(e.length===0)return!1;let t=new Set;for(let n of e)for(let i=n.row;i<J(n);i++)for(let o=n.col;o<Math.min(n.col+n.colSpan,Y);o++)t.add(i*Y+o);return t.size===Y*(Math.max(...e.map(J))-Math.min(...e.map(n=>n.row)))}function ca(e,t,n,i){if(!hi(e,V(t)))return"tile";let o=L(e),a=T(o)==="page"||T(o)==="show_page"?Be(o):void 0;if(!(a===void 0||i!==void 0&&w(a,i)))return n.hasPage?.(a)===!1?"page":void 0}function pa(e,t,n){return nt(e,i=>t.hasPage?.(i)===!1&&!(n!==void 0&&w(i,n)))}function Ce(e,t){let n=(t.nameOf??(i=>Je(i)))(e).trim();return n===""?Ye(T(L(e))):n}function bn(e,t,n={}){let i=[],o=[];for(let a of P(e)){let r=ca(a,t,n,xe(e));r===void 0?o.push(pa(a,n,xe(e))):i.push({name:Ce(a,n),why:r})}return{tiles:o,leftOut:i}}function We(e,t,n={}){if(!Array.isArray(e.items))return{page:ae(e,t),leftOut:[]};let i=ci(e)?aa(e):void 0,o=i===void 0?e:{...i,items:bt(P(i),i,"iphone")},{tiles:a,leftOut:r}=bn(o,t,n),s={...o,items:bt(a,o,t)};return{page:t==="ipad"?ra(s):s,leftOut:r}}function vt(e,t,n){return t.filter(i=>ve(i,e)&&n?.(i.ownerId)!==!0)}function ua(e,t,n){return{what:"page",itemId:e.id,name:e.name,kind:t,owners:n.slice(0,1).map(i=>i.ownerId),busy:!1}}function ha(e,t,n,i){let{note:o,...a}=e;return{...a,owners:t.filter(r=>w(r.ownerId,n)?i:e.owners.some(s=>w(s,r.ownerId))).map(r=>r.ownerId)}}function fa(e,t){let{note:n,beside:i,...o}=e;return{...o,...t===void 0?{}:{beside:t}}}function ga(e){return K(e.map(t=>t.trim()).filter(t=>t!=="")).slice(0,80).trim()}function ma(e,t){let{note:n,...i}=e;return{...i,joinName:t}}function vn(e,t,n){if(e.beside?.length===0)return"Pick a page to put beside it.";if(e.beside!==void 0&&e.joinName?.trim()==="")return"Give the page a name.";if(!(e.owners.length>0||n))return t.length===0?"Only a Home Assistant administrator can make a page no device has.":"Tick a device for the copy."}async function ya(e,t,n,i,o){let a=vn(t,vt(t.kind,n),i);if(a!==void 0)return{...t,busy:!1,note:{kind:"warn",text:a}};let r=t.beside===void 0?void 0:t.joinName?.trim()??o,s=await e.copyToKind(t.itemId,t.kind,{ownerIds:t.owners,...t.beside===void 0?{}:{withItemIds:t.beside},...r?{name:r}:{}});if(!s.ok)return{...t,busy:!1,note:{kind:"err",text:`Not copied. ${s.text}`}};let{note:d,...l}=t,c=n.filter(u=>t.owners.some(m=>w(m,u.ownerId))).map(u=>u.name),h=_(t.kind,n),f=c.length===0?", on no device yet":`, on ${K(c)}`;return{...l,busy:!1,done:{itemId:s.reply.id,said:t.beside===void 0?`${t.name} is now ${Ge(h)} page too${f}.`:r?`${r} is a new ${h} page, with the ${t.beside.length===1?"two":"three"} pages side by side${f}.`:`${t.name} and ${t.beside.length===1?"the other page":"the two others"} are side by side on a new ${h} page${f}.`,leftOut:ce(_r(s.reply.left_out??[]),t.kind,n)}}}function De(e,t){return P(e).filter(n=>t.some(i=>re(i,n.id)))}function zr(e,t,n,i,o={}){let a={page:n,added:[],there:0,leftOut:[]};for(let r of De(e,t)){let s=ca(r,i,o);if(s!==void 0){a.leftOut.push({name:Ce(r,o),why:s});continue}if($e(a.page,L(r))!==void 0){a.there+=1;continue}let{groupId:d,...l}=gt(r,e),c=Xe({...pa(l,o),...Vr(l,i)});a.page=vi(a.page,Wo(Co(c,e,a.page),a.page),!0),a.added.push(String(c.id))}return a}function Gr(e){let[t]=de(e);return t===void 0?{}:{live:t.id}}function Vr(e,t){let n=Q(e),i=T(L(e));return wn.has(i)?{colSpan:n.colSpan,rowSpan:n.rowSpan}:ht({id:"",kind:i,control:mt(e),...Gr(e)},V(t))}function Br(e,t){let n=t.filter(a=>e.some(r=>w(r,a.ownerId)));if(n.length===0)return"Not shown yet";if(n.length===1)return n[0].name;let i=q(n[0]),o=n.every(a=>q(a)===i)?Yi(i,n):"devices";return`On ${n.length} ${o}`}function wa(e,t,n,i){return Zi(e,t).filter(o=>!$(o.item.dynamicConfig)&&o.item.mapPage!==!0).map(o=>{let a=n.length>0&&n.every(r=>$e(o.item,L(r))!==void 0);return{itemId:o.id,name:o.name,off:a,where:a?"Already there":Br(o.owners,i)}})}var Yr=4;async function ba(e,t,n,i,o,a={}){try{for(let r=Yr;;r--){let s=await e.readItem("pages",i),d=Array.isArray(s.document.pages)?s.document.pages:[],l=d.find($);if(l===void 0)return{ok:!1,text:"That page is gone."};let c=zr(t,n,l,o,a),h=s.name??(typeof l.name=="string"?l.name:"the page"),f={ok:!0,itemId:i,pageName:h,added:c.added,there:c.there,leftOut:c.leftOut};if(c.added.length===0)return f;try{return await e.saveItem("pages",i,s.revision,{...s.document,pages:d.map(u=>u===l?c.page:u)}),f}catch(u){if(ot(u)!=="conflict"||r<=1)throw u}}}catch(r){return{ok:!1,text:X(r)}}}function va(e,t={}){return e.length===1?Ce(e[0],t):`${e.length} tiles`}function ka(e,t){let n=e.added.length;return n===0?e.there>0?`${e.pageName} has ${e.there===1?"it":"them"} already.`:`Nothing went to ${e.pageName}.`:e.there>0||e.leftOut.length>0?`${n} ${n===1?"tile is":"tiles are"} on ${e.pageName} too.`:`${t} ${n===1?"is":"are"} on ${e.pageName} too.`}function xa(e,t){return n=>Qi(e,t,n)!==void 0}var Pa="wrist_assistant/ready_page";async function hl(e,t=!1){return e.connection.sendMessagePromise({type:`${Pa}/choices`,...t?{device_kind:"ipad"}:{}})}async function fl(e,t){return(await e.connection.sendMessagePromise({type:`${Pa}/build`,...t})).page}var Jr=["id","gridCol","gridRow","colSpan","rowSpan","customLabel","icon","tileControl","live","dress","cameraTileLive","cameraTileStream","showWhen","showWhenTemplate","requiresConfirmation"];function $a(e,t){let n=(Array.isArray(e.items)?e.items:[]).map(i=>{let o=L(i);if(!Object.hasOwn(t.states,o)||rt(o)===void 0)return i;let a={...zi(st(t,o),e)};!Bt(i)&&i.icon!==void 0&&i.icon!==a.icon&&i.color!==void 0&&(a.color=i.color);for(let r of Jr)Object.hasOwn(i,r)&&(a[r]=i[r]);return Bt(i)&&!Object.hasOwn(i,"customLabel")&&delete a.customLabel,Object.fromEntries(Object.entries(a).sort(([r],[s])=>r<s?-1:r>s?1:0))});return{...e,items:n}}var ee=17;function kn(e,t,n){let i=t===void 0?void 0:e?.render(t,ee,"#ffffff");return p`<span class="at-chip" style=${`--k:${yi(mi(n),"#8E8E93")}`}>
    <svg width=${ee} height=${ee} viewBox=${`0 0 ${ee} ${ee}`} aria-hidden="true">${i??Jn`<circle cx=${ee/2} cy=${ee/2} r=${ee/5} fill="#ffffff" />`}</svg>
  </span>`}function Ta(e,t,n,i){let o=at(st({states:t},n),i);return kn(e,o.icon,o.color)}var Sa=W`
  .at-chip {
    flex: none; width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--k, #8E8E93) 62%, #17191d);
  }
  .at-chip > svg { width: 17px; height: 17px; display: block; }
`;function Qr(e,t){return e.name.localeCompare(t.name)}function Xr(e){let{hass:t,onPage:n,hidden:i}=e,o={},a=new Map,r=0;for(let[f,u]of Object.entries(t.states??{})){if(u===void 0)continue;let m=rt(f);if(m===void 0){r+=1;continue}i?.has(f)===!0&&!n.has(f)||(a.set(f,fi(m.domain)),o[f]=u)}let s=So(t),d=f=>({...f,kind:a.get(f.entityId)??""}),l=To(o,void 0,s,(f,u)=>Ki(t,f,u)).map(d),c=new Map;for(let f of l)c.set(f.kind,(c.get(f.kind)??0)+1);let h=[...c].map(([f,u])=>({name:f,count:u})).sort(Qr);return{candidates:l,kinds:h,leftOut:r}}function Wl(e,t,n,i){let o=n===""?e:e.filter(a=>a.kind===n);return Lo(o,t,Number.POSITIVE_INFINITY,i===void 0?void 0:a=>a.area===i)}var La=class{constructor(){this.ids=[];this.names=[];this.registries=[];this.shownKey=""}poolFor(t){let{hass:n}=t,i=[],o=[];for(let d in n.states)i.push(d),o.push(n.states[d]?.attributes?.friendly_name);let a=[n.entities,n.devices,n.areas],r=[...t.onPage].filter(d=>t.hidden?.has(d)===!0).sort().join(`
`);return this.pool!==void 0&&r===this.shownKey&&t.hidden===this.hidden&&xn(i,this.ids)&&xn(o,this.names)&&xn(a,this.registries)||(this.pool=Xr(t),this.ids=i,this.names=o,this.registries=a,this.shownKey=r,this.hidden=t.hidden),this.pool}};function xn(e,t){if(e.length!==t.length)return!1;for(let n=0;n<e.length;n+=1)if(e[n]!==t[n])return!1;return!0}var xt=60;function Dl(e,t,n){let i=Math.max(t,xt),o=n>=0?Math.ceil((n+1)/xt)*xt:0;return Math.min(e,Math.max(i,o))}function Zr(e,t,n){return n===0?-1:Math.max(0,Math.min(n-1,e+t))}function Ia(e,t,n){if(n.length===0)return-1;let i=n[t];if(i===void 0)return 0;if(e==="ArrowLeft"||e==="ArrowRight")return Zr(t,e==="ArrowLeft"?-1:1,n.length);let o=e==="ArrowDown",a=c=>o?c>i.top+1:c<i.top-1,r=n.map((c,h)=>({b:c,i:h})).filter(({b:c})=>a(c.top));if(r.length===0)return t;let s=r.reduce((c,h)=>o?Math.min(c,h.b.top):Math.max(c,h.b.top),o?1/0:-1/0),d=c=>c.left+c.width/2,l=c=>Math.abs(d(c)-d(i));return r.filter(({b:c})=>Math.abs(c.top-s)<=1).reduce((c,h)=>l(h.b)<l(c.b)?h:c).i}function Rl(e,t){return e.findIndex(n=>!t.has(n.entityId))}var El={label:es("designer"),hint:"Draw the tile yourself in the complication editor: values, gauges, charts, lists and taps"};function es(e){return Ut[e]??e}var R=e=>Ut[e]??e,Aa=e=>at({entityId:e},void 0).icon,Ml=[{key:"musicHub",label:R("music_hub"),chip:"Media",icon:I.musicHub.add.icon,hint:"Now playing, on your Music Assistant speakers",done:`Added a ${R("music_hub")} tile.`},{key:"template",label:R("template"),chip:"Others",icon:I.template.add.icon,hint:"Shows text from a Home Assistant template",done:`Added a ${R("template")} tile.`},{key:"assist",label:R("assist"),chip:"Others",icon:Aa(Qt),hint:"Ask Home Assistant's Assist by voice",done:`Added an ${R("assist")} tile.`},{key:"speak",label:R("speak_message"),chip:"Others",icon:Aa(Xt),hint:"Says a message out loud on your speakers",done:`Added a ${R("speak_message")} tile. Pick its speakers in the tile's settings before saving.`},{key:"pointControl",label:R("point_control"),chip:"Others",icon:I.pointControl.add.icon,hint:"Aim at a device to control it",done:`Added a ${R("point_control")} tile.`},{key:"leaving",label:I.house.add.leaving.customLabel,chip:"Others",icon:I.house.add.leaving.icon,hint:"Turns off lights, fans and players, with Undo",done:`Added the ${I.house.add.leaving.customLabel} tile.`},{key:"hush",label:I.house.add.hush.customLabel,chip:"Others",icon:I.house.add.hush.icon,hint:"Quiets the players, and plays them again",done:`Added the ${I.house.add.hush.customLabel} tile.`},{key:"lockup",label:I.house.add.lockup.customLabel,chip:"Others",icon:I.house.add.lockup.icon,hint:"Locks up and arms, after a look at what is open",done:`Added the ${I.house.add.lockup.customLabel} tile.`},{key:"check",label:I.house.add.check.customLabel,chip:"Others",icon:I.house.add.check.icon,hint:"Low batteries, offline devices, updates, backups",done:`Added the ${I.house.add.check.customLabel} tile.`}],Nl={spacer:{label:R("spacer"),icon:void 0,hint:"Empty space between tiles",also:"spacer"},header:{label:R("divider"),icon:void 0,hint:"A line across the page, with a title if you like"},pageLink:{label:R("page"),icon:Jt.pageLink.icon,hint:"Goes to another page"},peekLink:{label:R("show_page"),icon:Jt.peekLink.icon,hint:"Opens a page over this one for a quick look"},httpAction:{label:R("http_action"),icon:Zt("httpAction").icon,hint:"Runs one of your HTTP actions"},statusPage:{label:R("status_page"),icon:Zt("statusPage").icon,hint:"Opens one of your status pages"}};function _l(e){return e.startsWith("live:")?xi(e.slice(5)):void 0}var ts="Other tiles",Kl={rooms:"Rooms and scenes",lights:"Lights and shades",doors:"Doors and locks",warm:"Warm and cool",music:"Music and TV",people:"People",safety:"Cameras and safety",energy:"Energy and water",sky:"Sky and weather",time:"Days and time",things:"Things you have",any:"For anything",go:"Go somewhere",layout:"Layout",house:"House buttons",do:"Do something",show:"Show something"},Pt=[{key:"rooms",boards:[1,10,23],faces:["nursery","roompane"]},{key:"lights",boards:[31,32,41]},{key:"doors",boards:[35,42]},{key:"warm",boards:[9,34,43]},{key:"music",boards:[36,44,45]},{key:"people",boards:[15,46]},{key:"safety",boards:[7,18,47]},{key:"energy",boards:[21,48]},{key:"sky",boards:[49],faces:["sunpath"]},{key:"time",boards:[37,50]},{key:"things",boards:[22,33,38,51]},{key:"any",boards:[52],faces:["count","head"]}],Fl=Pt.map(e=>e.key);function ns(e){return(Pt.find(t=>t.faces?.includes(e.id))??Pt.find(t=>e.board!==null&&t.boards.includes(e.board)))?.key??"things"}var Hl=4;function is(){let e=Si();return Pt.map(({key:t})=>({key:t,cards:e.filter(n=>ns(n)===t).map(n=>`live:${n.id}`)}))}var Oa=12;function ql(e,t,n,i){let o=e.trim().toLowerCase().split(/\s+/).filter(r=>r!=="");return o.join("").length<3?[]:ki.filter(r=>{let s=r.name.toLowerCase();return o.every(d=>s.includes(d))&&!r.fits.some(d=>d.none)&&(i.later||!ue(r))&&(i.subjects!==!1||!se(r))&&ut(n,r)}).slice(0,Oa).flatMap(r=>{let s=r.fits.some(c=>c.roles!==void 0),d=t.filter(c=>$i(r,ge(n,c.entityId),s?me(n,c.entityId):[])),l=[...d.filter(c=>c.area===i.room),...d.filter(c=>c.area!==i.room)].slice(0,Oa);return l.length===0?[]:[{face:r,devices:l}]})}var jl=[...is(),{key:"go",cards:["pageLink","peekLink","statusPage"]},{key:"layout",cards:["spacer","header"]},{key:"house",cards:["leaving","hush","lockup","check"]},{key:"do",cards:["assist","speak","httpAction","pointControl"]},{key:"show",cards:["musicHub","template","homeMap","mapPage","designer"]}];function Ul(e,t,n){let i=e.trim().toLowerCase().split(/\s+/).filter(a=>a!=="");if(i.length===0)return!0;let o=`${t.label} ${t.hint} ${t.also??""} ${n}`.toLowerCase();return i.every(a=>o.includes(a))}function zl(e,t){return e<=0?"":t?"On the page":`${e} on the page`}var Gl="On this page",Vl="Added";function Bl(e,t,n){let i=e.trim().toLowerCase();return i===""||!t.some(o=>o.toLowerCase().startsWith(i))?!1:!n.some(o=>o.name.toLowerCase().startsWith(i))}var Yl=24,Jl="addTile:maybe",Ql={title:"Add a tile",back:"Page",backTitle:"Back to the page's settings",start:"Click a device to see its looks, or drag it onto the page",startTouch:"Tap a device to see its looks",pickLook:"pick a look",looksOpen:"looks open",addFirst:"Add it",takeOut:"Take it out again",undo:"Undo",done:"Done",devices:"Your devices",all:"Add all",add:"Add",cancel:"Cancel",suggested:"Suggested for this page",others:ts,othersLine:"Rooms, energy, links, house actions and more",looks:"Looks",whichDevice:"Which device should it be for?",whichRoom:"Which room is the tile for?",whichCar:"Which car is the tile for?",search:"Search your home",noKinds:"No tile of that name."};function Xl(e,t){switch(e){case"template":case"pointControl":return{kind:e};case"musicHub":return{kind:"musicHub",players:Vi(t)};case"assist":return{kind:"entity",entityId:Qt,picker:I.assist.add.picker};case"speak":return{kind:"entity",entityId:Xt,picker:I.speak.add.picker};case"leaving":case"hush":case"lockup":case"check":return{kind:"entity",entityId:Ui[e]}}}function Zl(e,t){if(e==="musicHub"&&t===!1)return Bi}function ec(){return ie("iPhone only","Phone only")}function tc(){return`Only the ${ie("iPhone","phone")} draws these. A watch's page cannot have them.`}var kt=e=>I.phoneTiles[e]?.add.icon,nc=[{key:"map",label:"Map",icon:kt("map"),hint:"Shows people and places on a map",done:"Added a Map tile."},{key:"chart",label:"Chart",icon:kt("chart"),hint:"Graphs a sensor's history",done:"Added a Chart tile."},{key:"textField",label:"Text field",icon:kt("textField"),hint:"Sends typed text to a Home Assistant entity",done:"Added a Text field tile."},{key:"web",label:"Web card",icon:kt("web"),hint:"Shows a web page",done:"Added a Web card tile."}];function ic(e){return{kind:e}}function oc(e,t){switch(e){case"onPage":return t?`${t} is already on this page.`:"That tile is already on this page.";case"smartPage":return"This page fills itself with tiles, so none can be added by hand.";case"mapPage":return"This is a map page: it holds its Home map tile alone, so no tiles can be added. Press Make it a normal page in its settings to add some.";case"systemPage":return"This page belongs to the app, so no tiles can be added to it.";case"noPage":return"This page is gone. It may have been deleted somewhere else.";case"badItems":return"The tiles on this page could not be read, so adding one would lose them."}}var ac="Not added: a tile is being moved. Try it again.",rc="This screen is full, so it was not added.",sc="This screen has no room for all of them, so none were added.";function dc(e){return`Add ${e} tiles?`}function lc(e){return e<=0?"":e===1?"1 tile added.":`${e} tiles added.`}function cc(e,t="watch"){if(e<=0)return;let n=Kt(t);return e===1?`1 entity is left out: the ${n} has no tile for its kind.`:`${e} entities are left out: the ${n} has no tile for their kind.`}function pc(e,t=xt){let n=Math.min(e,t);return n===e?`Show ${e} more`:`Show ${n} more (${e} left)`}function uc(e,t,n,i="watch"){return n===0?`Home Assistant has no entity the ${Kt(i)} has a tile for.`:e.trim()!==""?t===""?"Nothing matches that search.":"Nothing of that kind matches the search.":t===""?"Nothing to add.":"There is nothing of that kind."}var Pn="Plain",Ca=e=>`plain:${e}`;function os(e){return{key:e.id,name:e.name,hint:e.for,control:Ze,face:e}}function Pc(e,t,n=!0,i=!0){if(Pi(t))return{live:[],plain:[]};let o=ge(e,t),a=Vt(o,me(e,t)).filter(h=>(n||!ue(h))&&(i||!se(h))&&ut(e,h)),r=a[0]&&Ti(a[0],o),s=as((r!==void 0&&a.includes(r)?[r,...a.filter(h=>h!==r)]:a).map(os)),d=Mo({entityId:t},e.states).filter(h=>h.value!==Ze),c=(d.length>0?d:s.length>0?[{value:un,label:"Button"}]:[]).map(h=>({key:Ca(h.value),name:h.label,hint:Fo(T(t),h.value),control:h.value}));return{live:s,plain:c}}function $c(e,t){return e.looksOff!==void 0||e.subjectsOff===void 0?e.looksOff:Vt(ge(e.hass,t),me(e.hass,t)).some(se)?e.subjectsOff:void 0}function as(e){let t=e[0];if(t===void 0)return[];let n=Gt.filter(o=>o!==t.face?.feel).flatMap(o=>e.find(a=>a.face?.feel===o)??[]),i=[t,...n];return[...i,...e.filter(o=>!i.includes(o))]}var $t=6,Wa={all:!1},rs={clear:"Clear",real:"Real",fun:"Fun",scenic:"Scenic",numbers:"Numbers"};function Da(e){return Gt.map(t=>({feel:t,label:rs[t],count:e.filter(n=>n.face?.feel===t).length})).filter(t=>t.count>0)}var $n=e=>e.live.length>$t;function Ra(e,t,n){if(!$n(e))return e;if(t.all){let a=t.feel===void 0?[]:e.live.filter(r=>r.face?.feel===t.feel);return a.length===0?e:{live:a,plain:[]}}let i=e.live.slice(0,$t),o=i.some(a=>a.key===n)?void 0:e.live.find(a=>a.key===n);return{live:o===void 0?i:[...i.slice(0,-1),o],plain:e.plain}}function Tc(e,t){return e.tileControl===Ze?tt(e,t)?.id:Ca(mt(e))}function ss(e,t,n,i,o){let a=ke(t).find(l=>re(l.id,n)),r=a===void 0?void 0:P(a).find(l=>re(l.id,i));if(r===void 0)return t;if(o.face===void 0)return No(t,n,i,o.control);let s=L(r),d=Ii(t,n,i,o.face.id,ge(e,s),me(e,s));for(let[l,c]of Object.entries(Ai(r).with)){let h=Oi(o.face,l);if(h===void 0||c.every(u=>h.domains.includes(T(u))))continue;let f=c.filter(u=>h.domains.includes(T(u)));d=Ci(d,n,i,h,f.length===0?null:f)}return d}function Sc(e,t,n){let i=Number(n.colSpan)||1,o=Number(n.rowSpan)||1;if(e.face===void 0?_o(e.control,i,o):Li(e.face,t,i,o))return;let a=Tt(e,t,T(L(n)));return{id:String(n.id??""),cols:a.colSpan,rows:a.rowSpan}}function Tt(e,t,n){if(e.face!==void 0){let[i,o]=e.face.size[t].first;return{colSpan:i,rowSpan:o}}return ht({id:"",kind:n,...e.control===un?{}:{control:e.control}},t)}function Lc(e,t,n,i){let o=typeof t.id=="string"&&t.id!==""?t.id:"T",a={pages:[{id:"P",items:[{...t,id:o}]}]};return{...P(ke(ss(e,a,"P",o,n))[0])[0],gridCol:0,gridRow:0,...Tt(n,i,T(L(t)))}}function Tn(e,t,n){let{colSpan:i,rowSpan:o}=Tt(e,t,n);return i>=o*1.9}function Ea(e,t,n){return t==="iphone"&&Tt(e,t,n).colSpan>9&&!Tn(e,t,n)}var Ma="240px",ds=7,Ln=new WeakMap,An;function ls(e,t){return typeof IntersectionObserver>"u"?!1:(An??=new IntersectionObserver(n=>{for(let i of n)Ln.get(i.target)?.(i.isIntersecting)},{rootMargin:Ma,scrollMargin:Ma}),Ln.set(e,t),An.observe(e),!0)}function cs(e){Ln.delete(e),An?.unobserve(e)}var Re=new Set,Sn=0;function ps(e){if(Re.add(e),Sn!==0)return;let t=()=>{let n=performance.now()+ds;for(let i of Re)if(Re.delete(i),i(),performance.now()>=n)break;Sn=Re.size>0?requestAnimationFrame(t):0};Sn=requestAnimationFrame(t)}var On=class extends ji{constructor(){super(...arguments);this.seen=!1;this.stale=!0;this.job=()=>{!this.isConnected||!this.seen||!this.stale||this.draw===void 0||(this.stale=!1,this.setValue(this.draw()))}}render(n,i){return i()}update(n,[i,o]){let a=this.deps,r=a!==void 0&&a.length===i.length&&i.every((s,d)=>Object.is(s,a[d]));return this.deps=i,this.draw=o,r||(this.stale=!0),this.el===void 0&&n.parentNode instanceof Element&&this.look(n.parentNode),!this.stale||!this.seen&&this.el!==void 0?Qn:(this.stale=!1,o())}look(n){ls(n,o=>{this.seen=o,o&&this.stale&&ps(this.job)})&&(this.el=n)}disconnected(){this.el!==void 0&&cs(this.el),this.seen=!1,Re.delete(this.job)}reconnected(){this.el!==void 0&&this.look(this.el)}},St=Fi(On);var us=2.6;function hs(e,t,n){let i=e?.(t.page),o=i?.layout.tiles??[];if(i===void 0||o.length===0)return;let a=Math.min(...o.map(y=>y.x)),r=Math.min(...o.map(y=>y.y)),s=Math.max(...o.map(y=>y.x+y.width))-a,d=Math.max(...o.map(y=>y.y+y.height))-r;if(!(s>0&&d>0))return;let l=Math.min(n.width/s,n.height/d,us),c={...i.input(l),kindOnly:!0},h=t.states??{},f=t.pages??[],u=t.templates??new Map,m=Object.keys(h),b=m.length===0&&u.size===0&&f.length===0?c:{...c,pages:[...c.pages,...f],states:{...c.states,...h},testedIds:new Set([...c.testedIds??[],...m]),templates:new Map([...c.templates??[],...u])},k=y=>Math.round(y*l*100)/100;return p`<span class="at-pic" style=${`width:${k(s)}px;height:${k(d)}px`}>${o.map(y=>p`<span
    class="at-pic-tile ${t.outline===!0&&y.tile.id===t.tile.id?"outline":""}"
    style=${`left:${k(y.x-a)}px;top:${k(y.y-r)}px;width:${k(y.width)}px;height:${k(y.height)}px`}>${Ko(y.tile,{width:y.width,height:y.height},b,i.layout.unit)}</span>`)}</span>`}var In={one:{width:112,height:92},wide:{width:244,height:92},big:{width:244,height:158}},Cn={all:"All looks",fewer:"Fewer looks",kinds:"Kinds of look"};function fs(e,t,n){if(!$n(e))return{chips:[],foot:void 0};let i=e.live.length;if(!t.all)return{chips:[],foot:{id:`${n}all`,label:Cn.all,count:i,on:!1,to:{all:!0},says:`All ${i} looks`}};let o=Da(e.live),a=o.find(s=>s.feel===t.feel)?.feel,r=(s,d,l)=>({id:`${n}feel-${s??"all"}`,label:d,count:l,on:a===s,to:{all:!0,...s===void 0?{}:{feel:s}},says:`${d}, ${l} ${l===1?"look":"looks"}`});return{chips:o.length<2?[]:[r(void 0,"All",i),...o.map(s=>r(s.feel,s.label,s.count))],foot:{id:`${n}fewer`,label:Cn.fewer,on:!1,to:Wa,says:`Show only the first ${$t}`}}}function gs(e,t){return`${t.name}. ${t.hint}${e.role==="option"&&e.on(t)?" Added.":""}`}function ms(e,t,n){let i=e.on(t),o=Ea(t,e.device,e.kind),a=o||Tn(t,e.device,e.kind),r=e.events(t),s=e.role==="radio";return p`<button type="button" role=${e.role} id=${e.id?.(t)??g} data-look=${t.key}
    class="tl-card ${i?"on":""} ${a?"wide":""} ${o?"big":""} ${e.lit?.(t)===!0?"hl":""}" ?disabled=${e.disabled===!0}
    tabindex=${s&&n?"0":"-1"} aria-checked=${s?i?"true":"false":g} aria-selected=${s?g:i?"true":"false"}
    aria-label=${gs(e,t)} title=${t.hint}
    @mousedown=${s?void 0:d=>d.preventDefault()}
    @pointerdown=${r.down} @pointermove=${r.move} @pointerleave=${r.leave} @click=${r.click}>
    <span class="tl-well" style=${`--k:${t.face?.color??"#8E8E93"}`}>${St([t.key,...e.deps],()=>{let d=e.sample(t);return(d===void 0?void 0:hs(e.frame,d,o?In.big:a?In.wide:In.one))??p`<span class="tl-none">${x("shape")}</span>`})}</span>
    <span class="tl-name"><span>${t.name}</span>${i?p`<i class="tl-tick" aria-hidden="true">${x("check")}</i>`:g}</span>
  </button>`}function ys(e,t,n){let i=e==="ArrowLeft"||e==="ArrowUp";if(e==="ArrowLeft"||e==="ArrowRight"){let a=n.map((r,s)=>s).sort((r,s)=>Math.abs(n[r].top-n[s].top)>1?n[r].top-n[s].top:n[r].left-n[s].left);return a[a.indexOf(t)+(i?-1:1)]??(i?-1:n.length)}let o=Ia(e,t,n);return o!==t?o:i?-1:n.length}function Wn(e,t){if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key))return;let n=[...e.currentTarget.querySelectorAll(t)],i=n.indexOf(e.target);if(i<0)return;e.preventDefault();let o=n.map(r=>r.getBoundingClientRect()),a=e.key==="Home"?0:e.key==="End"?n.length-1:ys(e.key,i,o);n[a]?.focus()}function Gc(e){let t=e.open?.now??{all:!0},{live:n,plain:i}=e.open===void 0?e.looks:Ra(e.looks,t,[...e.looks.live,...e.looks.plain].find(e.on)?.key),{chips:o,foot:a}=e.open===void 0?{chips:[],foot:void 0}:fs(e.looks,t,e.idStart??"tl-"),r=[...n,...i],s=r.find(e.on)??r[0],d=u=>u.map(m=>ms(e,m,m===s)),l=e.role==="option",c=n.length>0&&i.length>0,h=(u,m)=>m.length===0?g:p`<div class="tl-grid" role=${l?"group":g} aria-label=${l?u:g}>${d(m)}</div>`,f=(u,m)=>p`<button type="button" class="${m} ${u.on?"on":""} ${e.litId===u.id?"hl":""}" id=${u.id} role=${l?"option":g}
    tabindex=${l?"-1":g} aria-selected=${l?u.on?"true":"false":g} aria-pressed=${!l&&m==="tl-chip"?u.on?"true":"false":g}
    aria-label=${u.says} @mousedown=${l?b=>b.preventDefault():void 0}
    @click=${b=>ws(b,u,()=>e.open?.to(u.to))}>${u.label}${u.count===void 0?g:p`<i>${u.count}</i>`}</button>`;return p`<div class="tl-all">
    ${o.length===0?g:p`<div class="tl-chips" role="group" aria-label=${Cn.kinds}>${o.map(u=>f(u,"tl-chip"))}</div>`}
    <div class="tl" role=${l?"presentation":"radiogroup"} aria-label=${l?g:e.label} @keydown=${l?void 0:u=>Wn(u,".tl-card:not(:disabled)")}>
      ${h(e.label,n)}
      ${a===void 0?g:f(a,"tl-more")}
      ${c?p`<div class="tl-plain" aria-hidden="true">${Pn}</div>`:g}
      ${h(c?`${e.label}, ${Pn.toLowerCase()}`:e.label,i)}
    </div>
    ${e.note===void 0?g:p`<div class="tl-note">${e.note}</div>`}
  </div>`}function ws(e,t,n){let i=e.currentTarget,o=i?.closest?.(".tl-all")??void 0,a=i!==null&&typeof i.matches=="function"&&i.matches(":focus-visible");n(),!(o===void 0||t.to.feel!==void 0)&&(requestAnimationFrame(()=>(t.to.all?o.querySelector(".tl-chip.on")??o:o).scrollIntoView({block:"nearest"})),a&&requestAnimationFrame(()=>(o.querySelector(".tl-chip.on")??o.querySelector(".tl-more"))?.focus()))}var Vc=W`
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
`;function Ee(e){return ii(e.appVersion,e.appBuild)}function Lt(e){return e.some(t=>t.platform!==void 0||ni(t.appVersion,_t))?"a newer HouseLit":`HouseLit ${ri(_t)}`}function bs(e){let t=e.filter(n=>!Ee(n));if(t.length!==0)return`${K(t.map(n=>n.name))} ${t.length===1?"needs":"need"} ${Lt(t)} for live tiles.`}function Dn(e){return oi(e.appVersion,e.appBuild)}function Na(e,t="the newer looks"){let n=e.filter(i=>!Dn(i));if(n.length!==0)return`${K(n.map(i=>i.name))} ${n.length===1?"needs":"need"} ${Lt(n)} for ${t}.`}function _a(e){return ai(e.appVersion,e.appBuild,ti(e.platform))}function vs(e){let t=e.filter(n=>!_a(n));if(t.length!==0)return`${K(t.map(n=>n.name))} ${t.length===1?"needs":"need"} ${Lt(t)} for the newest tiles.`}function Me(e,t){let n=P(e),i=n.map(de).filter(l=>l.length>0),o=i.length===0?void 0:bs(t),a=i.some(l=>l.every(ue))?Na(t.filter(Ee)):void 0,r=i.some(l=>l.every(se))?vs(t.filter(Dn)):void 0,d=[e,...n].some(l=>typeof l[ft]=="string"&&l[ft]!==""&&l[ft]!==Io)?Na(t,"the style"):void 0;return[...o===void 0?[]:[`${o} Live tiles are buttons there.`],...a===void 0?[]:[`${a} Those tiles are buttons there.`],...r===void 0?[]:[`${r} Those tiles are buttons there.`],...d===void 0?[]:[`${d} The app's own look is drawn there.`]]}var ks=41;function Ka(e){return e!==void 0&&(et(e)?.board??0)>=ks}var xs=80;function Ps(e){return e!==void 0&&(et(e)?.board??0)>=xs}function Fa(e,t){let n=Ps(t)?_a:Ka(t)?Dn:Ee,i=e.filter(r=>!n(r));if(i.length===0)return;let o=K(i.map(r=>r.name)),a=i.length===1;return`${o} ${a?"needs":"need"} ${Lt(i)}. Update ${a?"it, or untick it":"them, or untick them"}.`}function Ha(e,t){let n=e.ask?.options??[];return n.find(i=>i.id===t?.[e.kind])?.id??n[0]?.id}function qa(e,t){let n=Ha(e,t);return{kind:e.kind,live:!0,...n===void 0?{}:e.ask?.send==="area_id"?{area_id:n}:{entity_ids:[n]}}}function $s(e){return e.length>0&&e.every(t=>t==="ipad")}function dp(e,t){return e==="ipad"?t?62:118:V(e)==="iphone"?t?70:78:t?50:104}var ja=[{key:"home",title:"Around the home",line:"One subject each"},{key:"rooms",title:"Rooms",line:"For the room you are in"},{key:"moments",title:"Moments",line:"For what you are doing"},{key:"glance",title:"At a glance",line:"To be read from across the room"}],Ts={bathroom:"rooms",bedroom:"rooms",living:"rooms",laundry:"rooms",garage:"rooms",hallway:"rooms",movie:"moments",dinner:"moments",game:"moments",focus:"moments",workout:"moments",holidays:"moments",gameday:"moments",cookout:"moments",chores:"home",health:"home",baby:"home",lab:"home"};function Ua(e){return Ka(e.kind)?Ts[e.kind]??"glance":"home"}function Ss(e){let t=ja.flatMap(({key:n})=>e.filter(i=>Ua(i)===n));return[...t.filter(n=>n.ready),...t.filter(n=>!n.ready)]}function za(e,t){return kn(e.icons,t.icon,et(t.kind)?.wash[0])}function Ls(e,t,n){let i=e.on===t.kind,o=Ha(t,e.picks);return p`<div class="rp-card ${i?"on":""}">
    <button type="button" class="rp-b" role="radio" aria-checked=${i?"true":"false"} data-ready=${t.kind} title=${t.line} tabindex=${n?"0":"-1"}
      ?disabled=${e.busy} @click=${()=>e.onPage(t.kind)}>
      <span class="rp-art ${e.kinds.includes("iphone")?"":$s(e.kinds)?"p":"w"}">${St([t.kind,o,e.kinds.join(),e.pictureKey?.(t),e.icons,e.picture===void 0],()=>e.kinds.map(a=>e.picture?.(t,a)??p`<span class="rp-wait ${a==="watch"?"":a==="ipad"?"pd":"ph"}"></span>`))}</span>
      <span class="rp-n">${za(e,t)}<span>${t.name}</span></span>
      <span class="rp-line">${t.line}</span>
      <span class="pick-tick ${i?"":"off"}" aria-hidden="true">${i?p`<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>`:g}</span>
    </button>
    ${!i||t.ask===void 0?g:p`<label class="rp-ask"><span>${t.ask.words}</span>
      <select ?disabled=${e.busy} @change=${a=>e.onPick(t.kind,a.target.value)}>
        ${t.ask.options.map(a=>p`<option value=${a.id} ?selected=${a.id===o}>${a.name}</option>`)}
      </select></label>`}
  </div>`}function Ga(e){if(e.pages?.length===0)return g;let t=e.pages===void 0?[]:Ss(e.pages),n=t.filter(a=>!a.ready),i=t.filter(a=>a.ready),o=i.find(a=>a.kind===e.on)??i[0];return p`<div class="rp" role="radiogroup" aria-label="Ready-made pages" @keydown=${a=>Wn(a,".rp-b:not(:disabled)")}>
    <p class="rp-head"><b>Ready-made pages</b><span>Filled with your own devices. Change anything after.</span></p>
    ${e.pages===void 0?p`<p class="rp-none" role="status">Looking at your home…</p>`:ja.map(a=>{let r=i.filter(d=>Ua(d)===a.key);if(r.length===0)return g;let s=r.length===i.length;return p`${s?g:p`<p class="rp-group"><b>${a.title}</b><span>${a.line}</span></p>`}
          <div class="rp-grid ${e.kinds.includes("ipad")?"wide":""}" role="group" aria-label=${s?g:a.title}>${r.map(d=>Ls(e,d,d===o))}</div>`})}
    ${n.length===0?g:p`<p class="rp-none">Not for your home yet</p>
      <ul class="rp-no">${n.map(a=>p`<li title=${a.line}>${za(e,a)}<span><b>${a.name}</b><i>${a.why??"Nothing for it yet"}</i></span></li>`)}</ul>`}
  </div>`}var Va=W`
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
`;var Rn="houselitPage",Ya=2,As=1,Os=2*1024*1024,Nn=/^[a-z0-9_]+\.[a-z0-9_]+$/,Ja=new Set(["id"]);function Qa(e,t){let n=e[t];if(!$(n))return"";let i=n.attributes;return $(i)&&typeof i.friendly_name=="string"?i.friendly_name:""}function En(e,t,n,i=0){if(!(i>64)){if(typeof e=="string"){t(e,n);return}if(Array.isArray(e)){for(let o of e)En(o,t,n,i+1);return}if($(e))for(let[o,a]of Object.entries(e))En(a,t,o,i+1)}}function Mn(e,t,n,i=0){if(i>64)return e;if(typeof e=="string")return n!==void 0&&Ja.has(n)?e:t(e);if(Array.isArray(e))return e.map(o=>Mn(o,t,n,i+1));if($(e)){let o={};for(let[a,r]of Object.entries(e))o[a]=Mn(r,t,a,i+1);return o}return e}function Xa(e,t){let n=new Set,i=[],o=a=>{n.has(a)||!t(a)||(n.add(a),i.push(a))};return En(e,(a,r)=>{if(!(r!==void 0&&Ja.has(r)))if(Nn.test(a))o(a);else for(let s of Zn(a))o(s)}),i}function Is(e){return Array.isArray(e.items)?{...e,items:e.items.map(t=>$(t)?Wi(t):t)}:e}function vp(e,t,n){let i=Is(Ae(e)),o={};for(let a of Xa(i,r=>Object.hasOwn(t,r)))o[a]=Qa(t,a);return vo({[Rn]:jt(i)===36?Ya:As,name:Ve(i),...n===void 0?{}:{device_kind:n},page:i,entities:o})}function kp(e){let t=Ve(e).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);return`houselit-page-${t===""?"page":t}.json`}var Ba="This is not a shared page. In Pages, open a page's \xB7\xB7\xB7 and pick Share page, then copy all of the text.";function At(e){if($(e)&&!(!Array.isArray(e.items)&&!$(e.dynamicConfig)))return e}function te(e){let t=e.trim();if(t==="")return{ok:!1,error:"Paste the text of a shared page."};if(new TextEncoder().encode(t).length>Os)return{ok:!1,error:"This text is too big for one page."};let n;try{n=JSON.parse(t)}catch{return{ok:!1,error:"This text is cut short or changed. Copy all of it again."}}if(!$(n))return{ok:!1,error:Ba};let i,o={},a;if(Rn in n){let r=n[Rn];if(typeof r!="number"||r>Ya)return{ok:!1,error:"This page was shared from a newer version. Update the integration, then paste it again."};if(i=At(n.page),a=si(n.device_kind),$(n.entities))for(let[s,d]of Object.entries(n.entities))Nn.test(s)&&(o[s]=typeof d=="string"?d:"")}else if(Array.isArray(n.pages)){let r=n.pages.filter(s=>At(s)!==void 0);if(r.length>1)return{ok:!1,error:"This text has more than one page. Share one page at a time."};i=At(r[0])}else i=At(n);if(i===void 0)return{ok:!1,error:Ba};if(ko(i))return{ok:!1,error:"This page has a color in it that is not a color, so it was not read."};if(jt(i)===36&&(a="ipad"),Object.keys(o).length===0)for(let r of Xa(i,s=>gi(s)==="entity"))o[r]="";return{ok:!0,share:{page:i,entities:o,...a===void 0?{}:{deviceKind:a}}}}function _n(e,t){let n=new Map;for(let i of Object.keys(t)){let o=i.split(".")[0]??"",a=n.get(o)??[];a.push({entityId:i,name:Qa(t,i)||i}),n.set(o,a)}for(let i of n.values())i.sort((o,a)=>o.name.localeCompare(a.name));return Object.entries(e.entities).filter(([i])=>!Object.hasOwn(t,i)).map(([i,o])=>{let a=i.split(".")[0]??"";return{entityId:i,domain:a,name:o,choices:n.get(a)??[]}})}function xp(e){let t={};for(let n of e){if(n.name==="")continue;let i=n.choices.filter(o=>o.name.toLowerCase()===n.name.toLowerCase());i.length===1&&(t[n.entityId]=i[0].entityId)}return t}function Cs(e){let t=0,n=e.backgroundImageId;typeof n=="string"&&n.trim()!==""&&!cn(n)&&(t+=1);for(let i of P(e))typeof i.iconPhotoId=="string"&&i.iconPhotoId.trim()!==""&&(t+=1);return t}function Kn(e,t){return{name:Ve(e.page),tiles:P(e.page).length,entities:Object.keys(e.entities).length,missing:_n(e,t).length,photos:Cs(e.page)}}function Za(e){let t=(i,o,a=`${o}s`)=>`${i} ${i===1?o:a}`,n=`${e.name}: ${t(e.tiles,"tile")}, ${t(e.entities,"entity","entities")}.`;return e.missing>0&&(n+=` ${e.missing} ${e.missing===1?"is":"are"} not in this home. Pick yours below, or leave ${e.missing===1?"it":"them"}.`),e.photos>0&&(n+=` ${t(e.photos,"photo")} stay${e.photos===1?"s":""} behind.`),n}function Fn(e,t){if(e.deviceKind===t)return{page:Pe(e.page,t),leftOut:[]};let n=We(e.page,t);return e.deviceKind===void 0?{page:Pe(e.page,t),leftOut:n.leftOut}:n}function er(e,t,n){let i=new Map;for(let[s,d]of Object.entries(t))d!==""&&d!==s&&Nn.test(d)&&i.set(s,d);let o=Fn(e,n).page,a=i.size===0?structuredClone(o):Mn(o,s=>i.get(s)??ei(s,i)),r=a.backgroundImageId;if(typeof r=="string"&&r.trim()!==""&&!cn(r)&&delete a.backgroundImageId,Array.isArray(a.items))for(let s of a.items)$(s)&&(delete s.iconPhotoId,delete s.iconPhotoLook);return a}var qn=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function It(e,t){let n=e?.entities?.[t];return n?.hidden!==!0&&(n?.entity_category??null)===null}function Ap(e,t,n){return e.rows.filter(i=>qn.has(i.entityId.slice(0,i.entityId.indexOf(".")))&&It(t,i.entityId)&&!n.has(i.entityId))}var Ws="In no room",Ds="On no floor",tr=["light","climate","water_heater","humidifier","cover","valve","media_player","fan","switch","input_boolean","lock","alarm_control_panel","vacuum","lawn_mower","camera","scene","script","button","input_button","remote","siren","person","weather","calendar","todo","input_select","input_number","timer","automation","binary_sensor","sensor"],Rs=new Map(tr.map((e,t)=>[e,t]));function Es(e,t){let n=Rs.get(T(e))??tr.length;return(t.entities?.[e]?.entity_category??null)===null?n:n+1e3}var Hn=(e,t)=>typeof e=="string"&&e.trim()!==""?e.trim():t;function Op(e,t,n){let i=t.areas??{},o=new Map;for(let u of e){if(t.entities?.[u.entityId]?.hidden===!0)continue;let m=he(t,u.entityId),b=m!==void 0&&Object.hasOwn(i,m)?m:"",k=o.get(b);k===void 0?o.set(b,[u]):k.push(u)}let a=(u,m)=>{let b=o.get(u);if(b===void 0)return;let k=b.map(y=>({c:y,at:Es(y.entityId,t)})).sort((y,E)=>y.at-E.at);return{id:u,name:m,rows:k.map(y=>y.c)}},r=Object.entries(i).flatMap(([u,m])=>{let b=a(u,Hn(m?.name,u));return b===void 0?[]:[{room:b,floor:m?.floor_id??""}]}),s=n===void 0?void 0:r.find(u=>u.room.id===n)?.room,d=r.filter(u=>u.room!==s),l=Object.entries(t.floors??{}).map(([u,m])=>({id:u,name:Hn(m?.name,u)})),c=new Set(l.map(u=>u.id)),h=l.flatMap(u=>{let m=d.filter(b=>b.floor===u.id).map(b=>b.room);return m.length===0?[]:[{...u,rooms:m}]}),f=d.filter(u=>!c.has(u.floor)).map(u=>u.room);return f.length>0&&h.push({id:"",name:h.length===0?void 0:Ds,rooms:f}),{page:s,floors:h,none:a("",Ws)}}var Ms=8,Ip=24;function Cp(e,t=Ms){return e-t<=1?e:t}function Wp(e){return[...e.page===void 0?[]:[e.page],...e.floors.flatMap(t=>t.rooms),...e.none===void 0?[]:[e.none]]}var Ot=e=>` ${e.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()} `;function Dp(e,t){let n=Object.entries(t.areas??{}).map(([d,l])=>({id:d,said:Ot(Hn(l?.name,d))})).filter(d=>d.said.trim()!==""),i=Ot(typeof e.name=="string"?e.name:""),o=n.find(d=>d.said===i)??n.filter(d=>i.includes(d.said)).sort((d,l)=>l.said.length-d.said.length)[0];if(o!==void 0)return o.id;let a=new Map,r=0;for(let d of P(e)){let l=he(t,L(d));l===void 0||!Object.hasOwn(t.areas??{},l)||(r+=1,a.set(l,(a.get(l)??0)+1))}let s=[...a].sort((d,l)=>l[1]-d[1])[0];return s!==void 0&&s[1]>=2&&s[1]*2>r?s[0]:void 0}function Rp(e){return e?.state==="unavailable"?"Unavailable":void 0}function Ep(e,t,n){let i=(o,a)=>o.trim().toLowerCase()===a.trim().toLowerCase();return n===void 0||!t.some(o=>i(o,e))||Ot(e).includes(Ot(n))?e:`${n} ${e}`}function ou(e,t){if(t===e.start)return e;let{ticksBeforePaste:n,ticksHint:i,...o}=e,a=t==="map"&&o.forKind!==void 0&&o.forKind!=="ipad"?{...o,forKind:"iphone"}:o;return t==="shared"?{...a,start:t,owners:[],ticksBeforePaste:{owners:e.owners,...i===void 0?{}:{hint:i}}}:e.start==="shared"&&n!==void 0&&e.owners.length===0?{...a,start:t,owners:n.owners,...n.hint===void 0?{}:{ticksHint:n.hint}}:{...a,start:t,...i===void 0?{}:{ticksHint:i}}}function au(e,t){let{note:n,made:i,...o}=e;return{...o,forKind:t,...e.start==="map"&&t!=="iphone"&&t!=="ipad"?{start:"empty"}:{}}}var Ns="dialog.lib-new-page";function _s(e){let t=new Set;for(let n of Object.keys(e?.states??{})){if(!It(e,n))continue;let i=he(e,n);i!==void 0&&t.add(i)}return Object.entries(e?.areas??{}).filter(([n])=>t.has(n)).map(([n,i])=>({id:n,name:typeof i?.name=="string"&&i.name.trim()!==""?i.name.trim():n})).sort((n,i)=>n.name.localeCompare(i.name))}function Ct(e,t){let n={controls:[],more:[]};if(t===void 0)return n;for(let[o,a]of Object.entries(e?.states??{})){if(!It(e,o)||he(e,o)!==t)continue;let r=a?.attributes?.friendly_name,s=typeof r=="string"&&r.trim()!==""?r.trim():o,d=o.slice(0,o.indexOf("."));(qn.has(d)?n.controls:n.more).push({entityId:o,name:s})}let i=(o,a)=>o.name.localeCompare(a.name)||o.entityId.localeCompare(a.entityId);return n.controls.sort(i),n.more.sort(i),n}function Ne(e,t){let n=[...t.controls,...t.more].map(i=>i.entityId);return e.picked===void 0?t.controls.map(i=>i.entityId):n.filter(i=>e.picked.includes(i))}function ru(e,t,n,i){let o=Ne(e,t),a=i?[...o.filter(d=>d!==n),n]:o.filter(d=>d!==n),{note:r,...s}=e;return{...s,picked:a}}var ir=12;function _e(e){let t=e.speakers??[],n=t.map(a=>a.entity_id),i=t.filter(a=>a.on===!0).map(a=>a.entity_id),o=i.length===0?n:i;return(e.pickedSpeakers===void 0?o:n.filter(a=>e.pickedSpeakers.includes(a))).slice(0,ir)}function su(e,t,n){let i=_e(e),{note:o,...a}=e;return{...a,pickedSpeakers:n?[...i.filter(r=>r!==t),t]:i.filter(r=>r!==t)}}var or="wa-new-page-devices",Un;function du(e){try{let t=(e??globalThis.localStorage)?.getItem(or),n=t?JSON.parse(t):void 0;if(Array.isArray(n))return n.filter(i=>typeof i=="string")}catch{}return Un===void 0?void 0:[...Un]}function lu(e,t){Un=[...e];try{(t??globalThis.localStorage)?.setItem(or,JSON.stringify(e))}catch{}}function Ks(e,t,n){let i=e.filter(o=>n?.(o.ownerId)!==!0);return t===void 0?i.map(o=>o.ownerId):i.filter(o=>t.some(a=>w(a,o.ownerId))).map(o=>o.ownerId)}var cu="Ticked like your last new page.",pu="Ticked for the watch you just paired.";function uu(e,t,n){return["watch","iphone","ipad"].flatMap(i=>{let o=e.filter(a=>q(a)===i);return Ks(o,t?.some(a=>o.some(r=>w(a,r.ownerId)))===!0?t:void 0,n)})}function hu(e,t,n,i){return{name:e,busy:!1,owners:t,start:"empty",...n===void 0?{}:{ticksHint:n},...i===void 0?{}:{forKind:i}}}function fu(e,t,n,i){let o=i?t.filter(a=>w(a.ownerId,n)||e.owners.some(r=>w(r,a.ownerId))).map(a=>a.ownerId):e.owners.filter(a=>!w(a,n));return{...e,owners:o}}function ar(e,t){return e.start==="ready"?t.ready?.find(n=>n.kind===e.ready):void 0}function Wt(e,t,n){let i=we(e,t,n);return n.filter(o=>qt(o,i)!==void 0&&e.owners.some(a=>w(a,o.ownerId)))}function Ke(e,t){return e.fromPage===void 0?void 0:t.pages.find(n=>w(n.id,e.fromPage))}function we(e,t,n){if(e.start==="map")return[e.forKind==="ipad"||e.forKind===void 0&&n.length>0&&n.every(di)?"ipad":"iphone"];if(e.forKind!==void 0)return e.forKind==="both"?Fs(n).filter(a=>!e.made?.includes(a)):[e.forKind];let i=a=>["watch","iphone","ipad"].filter(r=>a.some(s=>q(s)===r)),o=i(n.filter(a=>e.owners.some(r=>w(r,a.ownerId))));if(o.length>0)return o;if(e.start==="page"){let a=Ke(e,t)?.deviceKind;if(a!==void 0)return[a]}if(e.start==="shared"){let a=te(e.shared??"");if(a.ok&&a.share.deviceKind!==void 0)return[a.share.deviceKind]}return[i(n)[0]??"watch"]}function Fs(e){let t=Ht(e);return t.includes("ipad")?t:["iphone","watch"]}function gu(e,t,n){if(e.start!=="page")return!1;let i=Ke(e,t)?.deviceKind;return i!==void 0&&i!==n}function Dt(e,t){if(e.name.trim()==="")return"Type a name to start.";if(e.start==="ready"){let n=ar(e,t);if(n===void 0)return"Pick a ready-made page.";if(!n.ready)return n.why??"Your home has nothing for this page yet.";let i=Fa(Wt(e,t,t.devices??[]),n.kind);if(i!==void 0)return i}if(e.start==="room"){if(e.areaId===void 0)return"Pick a room.";if(Ne(e,Ct(t.hass,e.areaId)).length===0)return"Tick something in the room."}if(e.start==="music"){if(e.speakers===void 0)return sr(e);if(e.speakers.length===0)return"Home Assistant has no speaker yet.";if(_e(e).length===0)return"Tick at least one speaker."}if(e.start==="page"&&(e.fromPage===void 0||Ke(e,t)===void 0))return"Pick a page to start from.";if(e.start==="map"&&t.mapFloorId===void 0)return t.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(e.start==="shared"){let n=te(e.shared??"");if(!n.ok)return n.error}}function Hs(e,t){let n=e.start==="shared"?te(e.shared??""):void 0,i=e.start==="page"?Ke(e,t)?.item:n?.ok===!0?n.share.page:void 0;return i===void 0?[]:Me(i,Wt(e,t,t.devices??[]))}function mu(e,t,n,i){if(Dt(e,t)!==void 0)return;let o={page_id:n.toUpperCase(),name:e.name.trim(),device_kind:i},a=ar(e,t);if(a!==void 0)return{...o,...qa(a,e.readyPicks)};if(e.start==="room"){let r=Wt(e,t,t.devices??[]).filter(s=>ve(s,i)).every(Ee);return{...o,kind:"room",area_id:e.areaId,entity_ids:Ne(e,Ct(t.hass,e.areaId)),live:r}}if(e.start==="music")return{...o,kind:"music",entity_ids:_e(e)}}function yu(e,t,n,i,o){if(Dt(e,t)!==void 0)return;let a=e.name.trim(),r=n.toUpperCase();if(e.start==="map")return{schemaVersion:1,pages:[wo(r,a,t.mapFloorId,void 0,i==="ipad")]};if(e.start==="shared"){let d=te(e.shared??"");return d.ok?{schemaVersion:1,pages:[zt(er(d.share,e.sharedPicks??{},i),r,a)]}:void 0}if(e.start==="page"){let d=Ke(e,t);return{schemaVersion:1,pages:[zt(Pe(d.item,i),r,a)]}}if(e.start==="room"||e.start==="music"||e.start==="ready"){if(o===void 0)return;let d={states:t.hass?.states??{},...t.hass?.entities===void 0?{}:{entities:t.hass.entities}};return{schemaVersion:1,pages:[$a(o,d)]}}let s={schemaVersion:1,pages:[qs(r,a,i)]};return e.start==="auto"?Ro(s,r):s}function qs(e,t,n){let i=bi(e,t);return n==="ipad"?{...i,[li]:36,...oe}:i}function js(e,t,n){let i=Dt(e,t);if(i!==void 0)return i;let o=e.name.trim(),a=we(e,t,n),r=Wt(e,t,n),s=r.length===0?"on no device yet. Tick a device any time.":r.length===1?`on ${r[0].name}.`:`on ${r.length} devices.`;if(e.start==="room"){let d=Ne(e,Ct(t.hass,e.areaId)).length;return`${o}, ${d} ${d===1?"thing":"things"}, ${s}`}if(e.start==="music"){let d=_e(e).length;return`${o}, ${d} ${d===1?"speaker":"speakers"}, ${s}`}if(e.start==="shared"){let d=te(e.shared??""),l=d.ok?Kn(d.share,t.hass?.states??{}).tiles:0;return`${o}, ${l} ${l===1?"tile":"tiles"}, ${s}`}if(e.start==="ready")return`${o}, ${a.length>1?"a page for each, ":""}filled from your home, ${s}`;if(e.start==="map")return`${o}, a map page ${s}`;if(a.length>1){let[d,...l]=["watch","iphone","ipad"].filter(c=>a.includes(c)).map(c=>_(c,n));return`${o}, a page for the ${K([d,...l.map(c=>`one for the ${c}`)])}, ${s}`}return`${o}, ${e.start==="auto"?"an auto page":"a page"} ${s}`}var Us={empty:"Empty",room:"Room",music:"Music",page:"From a page",auto:pn.kind,map:"Home map",shared:"Paste a page",ready:"Ready-made"};function nr(e,t,n){switch(e){case"empty":return"Add tiles yourself.";case"room":return"Everything in one room, already in place.";case"music":return"What plays, your speakers and search.";case"page":return"A copy of a page's tiles, to change on its own.";case"auto":return pn.note;case"map":return t??(n?"The whole screen is your home's live map.":"On the iPhone the whole page is your home's live map. The watch shows it as one tile.");case"shared":return"A page someone shared with you.";case"ready":return"Filled with your own devices."}}function zs(e){return e==="room"?"home":e==="music"?"music":e==="page"?"duplicate":e==="auto"?"states":e==="map"?"place":e==="shared"?"paste":"grid"}function rr(e,t,n,i,o,a){return p`<label class="np-check" title=${n}>
    ${Ta(e.icons,e.hass?.states??{},n)}
    <span class="np-check-t"><span class="np-check-n">${i}</span><span class="np-check-k">${Ye(T(n))}</span></span>
    <input type="checkbox" .checked=${B(t)} ?disabled=${o} @change=${r=>a(r.target.checked)} />
    <span class="np-check-m" aria-hidden="true">${x("check")}</span>
  </label>`}function jn(e,t,n){return p`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${e}</span>
    <span class="new-step-title">${t}</span>
    <span class="new-step-hint">${n}</span>
  </div>`}function Gs(e){return e?p`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:p`<span class="pick-tick off" aria-hidden="true"></span>`}function Vs(e,t,n){let i=Ht(t.devices),o=[...i.map(a=>[a,pi(_(a,t.devices))]),["both",i.length>2?"All three":"Both"]];return p`<div class="np-for">
      <div class="np-seg" role="radiogroup" aria-label="What the page is for">${o.map(([a,r])=>p`<button type="button" role="radio"
        class=${e.forKind===a?"on":""} aria-checked=${e.forKind===a?"true":"false"} data-for=${a} ?disabled=${e.busy}
        @click=${()=>n.onFor(a)}>${r}</button>`)}</div>
      ${e.forKind==="both"?p`<p class="np-none">${e.made!==void 0?"This makes the pages that are left":i.length>2?"All three makes three pages":"Both makes two pages"}, one for each. You can change them apart.</p>`:e.forKind==="ipad"?p`<p class="np-none">One page that fills the iPad. iPhone pages stand side by side there.</p>`:g}
    </div>`}function Bs(e,t,n,i,o,a){return p`<button type="button" class="np-chip ${e?"on":""}" aria-pressed=${e?"true":"false"} data-owner=${t.ownerId}
    title=${a??g} style=${n===void 0?g:`--c:${n}`} ?disabled=${i} @click=${()=>o(!e)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${t.name}</span>
  </button>`}function Ys(e,t,n){let i=e.forKind===void 0?void 0:we(e,t,t.devices),o=(a,r)=>{let s=t.devices.filter(d=>q(d)===a&&(i===void 0||qt(d,i)!==void 0));return s.length===0?g:p`<div class="np-group" role="group" aria-label=${r}>
      <span class="np-kind">${x(pe(a))}<span>${r}</span></span>
      <div class="np-chips">${s.map(d=>{let l=t.locked?.(d.ownerId);return Bs(e.owners.some(c=>w(c,d.ownerId)),d,t.colorOf?.(d.ownerId),e.busy||l!==void 0,c=>n.onDevice(d.ownerId,c),l)})}</div>
    </div>`};return p`<div class="np-devices">${o("watch","Watches")}${o("iphone",ie("iPhones","Phones"))}${o("ipad","iPads")}</div>`}function Js(e,t,n){let i=_s(t.hass);if(i.length===0)return p`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let o=Ct(t.hass,e.areaId),a=new Set(Ne(e,o)),r=s=>s.map(d=>rr(t,a.has(d.entityId),d.entityId,d.name,e.busy,l=>n.onEntity(d.entityId,l)));return p`<label class="np-area"><span>Room</span>
      <select ?disabled=${e.busy} @change=${s=>n.onArea(s.target.value)}>
        <option value="" ?selected=${e.areaId===void 0} disabled>Pick a room</option>
        ${i.map(s=>p`<option value=${s.id} ?selected=${s.id===e.areaId}>${s.name}</option>`)}
      </select></label>
    ${e.areaId===void 0?g:p`<div class="np-room">
      ${o.controls.length===0?p`<p class="np-none">Nothing to tap in this room.</p>`:r(o.controls)}
      ${o.more.length===0?g:p`<p class="np-more">More in this room</p>${r(o.more)}`}
    </div>`}`}function sr(e){return e.note?.kind==="err"?"Home Assistant did not say which speakers it has. Press Music to ask again.":"Looking for your speakers\u2026"}function Qs(e,t,n){if(e.speakers===void 0)return p`<p class="np-none" role="status">${sr(e)}</p>`;if(e.speakers.length===0)return p`<p class="np-none">Home Assistant has no speaker yet. Add one there first.</p>`;let i=new Set(_e(e)),o=i.size>=ir;return p`<div class="np-room">
    ${e.speakers.map(a=>rr(t,i.has(a.entity_id),a.entity_id,a.name,e.busy||o&&!i.has(a.entity_id),r=>n.onSpeaker(a.entity_id,r)))}
  </div>`}function Xs(e,t){return e.deviceKind===void 0||!Ji(t)?e.name:`${e.name} (${_(e.deviceKind,t)})`}function Zs(e,t,n){return t.pages.length===0?p`<p class="np-none">Your home has no page to start from yet.</p>`:p`<label class="np-area"><span>Page</span>
    <select ?disabled=${e.busy} @change=${i=>n.onFromPage(i.target.value)}>
      <option value="" ?selected=${e.fromPage===void 0} disabled>Pick a page</option>
      ${t.pages.map(i=>p`<option value=${i.id} ?selected=${e.fromPage!==void 0&&w(e.fromPage,i.id)}>${Xs(i,t.devices)}</option>`)}
    </select></label>`}function ed(e,t,n,i){let o=e.name===""?e.entityId:`${e.name} (${e.entityId})`;return p`<label class="np-miss" title=${e.entityId}>
    <span class="np-miss-n">${o}</span>
    <select ?disabled=${n.busy} aria-label=${`Use for ${o}`} @change=${a=>i.onSharedPick(e.entityId,a.target.value)}>
      <option value="" ?selected=${t===""}>Leave it (shows as missing)</option>
      ${e.choices.map(a=>p`<option value=${a.entityId} ?selected=${a.entityId===t}>${a.name}</option>`)}
    </select>
  </label>`}function td(e,t){let n=te(e.shared??"");return n.ok?we(e,t,t.devices).flatMap(i=>ce(Fn(n.share,i).leftOut,i,t.devices)):[]}function nd(e,t,n){let i=e.shared??"",o=i.trim()===""?void 0:te(i),a=t.hass?.states??{},r=o?.ok===!0?_n(o.share,a):[],s=d=>{let l=d.target,c=l.files?.[0];l.value="",c!==void 0&&c.text().then(h=>n.onShared(h))};return p`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${B(i)} ?disabled=${e.busy} @input=${d=>n.onShared(d.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${e.busy} @change=${s} /></label>
      ${o===void 0?p`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:o.ok?p`<span class="np-none">${[Za(Kn(o.share,a)),...td(e,t)].join(" ")}</span>`:p`<span class="np-none np-bad">${o.error}</span>`}
    </div>
    ${r.length===0?g:p`<div class="np-room np-misses">
      ${r.map(d=>ed(d,e.sharedPicks?.[d.entityId]??"",e,n))}
    </div>`}`}function wu(e,t,n){let i=Dt(e,t),o=["empty","room","music","page","shared","auto","map"],a=t.devices.length>0,r=we(e,t,t.devices).length,s=r>2?"Make all three pages":r>1?"Make both pages":"Make the page";return p`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>n.onClose()}
    @cancel=${d=>{d.preventDefault(),e.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${d=>{d.preventDefault(),i===void 0&&!e.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="new-head-note">${a?"Name it, tick its devices, pick a start.":"Name it, pick a start."}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${e.busy} @click=${()=>n.onClose()}>${x("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${jn(1,"Name it","The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${B(e.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${e.busy} @input=${d=>n.onName(d.target.value)} />
        </section>
        ${a?p`<section class="new-step np-step-devices">
          ${jn(2,e.forKind===void 0?"Which devices":"What it is for",e.ticksHint??"The devices that show it. Change it any time.")}
          ${e.forKind===void 0?g:Vs(e,t,n)}
          ${Ys(e,t,n)}
          ${t.waitOuts??g}
        </section>`:g}
        <section class="new-step step-shapes">
          ${jn(a?3:2,"How it starts","Empty, from something you have, or a ready-made page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${o.map(d=>{let l=e.start===d,c=d==="map"&&t.mapFloorId===void 0;return p`<button type="button" class="shape-card np-start ${l?"on":""}" role="radio" aria-checked=${l?"true":"false"}
                data-start=${d} ?disabled=${e.busy||c} title=${nr(d,t.mapRefusal,e.forKind==="ipad")} @click=${()=>n.onStart(d)}>
                ${d==="map"?xo("ALPHA"):g}
                <span class="shape-arts">${x(zs(d))}</span>
                <span class="shape-card-name">${Us[d]}</span>
                <span class="shape-card-note np-start-n">${nr(d,d==="map"?t.mapRefusal:void 0,e.forKind==="ipad")}</span>
                ${Gs(l)}
              </button>`})}
          </div>
          ${e.start==="room"?Js(e,t,n):e.start==="music"?Qs(e,t,n):e.start==="page"?Zs(e,t,n):e.start==="shared"?nd(e,t,n):g}
          ${Ga({pages:t.ready,on:e.start==="ready"?e.ready:void 0,picks:e.readyPicks,kinds:we(e,t,t.devices),busy:e.busy,icons:t.icons,onPage:n.onReady,onPick:n.onReadyPick,...t.readyPicture===void 0?{}:{picture:t.readyPicture},...t.readyPictureKey===void 0?{}:{pictureKey:t.readyPictureKey}})}
        </section>
        ${Hs(e,t).map(d=>p`<p class="lt-line warn" role="status">${d}</p>`)}
        ${e.note===void 0?g:p`<p class="lt-line ${e.note.kind}" role="status">${e.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${js(e,t,t.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${i!==void 0||e.busy} title=${i??s}>${e.busy?"Making\u2026":s}</button>
      </div>
    </form>
  </dialog>`}function bu(e){let t=e?.querySelector?.(Ns);t&&(!t.open&&typeof t.showModal=="function"&&t.showModal(),t.querySelector("input.new-name")?.select())}var vu=W`
  ${Sa}
  ${Va}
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
`;var lr=3;function dr(e,t){return fe(e,t)!=="ipad"&&!$(e.item.dynamicConfig)}function cr(e,t,n){let i=Te(e,"pages",t);if(i===void 0||!dr(i,n))return[];let o=fe(i,n);return e.pages.filter(a=>!w(a.id,t)&&fe(a,n)===o&&dr(a,n))}function pr(e,t={}){let n=36/e.length,i=u=>e.some(m=>w(xe(m)??"",u)),o=[],a=[],r=[],s={id:"",items:[]};e.forEach((u,m)=>{let b=bn(u,"ipad",t);o.push(...b.leftOut);let k=[];for(let M of b.tiles){let v=rd(M,i)?"joined":$e(s,L(M))!==void 0?"twice":void 0;v!==void 0?o.push({name:Ce(M,t),why:v}):(s={...s,items:[...P(s),M]},k.push(nt(M,i)))}let y=ad(Ae({...u,items:bt(k,u,"iphone")}),r);r.push(...zn(y));let E=od(y,e[0].dress),U=m*n;a.push({...sd(u),gridCol:U,gridRow:0,colSpan:n,rowSpan:1});for(let[M,v]of id(P(E))){let[z,G]=[v.col,v.col+v.colSpan].map(Cr=>Math.floor(Cr*n/12+.5));a.push({...Xe(M),gridCol:U+z,colSpan:G-z,gridRow:v.row+1,rowSpan:v.rowSpan})}}),a.sort((u,m)=>Number(u.gridRow)-Number(m.gridRow)||Number(u.gridCol)-Number(m.gridCol));let{mapPage:d,slideRightAway:l,watchFitToScreen:c,...h}=Ae({...e[0],items:[]}),f=t.name?.trim();return{page:ae({...h,...f?{name:f}:{},groups:r,items:a,...oe},"ipad"),leftOut:o}}var ur=e=>T(L(e))==="divider"||tt(e)?.id==="head";function id(e){let t=e.map(n=>[n,{...Q(n)}]);for(let[n,i]of t){let o=i.row+i.rowSpan,a=t.map(([,r])=>r).filter(r=>r!==i);if(!(i.rowSpan===1||!ur(n)||a.some(r=>r.row<o&&r.row+r.rowSpan>i.row))){for(let r of a)r.row>=o&&(r.row-=i.rowSpan-1);i.rowSpan=1}}return t}function od(e,t){if(e.dress===t)return e;let n=i=>"dress"in i||ur(i)?i:{...i,dress:e.dress||"none"};return{...e,items:P(e).map(n)}}var zn=e=>Array.isArray(e.groups)?e.groups:[];function ad(e,t){let n=r=>$(r)&&typeof r.id=="string"?r.id:void 0,i=t.map(n),o=zn(e).map(n).filter(r=>r!==void 0&&i.some(s=>s!==void 0&&w(s,r))).map(r=>[r,wi().toUpperCase()]);if(o.length===0)return e;let a=r=>typeof r=="string"?o.find(([s])=>w(s,r))?.[1]:void 0;return{...e,groups:zn(e).map(r=>a(n(r))===void 0?r:{...r,id:a(n(r))}),items:P(e).map(r=>a(r.groupId)===void 0?r:{...r,groupId:a(r.groupId)})}}function rd(e,t){let n=L(e),i=T(n)==="page"||T(n)==="show_page"?Be(n):void 0;return i!==void 0&&t(i)}function sd(e){let t=typeof e.name=="string"&&e.name!==""?e.name:"Page";return{...Gi({face:"head",device:"iphone",name:t}),live:{face:"head",set:{count:!1}}}}var dd=210,ld="dialog.lib-copy-kind",hr=e=>p`<p class="lt-line warn" role="status">${e}</p>`;function cd(e,t,n,i,o){let a=i.flatMap(r=>r.off?[]:n?.pages.find(s=>w(s.id,r.itemId))?.owners??[]);return Me({...e,items:De(e,t)},o.filter(r=>a.some(s=>w(s,r.ownerId))))}var fr=class{constructor(t,n){this.host=t;this.input=n;t.addController(this)}hostUpdated(){if(this.form===void 0)return;let n=this.host.renderRoot?.querySelector?.(ld);n&&!n.open&&typeof n.showModal=="function"&&n.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(t,n=yn(fe(t,this.input().devices),this.input().devices)[0]){if(n===void 0)return;let i=this.input();this.form=ua(t,n,vt(n,i.devices,i.locked)),this.from=t,this.look(this.form,i),this.host.requestUpdate()}look(t,n){let i=this.from?.item;if(i===void 0)return;let o=(t.beside??[]).flatMap(s=>{let d=n.library===void 0?void 0:Te(n.library,"pages",s)?.item;return d===void 0?[]:[d]}),a=this.options(n,t.kind),r=o.length===0?We(i,t.kind,a):pr([i,...o],{...a,name:t.joinName??this.prefilledName(t,n)});this.seen={page:r.page,leftOut:ce(r.leftOut,t.kind,n.devices)}}prefilledName(t,n){let i=(t.beside??[]).map(o=>(n.library===void 0?void 0:Te(n.library,"pages",o)?.name)??"");return ga([t.name,...i])}setBeside(t,n){let i=fa(t,n);this.look(i,this.input()),this.set(i)}openTiles(t,n,i,o=yn(n,this.input().devices)[0]){i.length===0||o===void 0||(this.form={what:"tiles",page:t,tileIds:[...i],kind:o,busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let t=this.form;if(t===void 0)return g;let n=this.input(),i=t.what==="page"?`Copy ${t.name} to ${Ge(_(t.kind,n.devices))}`:`Copy ${this.tilesName(t,n)} to which ${_(t.kind,n.devices)} page?`;return p`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${i} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${i}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>this.close()}>${x("close")}</button></div>
        ${t.done!==void 0?this.renderDone(t.done,n):t.what==="page"?this.renderPage(t,n):this.renderTiles(t,n)}
      </div>
    </dialog>`}renderPage(t,n){let i=vt(t.kind,n.devices,n.locked),o=_(t.kind,n.devices),a=vn(t,i,n.admin),r=t.kind==="watch",s=t.kind==="ipad",d=n.library?.pages.some(c=>w(c.id,t.itemId)&&c.deviceKind==="ipad")===!0,l=this.seen===void 0?void 0:n.picture?.(this.seen.page,t.kind,r?132:s?dd:112);return p`<div class="new-body ck-page ${s?"pad":""}">
        ${l===void 0?g:p`<div class="ck-pic ${r?"watch":""}">${l}</div>`}
        <div class="ck-words">
          ${s?this.renderBeside(t,n):g}
          ${t.beside===void 0?p`<p>You get a new ${o} page with the same tiles, arranged for the ${r?"small":d?"smaller":"bigger"} screen.</p>
              <p>After that they are two pages. A change to one never touches the other.</p>`:p`<p>You get a new ${o} page with ${t.beside.length>1?"the three pages":"both pages"} side by side, each under its name.</p>
              <label class="ck-name"><span>Name</span><input type="text" .value=${B(t.joinName??this.prefilledName(t,n))} maxlength="80" ?disabled=${t.busy}
                @input=${c=>this.set(ma(t,c.target.value))} /></label>
              <p>After that it is a page of its own. A change to it never touches the others.</p>`}
          ${(this.seen?.leftOut??[]).map(c=>p`<p class="ck-left">${c}</p>`)}
          ${i.length===0?p`<p class="ck-left">Your home has no ${o} that can take it yet. The copy waits in your pages.</p>`:p`<div class="ck-devs" role="group" aria-label="Show it on">${dn(i.map(c=>({ownerId:c.ownerId,name:c.name,kind:c.kind,color:n.colorOf?.(c.ownerId),on:t.owners.some(h=>w(h,c.ownerId)),title:`Show the copy on ${c.name}`,busy:t.busy}))).map(c=>ln(c,(h,f)=>this.set(ha(t,i,h,f))))}</div>`}
          ${this.pageOff(t,n).map(hr)}
          ${t.note===void 0?g:p`<p class="lt-line ${t.note.kind}" role="alert">${t.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${a??g}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${t.busy||a!==void 0||n.store===void 0}
          title=${a??"Make the copy"} @click=${()=>{this.makePage(t)}}>${t.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}renderBeside(t,n){let i=n.library===void 0?[]:cr(n.library,t.itemId,n.devices);if(i.length===0)return g;let o=t.beside,a=(d,l,c)=>p`<button type="button" role="radio" class=${d?"on":""}
      aria-checked=${d?"true":"false"} ?disabled=${t.busy} @click=${()=>{d||this.setBeside(t,c)}}>${l}</button>`,r=(o?.length??0)>=lr-1,s=dn(i.map(d=>{let l=o?.some(c=>w(c,d.id))===!0;return{ownerId:d.id,name:d.name,kind:"iphone",color:void 0,on:l,busy:t.busy,title:l?`Take ${d.name} away`:`Put ${d.name} beside it`,...r&&!l?{stuck:"Three pages fill the screen."}:{}}}));return p`<div class="ck-ways" role="radiogroup" aria-label="How it fills the iPad">
        ${a(o===void 0,"Fill the screen",void 0)}${a(o!==void 0,"Beside other pages",[])}</div>
      ${o===void 0?g:p`<div class="ck-devs ck-beside" role="group" aria-label="Beside it">${s.map(d=>ln(d,(l,c)=>this.setBeside(t,c?[...o,l]:o.filter(h=>!w(h,l)))))}</div>`}`}pageOff(t,n){return this.seen===void 0?[]:Me(this.seen.page,n.devices.filter(i=>t.owners.some(o=>w(o,i.ownerId))))}async makePage(t){let n=this.input();if(n.store===void 0||t.busy)return;let i={...t,busy:!0};this.set(i);let o=await ya(n.store,t,n.devices,n.admin,this.prefilledName(t,n)),a=this.pageOff(t,n);this.form===i&&this.set(o.done===void 0?o:{...o,done:{...o.done,leftOut:[...o.done.leftOut,...a]}})}renderTiles(t,n){let i=_(t.kind,n.devices),o=De(t.page,t.tileIds),{leftOut:a}=We({...t.page,id:"",items:o},t.kind,this.options(n,t.kind)),r=a.length===o.length,s=n.library===void 0||r?[]:wa(n.library,t.kind,o,n.devices);return p`<div class="new-body">
        ${ce(a,t.kind,n.devices).map(d=>p`<p class="ck-left">${d}</p>`)}
        ${r?g:s.length===0?p`<p class="ck-left">Your home has no ${i} page these can go on yet. Make one with New page, or copy the whole page.</p>`:p`<div class="ck-list">${s.map(d=>p`<button type="button" class="ck-to" ?disabled=${d.off||t.busy} @click=${()=>{this.makeTiles(t,d.itemId)}}>
              ${x(pe(t.kind))}<span>${d.name}</span><small>${d.where}</small></button>`)}</div>
            ${cd(t.page,t.tileIds,n.library,s,n.devices).map(hr)}`}
        ${t.note===void 0?g:p`<p class="lt-line ${t.note.kind}" role="alert">${t.note.text}</p>`}
      </div>`}async makeTiles(t,n){let i=this.input();if(i.store===void 0||t.busy)return;let{note:o,...a}=t,r={...a,busy:!0};this.set(r);let s=await ba(i.store,t.page,t.tileIds,n,t.kind,this.options(i,t.kind));this.form===r&&this.set(s.ok?{...a,done:{itemId:n,said:ka(s,this.tilesName(t,i)),leftOut:ce(s.leftOut,t.kind,i.devices)}}:{...a,note:{kind:"err",text:`Not copied. ${s.text}`}})}renderDone(t,n){return p`<div class="new-body ck-done" role="status">
        <p>${t.said}</p>
        ${t.leftOut.map(i=>p`<p class="ck-left">${i}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),n.onOpen(t.itemId)}}>Open it</button>
      </div>`}tilesName(t,n){return va(De(t.page,t.tileIds),this.options(n,t.kind))}options(t,n){return{...t.library===void 0?{}:{hasPage:xa(t.library,n)},...t.nameOf===void 0?{}:{nameOf:t.nameOf}}}set(t){this.form=t,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},zu=W`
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
`;var Fe=236,Gn=86,yr={topCenter:-90,topRight:-45,rightCenter:0,bottomRight:45,bottomCenter:90,bottomLeft:135,leftCenter:180,topLeft:-135},Rt=["topCenter","topRight","rightCenter","bottomRight","bottomCenter","bottomLeft","leftCenter","topLeft"];function pd(e,t){if(Math.hypot(e,t)<44)return;let n=Math.atan2(t,e)*180/Math.PI,i,o=1/0;for(let[a,r]of Object.entries(yr)){let s=Math.abs((n-r+540)%360-180);s<o&&(o=s,i=a)}return i}function ud(e,t){let n=[];for(let i of t){let o=e===void 0?void 0:eo(e,i)?.menus?.entity,a=e===void 0?void 0:en(e,o),r=n.find(s=>s.menuId===void 0?a===void 0:a!==void 0&&w(s.menuId,a.id));r!==void 0?r.owners.push(i):n.push({menuId:a?.id,name:a?.name??"The app's own menu",owners:[i]})}return n}function wr(e){let t=Se(e);return nn(t)===void 0?"all":t}function hd(e){return`${nn(wr(e))?.label??"All"} menu`}function fd(e){return Se(e)!==""}function Vn(e,t,n){if(!le(t).includes(n))return ct(e,n);let i={list:"entity",entityId:n};return on(e,i,structuredClone(Le(t,i)))}function gr(e,t){if(le(e).includes(t))return e;let n=structuredClone(rn(e,Se(t)));return n.length===0?uo(e,t):on(e,{list:"entity",entityId:t},n)}function He(e,t,n){let i=a=>le(a).includes(n);if(i(e)!==i(t))return!1;if(!i(e))return!0;let o={list:"entity",entityId:n};return JSON.stringify(Le(e,o))===JSON.stringify(Le(t,o))}function Et(e){return e.length<=1?e[0]??"":`${e.slice(0,-1).join(", ")} and ${e[e.length-1]}`}var Bn=class e{constructor(){this.held=new Map;this.pending=new Map;this.reading=new Set;this.listeners=new Set;this.saving=!1;this.made=new Map;this.waiting=[];this.making=!1}listen(t){return this.listeners.add(t),()=>this.listeners.delete(t)}changed(){this.making||(this.waiting=this.waiting.filter(t=>!t()));for(let t of[...this.listeners])t()}get dirty(){return this.pending.size>0}static keyOf(t){return t.menuId===void 0?`app:${t.owners.map(n=>n.toUpperCase()).join(",")}`:t.menuId.toUpperCase()}get waits(){return this.making}heldDocument(t){return this.held.get(t.toUpperCase())?.document}documentOf(t){let n=this.pending.get(e.keyOf(t));return n!==void 0?n.document:t.menuId===void 0?tn():this.heldDocument(t.menuId)}follow(t,n,i,o){let a=n.toUpperCase(),r=this.held.get(a);r!==void 0&&(i===void 0||r.revision>=i)||this.pending.has(a)||this.saving||this.reading.has(a)||(this.reading.add(a),it(t,"menus",n).then(s=>{this.held.set(a,{revision:s.revision,document:s.document}),this.changed()},s=>o(X(s))).finally(()=>this.reading.delete(a)))}ownElsewhere(t,n,i){let o=this.documentOf(n);if(o===void 0)return[];let a=e.keyOf(n);return t.filter(r=>{if(e.keyOf(r)===a)return!1;let s=this.documentOf(r);return s!==void 0&&le(s).includes(i)&&!He(s,o,i)})}editEvery(t,n,i,o,a=!1,r){if(this.making)return!1;let s=t.map(f=>this.documentOf(f)),d=t.findIndex(f=>e.keyOf(f)===e.keyOf(n));if(d<0||s.some(f=>f===void 0))return!1;let l=a?new Set:new Set(this.ownElsewhere(t,n,i).map(f=>e.keyOf(f))),c=o(s[d]),h=[];return t.forEach((f,u)=>{if(l.has(e.keyOf(f)))return;let m=s[u],b=u===d?c:Vn(m,c,i);u!==d&&He(m,b,i)||this.put(f,i,m,b)&&h.push({set:f,before:m,after:b})}),h.length===0?!1:(this.noteStep(i,h,r),this.changed(),!0)}endRun(){this.run=void 0}noteStep(t,n,i){let o=i===void 0?void 0:`${t}|${i}|${n.map(r=>e.keyOf(r.set)).join("|")}`;if(o!==void 0&&this.run?.key===o){this.run.parts.forEach((r,s)=>{r.after=n[s].after});return}this.run=o===void 0?void 0:{key:o,parts:n};let a=r=>()=>{this.run=void 0;for(let s of n)this.waiting.push(()=>this.restore(s.set,t,s[r]));this.changed()};this.onStep?.({back:a("before"),again:a("after")})}restore(t,n,i){let o=t.menuId===void 0?this.made.get(e.keyOf(t)):void 0,a=o===void 0?t:{...t,menuId:o},r=this.documentOf(a);return r===void 0?!1:(He(r,i,n)||this.put(a,n,r,Vn(r,i,n)),!0)}put(t,n,i,o){if(o===i)return!1;let a=e.keyOf(t);t.menuId===void 0&&this.made.delete(a);let r=this.pending.get(a),s=r?.base??(t.menuId===void 0?void 0:this.held.get(a)?.revision);if(t.menuId!==void 0&&s===void 0)return!1;let d=new Set(r?.entities??[]);d.add(n);let l=t.menuId===void 0?tn():this.held.get(a).document;return!this.saving&&[...d].every(c=>He(o,l,c))?(this.pending.delete(a),!0):(this.pending.set(a,{menuId:t.menuId,owners:[...t.owners],document:o,base:s,entities:d}),!0)}discard(){return this.saving||this.pending.size===0?!1:(this.pending.clear(),this.run=void 0,this.waiting=[],this.changed(),!0)}async save(t,n){if(this.saving||this.pending.size===0)return;this.saving=!0,this.changed();let i=[];try{for(let[o,a]of[...this.pending]){this.making=a.menuId===void 0;let r=a.menuId===void 0?await this.makeMenu(t,n,o,a):await this.saveMenu(t,n,o,a);this.making=!1;let s=this.pending.get(o);if(r!==void 0)i.push(r);else if(s===a)this.pending.delete(o);else if(s!==void 0){let d=this.held.get(o);d!==void 0&&this.pending.set(o,{...s,base:d.revision,document:mr(d.document,s.document,s.entities)})}}}finally{this.making=!1,this.saving=!1,this.changed()}return i.length===0?void 0:`The quick menu was not saved. ${i.join(" ")}`}async saveMenu(t,n,i,o){let a=o.menuId,r=o.document,s=o.base;for(let d=0;d<2;d++)try{let l=await n.saveItem("menus",a,s,ho(r));this.held.set(i,{revision:l.revision,document:r});return}catch(l){if(d>0||ot(l)!=="conflict")return X(l);try{let c=await it(t,"menus",a);r=mr(c.document,o.document,o.entities),s=c.revision,this.held.set(i,{revision:c.revision,document:c.document})}catch(c){return X(c)}}}async makeMenu(t,n,i,o){let[a,...r]=o.owners;if(a===void 0)return;let s=await n.createMenu("entity","Entity quick menu",Vo("entity",o.document),a);if(!s.ok)return s.text;this.made.set(i,s.reply.id),await it(t,"menus",s.reply.id).then(d=>{this.held.set(s.reply.id.toUpperCase(),{revision:d.revision,document:d.document})},()=>{});for(let d of r){let l=await n.pickMenu(d,"entity",s.reply.id);if(!l.ok)return l.text}}};function mr(e,t,n){return[...n].reduce((i,o)=>Vn(i,t,o),e)}var S=new Bn,C=class extends Xn{constructor(){super(...arguments);this.entityId="";this.owners=[];this.devices=[];this.device="";this.targets=io;this.catalogKnown=!1;this.statusPagesKnown=!1;this.httpLibrary=void 0;this.dragged=!1;this.uiState=new Map;this.symbols=new bo(()=>this.requestUpdate())}connectedCallback(){super.connectedCallback(),this.unlisten=S.listen(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this.unlisten?.(),this.unlisten=void 0}willUpdate(n){n.has("entityId")&&n.get("entityId")!==void 0&&(this.selected=void 0,this.note=void 0)}updated(){let n=this.hass;if(n!==void 0)for(let i of this.sets()){if(i.menuId===void 0)continue;let o=this.library===void 0?void 0:en(this.library,i.menuId)?.revision;S.follow(n,i.menuId,o,a=>{this.note=a})}}sets(){return ud(this.library,this.owners)}shownSet(){let n=this.sets(),i=a=>{let r=S.documentOf(a);return r!==void 0&&le(r).includes(this.entityId)},o=n.find(a=>a.owners.some(r=>w(r,this.device)));return o!==void 0&&i(o)?o:n.find(i)??o??n[0]}documentOf(n){return S.documentOf(n)}edit(n,i,o=!1,a){return this.note=void 0,S.editEvery(this.sets(),n,this.entityId,i,o,a)}viewHost(n,i){let o=this.hass,a=this.icons;if(!(o===void 0||a===void 0))return{hass:o,icons:a,symbols:this.symbols,document:i,targets:this.targets,catalogKnown:this.catalogKnown,...this.httpLibrary===void 0?{}:{httpLibrary:this.httpLibrary},statusPagesKnown:this.statusPagesKnown,get busy(){return S.waits},uiState:this.uiState,screen:{width:205,height:251},scale:1,switcherPages:[],edit:(r,s)=>this.edit(n,r,!1,s),endCoalesce:()=>S.endRun(),requestUpdate:()=>this.requestUpdate()}}render(){let n=this.entityId;if(!fd(n)||this.hass===void 0)return g;let i=this.sets();if(i.length===0)return p`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;let o=this.shownSet()??i[0],a=this.documentOf(o),r=hd(n);if(a===void 0||i.some(v=>S.documentOf(v)===void 0))return p`<p class="qm-line">Reading the menu…</p>`;let s=le(a).includes(n),d={list:"entity",entityId:n},l=s?Le(a,d):rn(a,Se(n)),c=Po("Which menu",s?"own":"type",[["type",r],["own","Its own menu"]],v=>{v==="own"?this.edit(o,z=>gr(z,n)):this.edit(o,z=>ct(z,n)),this.selected=void 0}),h=this.viewHost(o,a),f=s&&this.selected!==void 0?l.find(v=>w(Z(v),this.selected)):void 0,u=i.filter(v=>He(S.documentOf(v),a,n)),m=dt(u.flatMap(v=>v.owners),this.devices),b=this.entityName(),k=S.ownElsewhere(i,o,n),y=dt(k.flatMap(v=>v.owners),this.devices),E=y.length===1,U=i.filter(v=>!u.includes(v)&&!k.includes(v)),M=dt(U.flatMap(v=>v.owners),this.devices);return p`
      <div class="qm-mode">${c}</div>
      <div class="qm-grid ${s?"own":"type"}">
        ${this.renderRing(o,a,l,s)}
        ${this.renderList(o,a,l,s)}
      </div>
      ${s?p`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${f!==void 0&&h!==void 0?this.renderSlotCard(h,o,d,f):g}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${b}${m.length===0?"":p`, on ${Et(m)}`}.</p>
          <button type="button" class="pe-btn" @click=${()=>{this.edit(o,v=>ct(v,n)),this.selected=void 0}}>
            ${x("undo")}<span>Back to the ${r.toLowerCase()}</span></button>
        </div>
        ${U.length===0?g:p`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${M.length===0?"Some devices":Et(M)} still ${M.length===1?"uses":"use"} the ${r.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,v=>v)}>
            ${x("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(o,k,y,E)}`:p`
        <p class="qm-line">${wr(n)==="all"?"This tile uses the All menu":`Every ${r.replace(/ menu$/,"").toLowerCase()} uses the ${r.toLowerCase()}`}.${i.length===1?p` It is part of ${o.name}${m.length===0?"":p`, on ${Et(m)}`}.`:g}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,v=>gr(v,n))}>
            ${x("plus")}<span>Give it its own menu</span></button>
          ${o.menuId===void 0||i.length>1?g:p`<button type="button" class="pe-btn"
            @click=${()=>{ea(void 0,Zo("menus",o.menuId))}}>
            ${x("radial")}<span>Edit the ${r.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(o,k,y,E)}`}
      ${this.note===void 0?g:p`<p class="qm-line warn" role="alert">${this.note}</p>`}`}renderElsewhere(n,i,o,a){if(i.length===0)return g;let r=o.length===0?"Some devices have their":`${Et(o)} ${a?"has its":"have their"}`;return p`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${r} own menu for this. Your edits leave ${a?"it as it is":"them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${()=>this.edit(n,s=>s,!0)}>
        ${x("duplicate")}<span>${a?"Make it the same too":"Make them the same too"}</span></button>
    </div>`}entityName(){let n=this.hass?.states[this.entityId]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:this.entityId}slotName(n,i){let o=this.hass===void 0?void 0:{hass:this.hass,targets:this.targets,document:n};return o===void 0?"":wt(o,i)}pick(n,i,o,a){if(!i)return;if(a!==void 0){let s=Z(a);this.selected=w(s,this.selected)?void 0:s;return}let r;this.edit(n,s=>{let d=oo(s,{list:"entity",entityId:this.entityId},{position:o,targets:this.targets});return r=d.id,d.document}),r!==void 0&&(this.selected=r,this.actionsOpen=r)}move(n,i,o){this.edit(n,a=>ro(a,{list:"entity",entityId:this.entityId},i,o))}onDotDown(n,i){if(n.button!==0)return;let o=n.currentTarget.closest(".qm-ring");o!==null&&(this.press={id:i,pointerId:n.pointerId,x:n.clientX,y:n.clientY,ring:o},n.currentTarget.setPointerCapture(n.pointerId))}onDotMove(n){let i=this.press;if(i===void 0||i.pointerId!==n.pointerId||this.drag===void 0&&Math.hypot(n.clientX-i.x,n.clientY-i.y)<5)return;let o=i.ring.getBoundingClientRect(),a=n.clientX-o.left,r=n.clientY-o.top;this.drag={id:i.id,x:a,y:r,to:pd(a-Fe/2,r-Fe/2)}}onDotUp(n,i){let o=this.press;if(o===void 0||o.pointerId!==n.pointerId)return;let a=this.drag;this.press=void 0,this.drag=void 0,a!==void 0&&(this.dragged=!0,a.to!==void 0&&(this.move(i,a.id,a.to),this.selected=a.id))}onDotCancel(){this.press=void 0,this.drag=void 0}onDotKey(n,i,o){let a=n.key==="ArrowRight"||n.key==="ArrowDown"?1:n.key==="ArrowLeft"||n.key==="ArrowUp"?-1:0;if(a===0||typeof o.position!="string")return;n.preventDefault();let r=Rt.indexOf(o.position);r<0||this.move(i,Z(o),Rt[(r+a+Rt.length)%Rt.length])}renderRing(n,i,o,a){let r=this.icons,s=Fe/2,d=a?this.drag:void 0,l=h=>{let f=(yr[h]??0)*Math.PI/180;return{x:s+Gn*Math.cos(f),y:s+Gn*Math.sin(f)}},c=an().map(h=>({position:h,slot:o.find(f=>f.position===h)}));return p`<div class="qm-ring ${d===void 0?"":"dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${Fe} ${Fe}`} aria-hidden="true"><circle cx=${s} cy=${s} r=${Gn}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${d?.to===void 0?g:p`<span class="qm-drop" style=${`left:${l(d.to).x}px;top:${l(d.to).y}px`} aria-hidden="true"></span>`}
      ${pt(c,h=>h.slot===void 0?`free:${h.position}`:`slot:${Z(h.slot)}`,({position:h,slot:f})=>{let{x:u,y:m}=l(h),b=lt(h).toLowerCase();if(f===void 0)return a?p`<button type="button" class="qm-dot free" style=${`left:${u}px;top:${m}px`}
              title=${`Add a slot at ${b}`} aria-label=${`Add a slot at ${b}`}
              @click=${()=>this.pick(n,a,h,void 0)}>${x("plus")}</button>`:p`<span class="qm-dot empty" style=${`left:${u}px;top:${m}px`} aria-hidden="true"></span>`;let k=yt(f),y=Z(f),E=a&&w(y,this.selected),U=this.slotName(i,f),M=r===void 0?g:hn({icons:r},k.icon,18,k.color);if(!a)return p`<span class="qm-dot ro" style=${`left:${u}px;top:${m}px;--c:${k.color}`} title=${`${U}, ${b}`}>${M}</span>`;let v=d!==void 0&&w(d.id,y),z=v?{x:d.x,y:d.y}:{x:u,y:m};return p`<button type="button" class="qm-dot ${E?"on":""} ${v?"held":""} ${f.isVisible===!1?"off":""}"
            style=${`left:${z.x}px;top:${z.y}px;--c:${k.color}`}
            title=${`${U}, ${b}. Drag to move it.`} aria-label=${`${U}, ${b}. The arrow keys move it.`} aria-pressed=${E?"true":"false"}
            @pointerdown=${G=>this.onDotDown(G,y)} @pointermove=${G=>this.onDotMove(G)}
            @pointerup=${G=>this.onDotUp(G,n)} @pointercancel=${()=>this.onDotCancel()}
            @keydown=${G=>this.onDotKey(G,n,f)}
            @click=${()=>{if(this.dragged){this.dragged=!1;return}this.pick(n,a,h,f)}}>${M}</button>`})}
    </div>`}renderList(n,i,o,a){let r=an().flatMap(s=>{let d=o.find(l=>l.position===s);return d===void 0?[]:[{position:s,slot:d}]});return p`<ul class="qm-list">
      ${r.map(({position:s,slot:d})=>{let l=lt(s),c=l.charAt(0)+l.slice(1).toLowerCase(),h=yt(d),f=a&&w(Z(d),this.selected),u=p`<i class="qm-c" style=${`--c:${h.color}`}></i><b>${this.slotName(i,d)}</b><small>${c}${d.isVisible===!1?", hidden":""}</small>`;return p`<li>${a?p`<button type="button" class="qm-row ${f?"on":""} ${d.isVisible===!1?"off":""}" aria-pressed=${f?"true":"false"} @click=${()=>this.pick(n,a,s,d)}>${u}</button>`:p`<div class="qm-row ro">${u}</div>`}</li>`})}
      ${r.length===0?p`<li class="qm-line">${a?"No slots yet. Click a + on the ring to add one.":"This menu is empty."}</li>`:g}
    </ul>`}renderSlotCard(n,i,o,a){let r=Z(a),s=yt(a),d=jo(a),l=no(a),c=a.isVisible!==!1,h=typeof a.position=="string"?lt(a.position):"",f=zo(n,o,a),u=w(this.actionsOpen,r)||!f.known,m=this.icons===void 0?g:hn({icons:this.icons},s.icon,16,s.color),b=Uo(n,o,a),k=b.flatMap(y=>y.tiles).find(y=>y.raw===l)?.label??to(l);return p`<div class="qs" aria-label=${`Slot: ${wt(n,a)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${s.color}`}>${m}</span>
        <span class="qs-title"><b>${wt(n,a)}</b><small>${h.charAt(0)+h.slice(1).toLowerCase()}${c?"":", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${c?"":"off"}" aria-pressed=${c?"false":"true"}
          title=${c?"Shown on the watch. Click to hide it.":"Hidden on the watch. Click to show it."}
          aria-label=${c?"Hide on the watch":"Show on the watch"}
          @click=${()=>this.edit(i,y=>so(y,o,r,!c))}>${x(c?"show":"hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${()=>{this.edit(i,y=>ao(y,o,r)),this.selected=void 0}}>${x("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${u?p`${f.known?g:p`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${Ho(n.icons,l,b,y=>{this.edit(i,E=>po(E,o,r,y,n.targets)),this.actionsOpen=void 0})}
            <button type="button" class="qs-change" @click=${()=>{this.actionsOpen=void 0}}>Done</button>`:p`<button type="button" class="qs-action" aria-expanded="false" @click=${()=>{this.actionsOpen=r}}>
              <span class="qs-glyph sm" style=${`--c:${s.color}`}>${m}</span><b>${k}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${f.fields}</div>
      </div>
      ${f.voice===void 0?g:p`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${f.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${Ao({icons:n.icons,symbols:n.symbols},typeof a.icon=="string"?a.icon:"",y=>this.edit(i,E=>lo(E,o,r,y)),`qm:icon:${r}`,{tint:typeof a.color=="string"?a.color:d?.color})}</div>
          <div class="ts-no-alpha ts-stack">${$o("Color",typeof a.color=="string"?a.color:void 0,y=>{y!==void 0&&this.edit(i,E=>co(E,o,r,y))},!1,d?.color)}</div>
        </div>
      </div>
    </div>`}static{this.styles=[qi,Hi,Go,qo,W`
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
  `]}};D([N({attribute:!1})],C.prototype,"hass",2),D([N({attribute:!1})],C.prototype,"icons",2),D([N({attribute:!1})],C.prototype,"entityId",2),D([N({attribute:!1})],C.prototype,"library",2),D([N({attribute:!1})],C.prototype,"store",2),D([N({attribute:!1})],C.prototype,"owners",2),D([N({attribute:!1})],C.prototype,"devices",2),D([N({attribute:!1})],C.prototype,"device",2),D([N({attribute:!1})],C.prototype,"targets",2),D([N({attribute:!1})],C.prototype,"catalogKnown",2),D([N({attribute:!1})],C.prototype,"statusPagesKnown",2),D([N({attribute:!1})],C.prototype,"httpLibrary",2),D([be()],C.prototype,"note",2),D([be()],C.prototype,"selected",2),D([be()],C.prototype,"actionsOpen",2),D([be()],C.prototype,"drag",2);customElements.get("wa-tile-quick-menu")||customElements.define("wa-tile-quick-menu",C);var br=[2e3,5e3,1e4,2e4,3e4],gd={set:(e,t)=>setTimeout(e,t),clear:e=>clearTimeout(e)},qe=class{constructor(t,n=gd){this.target=t;this.clock=n;this.at="saved";this.misses=0}get state(){return this.at}get onItsWay(){return this.at==="soon"||this.at==="editing"||this.at==="saving"}changed(){if(this.running===void 0){if(!this.target.dirty()){this.stop(),this.misses=0,this.go("saved");return}this.at!=="offline"&&this.go("soon"),this.later(1e3)}}wake(){this.running!==void 0||this.at!=="offline"&&this.at!=="trouble"||(this.misses=0,this.later(0))}async now(){for(let t=0;t<3;t++)if(this.running!==void 0)await this.running;else if(this.target.dirty()){if(await this.send()!=="saved")return!1}else return this.changed(),!0;return!this.target.dirty()}stop(){this.timer!==void 0&&this.clock.clear(this.timer),this.timer=void 0}later(t){this.stop(),this.timer=this.clock.set(()=>{this.timer=void 0,this.due()},t)}due(){if(this.running===void 0){if(!this.target.dirty()){this.changed();return}if(this.hold?.()===!0){this.go("editing"),this.later(400);return}if(this.ask?.()===!0){this.go("asking");return}this.send()}}send(){this.stop();let t,n=new Promise(i=>{t=i});return this.running=n,this.go("saving"),this.target.send().catch(()=>"trouble").then(i=>{this.running=void 0,this.ended(i),t(i)}),n}ended(t){if(t==="saved"){this.misses=0,this.at="saved",this.target.dirty()?this.changed():this.onState?.();return}if(!this.target.dirty()){this.changed();return}t!=="refused"&&(this.later(br[Math.min(this.misses,br.length-1)]),this.misses++),this.go(t)}go(t){t!==this.at&&(this.at=t,this.onState?.())}};var md=5e3,yd=new Set(["unavailable","conflict","timeout","unknown_command","unknown_error","home_assistant_error","busy","unknown"]);function xr(e){return e.ok?"saved":e.code==="offline"?"offline":yd.has(e.code??"unknown")?"trouble":"refused"}function Ue(e){return e.connection.connected===!1}var wd="No connection to Home Assistant.",Yn=class{constructor(t,n,i){this.key=t;this.draft=n;this.env=i;this.auto=new qe({dirty:()=>ye(this.key)===this.draft&&this.draft.dirty,send:()=>this.send()}),n.listen(()=>this.auto.changed()),n.dirty&&this.auto.changed()}flush(){if(this.draft.saving)return this.auto.now();if(!(!this.draft.dirty||this.auto.state==="refused"||Ue(this.env.hass)))return this.auto.now()}async send(){let{hass:t,store:n,item:i,kind:o}=this.env,a;if(Ue(t))a={ok:!1,revision:this.draft.revision,merged:!1,code:"offline",message:wd};else{let r=Xo(t,n,i);a=await Yo(this.draft,{prepare:Eo(()=>this.draft.base,()=>this.env.hass.states),...r,fetch:async()=>{let s=await r.fetch(),d=ui(s.document);return d===void 0?s:{...s,document:Qe(d,o)}}})}return this.last=a,this.onEnd?.(a),xr(a)}},Mt=new WeakMap,ne,Nt,F=new qe({dirty:()=>S.dirty,send:async()=>ne===void 0?"trouble":Ue(ne.hass)?"offline":(Nt=await S.save(ne.hass,ne.store),Nt===void 0?"saved":Ue(ne.hass)?"offline":"trouble")}),vr=new Set;var je;function Ih(){for(let[,e]of fn())if(e.dirty&&!e.saving&&Mt.get(e)?.auto.onItsWay!==!0)return!0;return S.dirty&&!S.saving&&!F.onItsWay}function ze(){je?.writeTyped();let e=[];for(let[,t]of fn()){let n=Mt.get(t),i=n===void 0?t.saveDone:n.flush();i!==void 0&&e.push(i)}return S.dirty&&(ne===void 0||!Ue(ne.hass))&&e.push(F.now()),e.length===0?void 0:bd(Promise.allSettled(e))}function bd(e){return Promise.race([e,new Promise(t=>{setTimeout(t,md)})])}typeof window<"u"&&(window.document?.addEventListener?.("visibilitychange",()=>{window.document.visibilityState==="hidden"&&ze()}),window.addEventListener("beforeunload",e=>{je?.writeTyped(),!(!Qo()&&!S.dirty)&&(ze(),e.preventDefault(),e.returnValue="")}));var vd=new Set(["text","search","url","email","password","number","tel",""]);function kd(e){let t=e?.activeElement??null;for(;t?.shadowRoot?.activeElement;)t=t.shadowRoot.activeElement;if(t==null)return!1;let n=t.tagName.toUpperCase();return n==="TEXTAREA"||n==="INPUT"&&vd.has(t.type)||t.isContentEditable}var xd=["refused","asking","offline","trouble","saving","editing","soon","saved"],kr=class{constructor(t){this.host=t;this.said=new Set}follow(){let{draft:t,hass:n,item:i,recordKey:o}=this.host;if(this.stopMenus===void 0&&this.host.isConnected&&(je=this,this.stopMenus=S.listen(()=>F.changed()),S.onStep=s=>this.host.draft?.aside(s),F.hold=()=>this.holding(),F.onState=()=>this.menusMoved()),n!==void 0&&this.host.lib.store!==void 0&&(ne={hass:n,store:this.host.lib.store}),t===void 0||n===void 0||i===void 0||o===void 0){this.leavePage();return}let a={hass:n,store:this.host.lib.store,item:i,kind:this.host.previewKind};t.device=V(a.kind);let r=Mt.get(t);r===void 0&&(r=new Yn(o,t,a),Mt.set(t,r)),r.env=a,r!==this.page&&(this.leavePage(),this.said.clear(),this.page=r,r.auto.hold=()=>this.holding(),r.auto.ask=()=>this.mustAsk()&&this.ask(),r.auto.onState=()=>{r.auto.state==="saved"&&this.unsay(),this.host.requestUpdate()},r.onEnd=s=>this.ended(s))}detach(){this.writeTyped(),je===this&&(je=void 0),this.leavePage(),this.after=void 0,this.stopMenus?.(),this.stopMenus!==void 0&&(S.onStep=void 0),this.stopMenus=void 0,F.hold=void 0,F.onState=void 0}writeTyped(){this.host.writeTypedName()}leavePage(){let t=this.page;this.page=void 0,t!==void 0&&(t.auto.hold=void 0,t.auto.ask=void 0,t.auto.onState=void 0,t.onEnd=void 0,t.auto.state==="asking"&&t.auto.changed())}holding(){let{draft:t,gesture:n,scrub:i,selectedTileId:o}=this.host;return n!==void 0||i.active||t?.inRun===!0&&kd(this.host.renderRoot)?!0:o!==void 0&&this.speakerWarning()?.tiles.some(a=>re(a.tile.id,o))===!0}get state(){let t=this.page?.auto.state??"saved",n=this.host.nameTyped?"editing":"saved";return xd.find(i=>i===t||i===F.state||i===n)??"saved"}get words(){let t=this.page?.last,n=this.state==="refused"&&t!==void 0?Yt(t,this.host.previewKind)?.text:void 0;return Ei(this.state,n)}speakerWarning(){let{draft:t,recordKey:n}=this.host;if(!(t?.dirty!==!0||n===void 0||vr.has(n)))return Do(t.document,this.host.context.voiceDefaults,t.base)}mustAsk(){return this.speakerWarning()!==void 0}ask(){return this.host.saveAsk=!0,this.host.requestUpdate(),!0}answered(t){let n=this.host.recordKey;n!==void 0&&vr.add(n),this.host.saveAsk=!1;let i=this.after;this.after=void 0,t&&(i===void 0?this.now(!0):this.go(i))}async now(t=!1){if(this.follow(),this.host.writeTypedName(),this.host.gesture!==void 0)return;if(!t&&this.mustAsk()){this.ask();return}this.said.clear();let n=this.page,i=n!==void 0&&(this.host.draft?.dirty===!0||this.host.draft?.saving===!0);return n!==void 0&&i&&await n.auto.now(),S.dirty&&await F.now(),i?n.last:void 0}go(t){if(this.follow(),this.host.writeTypedName(),this.mustAsk()){this.after=t,this.ask();return}let n=ze();n===void 0?t():n.then(t,t)}wake(){this.page?.auto.wake(),F.wake()}menusMoved(){this.host.requestUpdate(),F.state==="trouble"&&Nt!==void 0?this.say({kind:"warn",text:Nt}):F.state==="saved"&&!S.dirty&&this.host.note===void 0&&this.say({kind:"ok",text:"The quick menu is saved. It reaches its devices the next time they check."})}ended(t){let n=this.host.draft;t.ok&&this.unsay(),this.host.pageSaved(t);let i=this.news(),o=Pd(t)?void 0:Yt(t,this.host.previewKind);o!==void 0&&t.code==="unauthorized"&&(o={...o,action:this.copyAction}),i!==void 0&&this.say(i),o!==void 0&&!(i!==void 0&&o.kind==="ok")&&this.say(i===void 0?o:{...i,kind:o.kind,text:`${i.text} ${o.text}`}),n!==void 0&&this.host.requestUpdate()}unsay(){this.mine!==void 0&&this.host.note===this.mine&&this.mine.kind==="err"&&(this.host.note=void 0)}get copyAction(){return{label:"Make a copy",run:()=>{this.host.note=void 0,this.host.openCopy()}}}notYours(){let t=Ri(this.host.previewKind);this.said.has(t)||this.host.note!==void 0||this.say({kind:"warn",text:t,action:this.copyAction})}say(t){t.action===void 0&&this.said.has(t.text)||(this.said.add(t.text),this.mine=t,this.host.note=t)}cameIn(t){let n=this.news();n!==void 0?this.say(n):t&&this.say({kind:"ok",text:"Changes made somewhere else came in. Yours are kept."})}news(){let t=this.host.draft;if(t===void 0)return;let n=t.takeMergeNews(),i=Mi(n,o=>this.nameOf(o));if(i!==void 0)return n.clashes.length===0?{kind:"warn",text:i}:{kind:"warn",text:i,action:{label:"Use theirs",run:()=>this.useTheirs(n.clashes)}}}nameOf(t){let n=ke(this.host.draft?.document??{schemaVersion:1,pages:[]}),i=n.flatMap(a=>P(a)).find(a=>$(a)&&a.id===t),o=i===void 0?"":Je(i,this.host.hass?.states,n);return o===""?"A tile":o}useTheirs(t){let n=this.host.draft;if(n===void 0)return;n.endCoalesce();let i=Bo(n.document,Di(n.document,t),n.device);this.host.note=this.host.edit(i)?this.undoable("Theirs is used now."):{kind:"ok",text:"That was changed again meanwhile."}}putBack(){this.host.across("putBack",()=>{this.host.draft?.putBack()===!0&&(this.host.note=this.undoable("Back to how it was when you opened it."),this.host.requestUpdate())})}undoable(t){return{kind:"ok",text:t,action:{label:"Undo",run:()=>{this.host.note=void 0,this.host.undo()}}}}};function Pd(e){return e.ok?e.alreadySaved===!0:xr(e)!=="refused"}var j={title:"Earlier versions",hint:"How this page was before each time it was changed",none:"No earlier versions yet. They appear here after you change the page.",use:"Use this version",back:"The page is back to how it was.",unsaved:"Your last change is not saved yet. Try again when it is.",gone:"This version is not kept any more."};function Pr(e,t=Date.now(),n){let i=new Date(e*1e3),o=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),a=Math.round((o(new Date(t))-o(i))/864e5),r=i.getFullYear()===new Date(t).getFullYear();return`Before ${a===0?"today":a===1?"yesterday":i.toLocaleDateString(n,{month:"short",day:"numeric",...r?{}:{year:"numeric"}})}, ${i.toLocaleTimeString(n,{hour:"numeric",minute:"2-digit"}).replace(/\s/g,"\xA0")}`}function $r(e){return e===null||e===""?"Changed in Home Assistant":`Changed on ${e}`}var $d="dialog.lib-versions",Ar={watch:[112,136],iphone:[84,176],ipad:[172,124]},Td={watch:[220,268],iphone:[188,380],ipad:[440,310]},Sd=3,Tr=class{constructor(t,n){this.host=t;this.input=n;t.addController(this)}hostUpdated(){if(this.at===void 0)return;let n=this.host.renderRoot?.querySelector?.($d);n&&!n.open&&typeof n.showModal=="function"&&n.showModal(),this.focusNext!==void 0&&(n?.querySelector(this.focusNext)?.focus(),this.focusNext=void 0)}hostDisconnected(){this.at=void 0}get open(){return this.at!==void 0}async openPage(t){let n={page:t,pages:new Map,busy:!1};if(this.set(n),!await Lr(t.id))return this.fail(n,j.unsaved);let{hass:i}=this.input();if(i!==void 0)try{let{versions:o}=await Ni(i,t.id);if(this.at?.page!==t)return;this.set({...this.at,versions:o}),await Promise.all(o.map(a=>this.read(i,t,a.id)))}catch(o){this.fail(n,X(o))}}async read(t,n,i){let o=null;try{let a=await _i(t,n.id,i);o=Sr(a.page,n.kind).pages[0]??null}catch{}this.at?.page===n&&this.set({...this.at,pages:new Map(this.at.pages).set(i,o)})}fail(t,n){this.at?.page===t.page&&this.set({...this.at,busy:!1,problem:n})}close(){this.at===void 0||this.at.busy||(this.at=void 0,this.host.requestUpdate())}show(t){let n=this.at;if(n===void 0||n.busy)return;this.focusNext=t!==void 0?".pv-use":n.large===void 0?void 0:`[data-version="${n.large}"]`;let{large:i,problem:o,...a}=n;this.set(t===void 0?a:{...a,large:t})}async use(){let t=this.at,{store:n}=this.input();if(t===void 0||t.busy||t.large===void 0||n===void 0)return;let{problem:i,...o}=t;this.set({...o,busy:!0});let{page:a,large:r}=t,s=await this.goBack(n,a,r);if(typeof s=="string")return this.fail(t,s);this.at=void 0,this.host.requestUpdate();let{undo:d}=s;if(d===null)return go(j.back);fo({text:j.back,undo:async()=>{if(!await Lr(a.id))return sn(j.unsaved);let l=await this.goBack(n,a,d);return typeof l=="string"?sn(l):void 0}})}async goBack(t,n,i){let o=gn({kind:"pages",id:n.id}),a=ye(o)?.base,r=await t.restorePage(n.id,i);if(!r.ok)return r.code==="not_found"?j.gone:r.text;let s=Sr(r.reply.page,n.kind),d=Jo(o,s,r.reply.revision,a);return this.input().wentBack?.(n.id,s,r.reply.revision),d!==void 0&&ye(o)?.apply(d),this.host.requestUpdate(),r.reply}render(){let t=this.at;if(t===void 0)return g;let{title:n}=j,i=t.versions?.find(o=>o.id===t.large);return p`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${n} of ${t.page.name}`} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),i===void 0?this.close():this.show(void 0)}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${n}</h2><span class="pv-name">${t.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>this.close()}>${x("close")}</button></div>
        ${i===void 0?this.renderList(t):this.renderLarge(t,i)}
      </div>
    </dialog>`}renderList(t){let{versions:n}=t,i=Ld(t.page.kind);return t.problem!==void 0&&n===void 0?p`<div class="new-body pv-body pv-empty"><p role="alert">${t.problem}</p></div>`:n?.length===0?p`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${x("undo")}</span><p>${j.none}</p></div>`:p`<div class="new-body pv-body" aria-busy=${n===void 0?"true":"false"}>
      <p class="pv-hint">${j.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${i}>${n===void 0?Array.from({length:Sd},()=>p`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`):pt(n,o=>o.id,o=>{let a=t.pages.get(o.id);return p`<button type="button" class="pv-card" data-version=${o.id} ?disabled=${a===null} title=${a===null?j.gone:g} @click=${()=>this.show(o.id)}>
            <span class="pv-pic ${a===void 0?"waiting":""}" aria-hidden="true">${a===void 0?g:a===null?x("close"):this.picture(t,a,Ar)}</span>
            <span class="pv-when">${Pr(o.until)}</span><span class="pv-by">${$r(o.by)}</span>
          </button>`})}</div>
    </div>`}renderLarge(t,n){let i=t.pages.get(n.id);return p`<div class="new-body pv-body pv-one">
        <span class="pv-large">${i==null?g:this.picture(t,i,Td)}</span>
        <div class="pv-words">
          <h3>${Pr(n.until)}</h3>
          <p>${$r(n.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${t.problem===void 0?g:p`<p class="lt-line err" role="alert">${t.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${t.busy} @click=${()=>this.show(void 0)}>${x("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${t.busy||!i} @click=${()=>{this.use()}}>${t.busy?"Putting it back\u2026":j.use}</button>
      </div>`}picture(t,n,i){let{kind:o}=t.page,a=this.input().picture(n,o,...i[o]);return p`<span class="pv-screen ${o}">${a}</span>`}set(t){this.at=t,this.host.requestUpdate()}shut(){this.at!==void 0&&(this.at=void 0,this.host.requestUpdate())}};function Ld(e){return`--pv-h:${Ar[e][1]}px`}function Sr(e,t){return Qe({schemaVersion:1,pages:[e]},t)}async function Lr(e){let t=()=>ye(gn({kind:"pages",id:e}))?.dirty===!0;return t()&&await ze(),!t()}var Uh=W`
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
`;var Ad="dialog.lib-share-page";function Od(e,t){try{let n=URL.createObjectURL(new Blob([e],{type:"application/json"})),i=document.createElement("a");return i.href=n,i.download=t,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e4),!0}catch{return!1}}function Qh(e,t){let n=async a=>{let r=a.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),s=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(e.text),s=!0}catch{}if(!s&&r){r.focus(),r.select(),r.setSelectionRange(0,r.value.length);try{s=document.execCommand("copy")}catch{s=!1}}s||(s=await ta(e.text)),t.onSaid(s?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},i=()=>{let a=Od(e.text,e.fileName);t.onSaid(a?{kind:"ok",text:`Saved as ${e.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},o=e.entities===1?"1 entity":`${e.entities} entities`;return p`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>t.onClose()}
    @cancel=${a=>{a.preventDefault(),t.onClose()}}>
    <div class="lib-new-form">
      <div class="new-head">
        <h2>Share ${e.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" @click=${()=>t.onClose()}>${x("close")}</button>
      </div>
      <div class="new-body">
        <p class="sp-lead">Send this text or file to the other person. In Pages they pick New page, then Paste a page.</p>
        <textarea class="sp-text" readonly spellcheck="false" aria-label="Shared page text" .value=${e.text}
          @focus=${a=>a.target.select()}></textarea>
        <p class="sp-note">It has the page's tiles and the ids and names of its ${o}. It has no states, no photos and nothing else from your home.</p>
        ${e.said===void 0?g:p`<p class="lt-line ${e.said.kind==="ok"?"ok":"err"}" role="status">${e.said.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${i}>${x("download")} Download</button>
        <button type="button" class="lib-new-btn primary" @click=${a=>{n(a)}}>Copy text</button>
      </div>
    </div>
  </dialog>`}function Xh(e){let t=e?.querySelector?.(Ad);t&&!t.open&&typeof t.showModal=="function"&&t.showModal()}var Zh=W`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var Id="These become two pages. A change to one never reaches the other.",pf="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",Cd="dialog.lib-copy";function uf(e,t){let n=t.filter(i=>e.some(o=>w(o,i.ownerId)));return[...n.filter(i=>i.kind==="watch"),...n.filter(i=>i.kind==="iphone")]}function Wd(e){return`${e} (copy)`}function hf(e,t,n,i=[],o=!1){let a=n.filter(r=>i.some(s=>w(s,r.ownerId))).map(r=>r.ownerId);return{itemId:e,name:t,owners:a,busy:!1,copyName:Wd(t),...o?{others:o}:{}}}function ff(e,t,n,i){let o=i?t.filter(s=>w(s.ownerId,n)||e.owners.some(d=>w(d,s.ownerId))).map(s=>s.ownerId):e.owners.filter(s=>!w(s,n)),{note:a,...r}=e;return{...r,owners:o}}function Ir(e,t){if(e.owners.length===0)return"Tick the devices that get the copy.";if(e.others!==!0&&t.length>0&&t.every(n=>e.owners.some(i=>w(i,n.ownerId))))return`Leave ${e.name} on at least one device. To change it everywhere, just edit it.`;if(e.copyName.trim()==="")return"Give the copy a name."}function Or(e,t){return(e??[]).map(n=>{let i=t.find(o=>w(o.ownerId,n.owner_id))?.name;return i===void 0?n.what:`${i}: ${n.what}`})}function Dd(e,t){return`${e.name} is on ${K(e.devices)} now. ${t} stays on the other devices.`}async function gf(e,t,n,i){let o=Ir(t,n);if(o!==void 0)return{...t,note:{kind:"warn",text:o}};let a=t.copyName.trim(),r=await e.forkPage(t.itemId,t.owners,a);if(!r.ok)return{...t,busy:!1,note:{kind:"err",text:`Not copied. ${r.text}`}};let s=r.reply,{note:d,...l}=t;return{...l,busy:!1,done:{itemId:s.item_id,name:a,devices:n.filter(c=>t.owners.some(h=>w(h,c.ownerId))).map(c=>c.name),rewritten:Or(s.rewritten,i),kept:Or(s.kept,i)}}}function Rd(e,t,n){let i=(o,a)=>{let r=t.filter(s=>q(s)===o);return r.length===0?g:p`<div class="lib-copy-group" role="group" aria-label=${a}>
      <span class="lib-copy-kind">${x(pe(o))}<span>${a}</span></span>
      ${r.map(s=>{let d=e.owners.some(l=>w(l,s.ownerId));return p`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${B(d)} ?disabled=${e.busy}
            @change=${l=>n.onTick(s.ownerId,l.target.checked)} />
          <span>${s.name}</span>
        </label>`})}
    </div>`};return p`${i("watch","Watches")}${i("iphone",ie("iPhones","Phones"))}${i("ipad","iPads")}`}function mf(e,t,n){let i=e.done,o=Ir(e,t);return p`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>n.onClose()}
    @cancel=${a=>{a.preventDefault(),e.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${a=>{a.preventDefault(),i===void 0&&o===void 0&&!e.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>Make a copy of ${e.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>n.onClose()}>${x("close")}</button>
      </div>
      ${i===void 0?p`<div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">For which devices?</span>
            <span class="new-step-hint">They get the copy. The others keep ${e.name}.</span></div>
          ${Rd(e,t,n)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${B(e.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${e.busy} @input=${a=>n.onName(a.target.value)} />
        </section>
        <p class="lib-copy-warn">${Id} Anything on those devices that opened ${e.name} (menu slots, complications, page links) opens the copy.</p>
        ${e.note===void 0?g:p`<p class="lt-line ${e.note.kind}" role="status">${e.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${o??`${e.copyName.trim()}, for ${e.owners.length===1?"1 device":`${e.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${o!==void 0||e.busy}
          title=${o??"Make the copy"}>${e.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:p`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${Dd(i,e.name)}</p>
        ${i.rewritten.length===0?p`<p class="lib-copy-none">Nothing on those devices opened ${e.name}, so nothing else changed.</p>`:p`<p class="lib-copy-lead">Now open the copy:</p><ul class="lib-copy-list">${i.rewritten.map(a=>p`<li>${a}</li>`)}</ul>`}
        ${i.kept.length===0?g:p`<p class="lib-copy-lead">Still open ${e.name}, because another device shares the page they sit on:</p>
          <ul class="lib-copy-list">${i.kept.map(a=>p`<li>${a}</li>`)}</ul>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        ${n.onOpen===void 0?g:p`<button type="button" class="lib-new-btn lib-copy-open" @click=${()=>n.onOpen?.(i.itemId)}>Open the copy</button>`}
        <button type="button" class="lib-new-btn primary lib-copy-done-btn" @click=${()=>n.onClose()}>Done</button>
      </div>`}
    </form>
  </dialog>`}var yf=W`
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
`;function wf(e){let t=e?.querySelector?.(Cd);t&&!t.open&&typeof t.showModal=="function"&&t.showModal()}export{yn as a,al as b,rl as c,De as d,Br as e,wa as f,va as g,Ap as h,Op as i,Ms as j,Ip as k,Cp as l,Wp as m,Dp as n,Rp as o,Ep as p,Ta as q,Sa as r,hl as s,fl as t,$a as u,Wl as v,La as w,xt as x,Dl as y,Ia as z,Rl as A,El as B,Ml as C,Nl as D,_l as E,Kl as F,Fl as G,Hl as H,ql as I,jl as J,Ul as K,zl as L,Gl as M,Vl as N,Bl as O,Yl as P,Jl as Q,Ql as R,Xl as S,Zl as T,ec as U,tc as V,nc as W,ic as X,oc as Y,ac as Z,rc as _,sc as $,dc as aa,lc as ba,cc as ca,pc as da,uc as ea,os as fa,Pc as ga,$c as ha,Wa as ia,Ra as ja,Tc as ka,ss as la,Sc as ma,Tt as na,Lc as oa,St as pa,hs as qa,fs as ra,ys as sa,Wn as ta,Gc as ua,Vc as va,bs as wa,Na as xa,vs as ya,Ha as za,qa as Aa,$s as Ba,dp as Ca,Ss as Da,Xa as Ea,vp as Fa,kp as Ga,te as Ha,_n as Ia,xp as Ja,ou as Ka,au as La,_s as Ma,Ct as Na,ru as Oa,su as Pa,du as Qa,lu as Ra,Ks as Sa,cu as Ta,pu as Ua,uu as Va,hu as Wa,fu as Xa,we as Ya,gu as Za,Dt as _a,mu as $a,yu as ab,qs as bb,wu as cb,bu as db,vu as eb,hr as fb,cd as gb,fr as hb,zu as ib,fd as jb,S as kb,Ih as lb,ze as mb,kr as nb,j as ob,Tr as pb,Uh as qb,Qh as rb,Xh as sb,Zh as tb,pf as ub,uf as vb,hf as wb,ff as xb,gf as yb,mf as zb,yf as Ab,wf as Bb};
