import{a as Ze}from"./stacks-chunk-3YFMPD6A.js";import{C as oo}from"./stacks-chunk-BXZCHAJY.js";import{d as _t}from"./stacks-chunk-LVCF3HDT.js";import{b as io,d as Ge}from"./stacks-chunk-HPR5SZGV.js";import{Ba as Ti,Ea as vi,Ga as ki,Ha as N,Ja as $,Ka as ge,Ma as R,Na as ee,Ua as Nt,Wa as Ke}from"./stacks-chunk-DEB3IZ4T.js";import{Cj as Xi,Da as Ai,Dj as Gt,Fj as Zt,Gj as Qi,Hc as Oi,Hj as eo,Jb as Ut,Jj as to,Kb as Kt,Lb as Ci,Mb as Ei,Mj as no,Nb as jt,Ob as Jt,Oe as Ii,Yb as Li,ac as te,b as $i,bc as Hi,bi as Bi,ci as Ui,di as Ki,fi as Yt,g as Mi,j as we,kj as ji,l as je,m as Je,mh as _i,mj as Ji,n as Ri,nh as Ni,nj as qt,oj as qe,pj as Yi,q as Pi,qh as Di,qj as qi,r as Dt,rh as Vi,rj as zt,s as z,sj as zi,t as Vt,th as Ye,tj as Gi,u as Wi,uh as Fi,uj as ze,vj as Zi,w as Ft,x as Bt}from"./stacks-chunk-5XIMHG6N.js";import{$a as ro}from"./stacks-chunk-XGUYPY6K.js";import{a as Un,c as Kn,d as jn}from"./stacks-chunk-PFY4YCLV.js";import{$ as It,B as De,C as Wt,D as Ve,E as ii,F as oi,H as ri,I as si,J as At,K as ai,L as ci,M as li,N as di,O as Ct,P as Et,Q as ui,R as pi,S as hi,T as fi,U as Lt,V as Ht,W as mi,X as Ot,Y as gi,Z as Fe,_ as wi,a as he,ba as yi,ca as bi,da as Be,ea as q,fa as Ue,g as Y,ga as Q,h as _e,ha as xi,i as zn,j as x,k as fe,la as Si,m as Gn,n as Ne,o as Zn,p as Rt,q as Pt,r as Xn,s as Qn,t as me,u as ei,v as X,w as ti,x as ni,y as _,z as k}from"./stacks-chunk-AJC2GDCN.js";import{Hb as qn,qb as Jn,ub as Yn}from"./stacks-chunk-TFUQJSHM.js";import{a as Bn}from"./stacks-chunk-NRNTLCOA.js";import{Nh as H}from"./stacks-chunk-W5UQ4YCS.js";import{Ka as $n,La as P,Mc as $t,dd as J,ed as Mt,la as kn,m as de,t as b}from"./stacks-chunk-MITQADUL.js";import{b as Ae,f as l,g as E,i as h}from"./stacks-chunk-HLU4S7DW.js";import{Ab as Cn,Bb as En,Cb as Ln,Cc as Dn,Db as Hn,Eb as Ee,Hb as Le,Hc as Vn,Ib as He,Jb as Oe,Kb as L,Lb as yt,Mb as bt,Nb as On,Ob as j,Pb as xt,Vb as St,Wb as In,Yc as Ie,ad as Fn,d as K,f as Ce,jc as _n,tb as Wn,tc as Tt,ub as An,vc as Nn,wc as vt,wd as kt,xb as mt,yb as gt,zb as wt}from"./stacks-chunk-TY7FJ2WV.js";import{G as ue,K as ht,L as ft,S as v,T as pe,Z as Mn,aa as Rn,ja as Pn}from"./stacks-chunk-VI4UG2RK.js";var Xe="color-mix(in srgb, var(--wa-hue-green) 55%, var(--wa-hue-blue))",so={anywhere:"var(--wa-hue-purple)",switcher:"var(--wa-hue-blue)",entity:Xe},ao={anywhere:"radial",switcher:"pages",entity:"tap"},S={look:"var(--wa-hue-pink)",motion:"var(--wa-hue-orange)",slots:"var(--wa-hue-blue)",names:Xe,which:Xe,pages:"var(--wa-hue-blue)",name:"var(--wa-hue-grey)",what:"var(--wa-hue-blue)",where:"var(--wa-hue-pink)",voice:"var(--wa-hue-purple)",icon:"var(--wa-hue-green)",shows:"var(--wa-hue-yellow)",page:Xe};function Er(e,t){return Object.is(e,t)?!0:typeof e!="object"||typeof t!="object"||e===null||t===null?!1:JSON.stringify(e)===JSON.stringify(t)}function Lr(e,t,n=Er){if(e.length===0)return{mixed:!0};let i=t(e[0]);for(let o=1;o<e.length;o+=1)if(!n(i,t(e[o])))return{mixed:!0};return{mixed:!1,value:i}}function Hr(e,t,n,i){if(t===e)return!0;let o=new Set([...Object.keys(e),...Object.keys(t)]);for(let c of o)if(c!=="pages"&&e[c]!==t[c])return!1;let r=Array.isArray(e.pages)?e.pages:[],s=Array.isArray(t.pages)?t.pages:[];if(r.length!==s.length)return!1;let a=Ce(e,n);for(let c=0;c<r.length;c+=1){if(r[c]===s[c])continue;if(r[c]!==a)return!1;let d=r[c],u=s[c];for(let m of new Set([...Object.keys(d),...Object.keys(u)]))if(m!=="items"&&d[m]!==u[m])return!1;let p=Array.isArray(d.items)?d.items:[],f=Array.isArray(u.items)?u.items:[];if(p.length!==f.length)return!1;for(let m=0;m<p.length;m+=1){if(p[m]===f[m])continue;let w=p[m]?.id;if(!K(w,i)||!K(f[m]?.id,i))return!1}}return!0}function Or(e,t,n,i){let o=e;for(let r of n){let s=i(o,r);if(!Hr(o,s,t,r))return e;o=s}return o}function Ma(e,t){let n=e.picked;return n===void 0?t:i=>Or(i,e.pageId,n.ids,(o,r)=>n.as(r,()=>t(o)))}function Ra(e,t){let n=e.picked;return n!==void 0&&Lr(n.tiles,t).mixed}function Pa(e,t){let n=e.picked;return n===void 0?t():n.ids.every(i=>n.as(i,t))}function Wa(e,t){let n=e.picked;return n===void 0?t():n.ids.some(i=>n.as(i,t))}function Aa(e,t){let n=e.picked;if(n===void 0)return t();for(let i of n.ids){let o=n.as(i,t);if(o!==void 0)return o}}var co="Mixed";function Da(e,t,n,i,o,r=[]){return typeof o?.id!="string"||o.id===""||typeof o.name!="string"?e:Ee(e,t,n,s=>{let a=z(v(s));if(a===void 0||a.kind!==i||K(a.id,o.id))return s;let c=s.customLabel,d=c==null||c===""||typeof c=="string"&&r.includes(c),u=Le(s,"entityId",qn(i,o.id));return d?Le(u,"customLabel",o.name):u})}var lo=["httpAutoRefreshOnOpen","httpAutoRefreshOnPull","httpAutoRefreshInterval","httpTileValueShowName","httpTileValueFontSize","httpTileValueColorHex","httpTileValueOffsetY","httpTileValueLineLimit","httpTileValueLineSpacing"],Va=["entityId","customLabel","icon","httpResponseDisplay","httpToastSeconds",...lo],Ir=[1,2,5],Xt=[1,3,5,10,30],Qe={fontSize:{min:6,max:36,auto:14},lineLimit:{min:1,max:8,auto:2},lineSpacing:{min:0,max:12},offsetY:{min:-20,max:20}};function et(e){return z(v(e))?.kind==="httpAction"}function ye(e){return e.httpResponseDisplay==="toast"||e.httpResponseDisplay==="tileValue"?e.httpResponseDisplay:void 0}var ne=e=>typeof e=="number"&&Number.isFinite(e)?e:void 0;function Fa(e){let t=ne(e.httpAutoRefreshInterval),n=e.httpResponseDisplay;return{reply:ye(e),replyStoredUnknown:typeof n=="string"&&ye(e)===void 0?n:void 0,toastSeconds:ne(e.httpToastSeconds),refresh:t!==void 0&&t>0?t:e.httpAutoRefreshOnOpen===!0?"onOpen":"off",refreshOnPull:e.httpAutoRefreshOnPull===!0,showName:e.httpTileValueShowName!==!1,fontSize:ne(e.httpTileValueFontSize),lineLimit:ne(e.httpTileValueLineLimit),lineSpacing:ne(e.httpTileValueLineSpacing)??0,offsetY:ne(e.httpTileValueOffsetY)??0,color:typeof e.httpTileValueColorHex=="string"?e.httpTileValueColorHex:void 0}}function Ba(e,t,n,i){return i!==null&&i!=="toast"&&i!=="tileValue"?e:Ee(e,t,n,o=>{if(!et(o))return o;let r=ye(o),s=Oe(o,"httpResponseDisplay",i??void 0);if(i==="tileValue"&&r!=="tileValue"?s=Le(s,"icon",""):i!=="tileValue"&&r==="tileValue"&&s.icon===""&&(s=He(s,"icon")),i!=="toast"&&(s=He(s,"httpToastSeconds")),i!=="tileValue")for(let a of lo)s=He(s,a);return s})}function Ua(e,t,n,i){let o=i===null||i===3;return!o&&(typeof i!="number"||!Ir.includes(i))?e:yt(e,t,n,"httpToastSeconds",r=>et(r)?o?L:i:void 0)}function G(e,t,n,i,o){return o===void 0?e:yt(e,t,n,i,r=>et(r)&&ye(r)==="tileValue"?o:void 0)}function tt(e,t,n){if(typeof e!="number"||!Number.isFinite(e))return;let i=Math.round(e);return i<t||i>n?void 0:i}function Ka(e,t,n,i){let o=typeof i=="number"?i:void 0;return i!=="off"&&i!=="onOpen"&&(o===void 0||!Xt.includes(o))?e:Ee(e,t,n,r=>{if(!et(r)||ye(r)!=="tileValue")return r;let s=Oe(r,"httpAutoRefreshOnOpen",i==="onOpen"?!0:void 0);return Oe(s,"httpAutoRefreshInterval",o)})}function ja(e,t,n,i){return bt(i)?G(e,t,n,"httpAutoRefreshOnPull",i?!0:L):e}function Ja(e,t,n,i){return bt(i)?G(e,t,n,"httpTileValueShowName",i?L:!1):e}function Ya(e,t,n,i){let o=Qe.fontSize;return G(e,t,n,"httpTileValueFontSize",i===null?L:tt(i,o.min,o.max))}function qa(e,t,n,i){let o=Qe.lineLimit;return G(e,t,n,"httpTileValueLineLimit",i===null?L:tt(i,o.min,o.max))}function za(e,t,n,i){let o=Qe.lineSpacing,r=tt(i,o.min,o.max);return G(e,t,n,"httpTileValueLineSpacing",r===0?L:r)}function Ga(e,t,n,i){let o=Qe.offsetY,r=tt(i,o.min,o.max);return G(e,t,n,"httpTileValueOffsetY",r===0?L:r)}function Za(e,t,n,i){return G(e,t,n,"httpTileValueColorHex",i===null?L:On(i,"solid"))}var gc={opens:"Opens",target:"Target",request:"Request",removed:"Removed",header:"Header",special:"Special",icon:"Icon and color",state:"State",text:"Text",border:"Border",action:"Action",visibility:"Visibility",size:"Size",background:"Background",control:"Under your finger",live:"What it shows",get phone(){return de("iPhone","Phone")},get phoneExtras(){return de("iPhone extras","Phone extras")},get phoneTile(){return de("iPhone","Phone")}},wc={size:{color:b.position,icon:"place"},opens:{color:b.content,icon:"content"},target:{color:b.content,icon:"content"},request:{color:b.content,icon:"content"},removed:{color:b.content,icon:"content"},header:{color:b.content,icon:"content"},special:{color:b.content,icon:"content"},icon:{color:b.look,icon:"look"},background:{color:b.look,icon:"shape"},border:{color:b.look,icon:"shape"},text:{color:b.numbers,icon:"text"},state:{color:b.states,icon:"states"},action:{color:b.tap,icon:"tap"},visibility:{color:b.visibility,icon:"show"},control:{color:b.tap,icon:"tap"},live:{color:b.content,icon:"content"},phone:{color:b.content,icon:"phone"},phoneExtras:{color:b.place,icon:"phone"},phoneTile:{color:b.content,icon:"phone"}},yc={color:b.place,icon:"text"};function bc(e){return["icon",...e?["state"]:[],"text","border","action","size","background"]}function _r(e,t){let n=pe(v(e));if(n==="spacer")return["border","background"];if(n==="divider")return["header","action","visibility"];if(Rn(n))return["removed"];if(Oi(n))return["phoneTile","icon","text","border","visibility","background"];if(n==="home_map")return["target","icon","text","border","visibility","background"];if(n==="designer")return["special","visibility"];if(kt(e))return[...Zt(e,t).length>0?["control"]:[],"live","icon","visibility"];let i=[];Ie(e)!==void 0&&i.push("opens");let o=z(v(e));return o!==void 0&&(i.push("target"),o.kind==="httpAction"&&i.push("request")),Ii(e,t)!==void 0&&i.push("special"),i.push("icon"),Ai(e)&&i.push("state"),Zt(e,t).length>0&&i.push("control"),i.push("text","border","action","visibility","background"),i}function xc(e,t,n){let i=_r(e,t);if(qi(e,t).length===0||kt(e))return i;if(n==="watch")return[...i,"phoneExtras"];let o=[...Qi(e,t)?["control"]:[],"state","special"].map(s=>i.indexOf(s)).find(s=>s>=0),r=o!==void 0?o+1:Math.max(0,i.indexOf("icon"));return[...i.slice(0,r),"phone",...i.slice(r)]}var Sc="The watch ignores these",Tc={cameraTileLive:{title:"Live video",label:"Live video in the tile",help:"Off by default, so the tile shows snapshots. On, it plays live video while it is on screen. Up to 12 cameras play at once; the rest show snapshots."},cameraTileStream:{title:"Stream",label:"Stream",help:"HD starts on SD so video shows at once, then switches to HD when the tile is big enough to show more. SD starts fastest and uses the least data."},cameraFullScreenStream:{title:"Full screen",label:"Full screen",help:"The stream a tap opens. SD by default: it starts fastest. HD starts on SD for a moment, then switches. A double tap on the iPhone switches between SD and HD."},sensorChart:{title:"Chart",label:"Chart under the value",help:`Needs a tile at least ${qe} rows tall.`},mediaArtwork:{title:"Artwork",label:"Artwork and controls",help:`Shows the album art, title and artist, with previous, play and next on tiles ${Yi} columns and wider.`}};function vc(e,t){let n="A longer hold still opens its controls.",i="Hold it for a moment, then slide up or down to";switch(t){case"slider":return`${i} ${{light:"set the brightness. A tap still turns the light on or off.",fan:"set the speed. A tap still turns the fan on or off.",cover:"open or close it as far as you like. A tap still does what it did.",valve:"open or close it as far as you like. A tap still does what it did.",media_player:"set the volume. The play button in the corner plays and pauses, and a tap still does what it did.",music_hub:"set the volume of every speaker that plays. The play button in the corner plays and pauses."}[e]??"set the level."} ${n}`;case"steps":return e==="cover"||e==="valve"?`Two buttons: one opens it, one closes it. While it moves, the same button stops it. A tap beside them still does what it did. ${n}`:`Two buttons: one step down, one step up. Some taps after each other are sent as one change. A tap beside them still does what it did. ${n}`;case"player":return`Shows the artwork and what plays. A low tile has play and next, a wider one previous too, and a tall one is filled with the artwork. A tap beside the buttons still does what it did. ${n}`;case"speaker":return`A tap adds this speaker to the music that plays, or takes it out. ${i} set its volume. It plays with the speakers of the Music Hub on this page, or with the page's other speaker tiles. ${n}`;case"search":return`A tap opens the Music Hub's search, for all your music services. ${n}`;case"favorites":return`Shows the Music Hub's favorites. A tap on one starts it. Save them on the hub's Favorites page. ${n}`;default:return"A tap runs the tile's own tap."}}function kc(e){let t=qt.map(n=>({value:n.value??ie,label:n.label}));return D(t,ze(e)??ie)}function $c(e){if(ze(e)===void 0)return;let t=Number(e.rowSpan);if(!(!Number.isFinite(t)||t>=qe))return`This tile is ${t} ${t===1?"row":"rows"} tall, so the ${de("iPhone","phone")} shows no chart. Make it ${qe} or taller.`}function Mc(e,t){let n=eo(e);if(n===Xi)return;let i=pe(v(e)),o=t!==void 0&&t.state!=="unavailable"&&t.state!=="unknown";if(n==="slider"&&i!=="music_hub"&&o&&no(i,t.state,t.attributes)===void 0){let c={light:"This light only turns on and off",fan:"This fan has no speeds to set",cover:"This one only opens and closes",valve:"This valve only opens and closes",media_player:"This player does not let Home Assistant set its volume"};if(Object.hasOwn(c,i))return`${c[i]}, so the tile stays a button.`}let r=Number(e.colSpan),s=Number(e.rowSpan);return!Number.isFinite(r)||!Number.isFinite(s)||to(n,r,s)?void 0:`This tile is too small, so it stays a button. Make it ${n==="steps"?"5 columns by 2 rows, or 4 by 3":n==="player"?"6 columns by 2 rows, or 4 by 5":`${Gt.columns} columns by ${Gt.rows} rows`}, or larger.`}function Rc(e){let{min:t,max:n,absent:i}=_i,o=Array.from({length:n-t+1},(s,a)=>{let c=t+a;return{value:String(c),label:c===i?`${c} (default)`:String(c)}}),r=Ni(e);return D(o,String(r===void 0?i:r))}function uo(e){if(e<60)return`${e} min`;let t=Math.floor(e/60),n=e%60,i=t===1?"1 hour":`${t} hours`;return n===0?i:`${t} h ${n} min`}function Pc(e){let t=[{value:"off",label:"Off"},...Di.menu.map(i=>({value:String(i),label:uo(i)}))],n=Vi(e);return D(t,n===void 0?"off":String(n),i=>uo(Number(i)))}function Nr(e){let t=String(e-Ye.min+1),n=Ye.names[String(e)];return n===void 0?t:`${t} (${n})`}function Wc(e){let{min:t,max:n}=Ye,i=Array.from({length:n-t+1},(s,a)=>t+a),o=[{value:"auto",label:"Auto"},...i.map(s=>({value:String(s),label:Nr(s)}))],r=Fi(e);return D(o,r===void 0?"auto":String(r))}function Ac(e,t){switch(t){case"cameraTileLive":return zt(e)?"Live":"";case"cameraTileStream":return zi(e)===ji||!zt(e)?"":"SD";case"cameraFullScreenStream":return Gi(e)===Ji?"":"Full screen HD";case"mediaArtwork":return Zi(e)?"On":"";case"sensorChart":{let n=ze(e);return n===void 0?"":qt.find(i=>i.value===n)?.label??n}}}var ie="",O="stored:",ho="Not one the panel offers. Picking another action here replaces it.";function Cc(e){return e.startsWith(O)}function Ec(e){let t=Tt(e);if(!t.picker)return;let n=Tt({...e,singleTapAction:void 0}),i=[{value:ie,label:`Default (${n.resolvedLabel})`}],o=t.stored??ie,r;return t.storedNotOffered&&t.stored!==void 0&&(o=O+t.stored,i.push({value:o,label:t.storedLabel??t.stored,disabled:!0}),r=ho),i.push(...t.offered),r===void 0?{options:i,selected:o}:{options:i,selected:o,note:r}}var Dr={up:"Up",down:"Down",left:"Left",right:"Right"},nt="http:";function Lc(e){return e.startsWith(nt)?e.slice(nt.length):void 0}function Vr(e){let t=Ft("httpAction",e);return t===void 0?e.name:`${e.name} (${t.charAt(0).toLowerCase()}${t.slice(1)})`}function it(e,t=!1){let n=Number(e);return e.trim()===""||!Number.isFinite(n)?e:t?n===1?"Every second":`Every ${n} seconds`:n===1?"1 second":`${n} seconds`}function Fr(e){let t=[1,2,3,5].map(i=>({value:String(i),label:it(String(i))})),n=e==null?"3":String(e);return D(t,n,i=>it(i))}function Hc(e,t,n="watch"){let i=`the ${P(n)}`,o=(t?.httpActions??[]).filter(d=>Nn(d.id)),r=vt(e,{httpActions:o.length>0});if(!r.picker)return;let s=vt({...e,holdSlideActions:void 0,holdSlideTriggerTargets:void 0,holdSlideHTTPActionTargets:void 0}),a=Ln(En(e),"httpAction");return{rows:r.directions.map((d,u)=>{let p=s.directions[u].resolvedLabel,f=[{value:ie,label:`Default (${p})`}],m=d.offered.filter(y=>!Hn(y.value)||y.value==="httpAction"&&o.length>0),w=m.filter(y=>y.value==="none"),g=d.stored??ie,T,vn=d.stored==="httpAction"&&m.some(y=>y.value==="httpAction"),We=typeof d.httpTarget=="string"?d.httpTarget:"",ut=vn?Dt(t,"httpAction",We):void 0;if(vn)if(ut!==void 0)g=nt+ut.id;else{let y=je(t,"httpAction",n),U=y===we;g=O+"httpAction",f.push({value:g,label:`${a} (${We===""?"no action picked":y.charAt(0).toLowerCase()+y.slice(1)})`,disabled:!0}),T=We===""?`No action is picked, so ${i} shows Update App. Pick one.`:U?`This action is no longer in the list. Pick another, or ${i} fails the slide.`:`The iPhone no longer lists this action. Pick another, or ${i} fails the slide.`}else d.stored!==void 0&&!m.some(y=>y.value===d.stored)&&(g=O+d.stored,f.push({value:g,label:d.storedLabel??d.stored,disabled:!0}),T=ho);for(let y of m)if(y.value!=="none"){if(y.value!=="httpAction"){f.push(y);continue}f.push(...o.map(U=>({value:nt+U.id,label:Vr(U),group:y.label})))}f.push(...w);let pt;if(d.stored==="triggerEntity"){let y=d.target;if(y===void 0)pt={entityId:"",friendlyName:void 0,modes:void 0};else{let U=Dn(pe(y.entityId)).map(Cr=>({...Cr}));y.modeOffered||U.unshift({value:O+y.mode,label:y.mode,disabled:!0}),pt={entityId:y.entityId,friendlyName:y.friendlyName,modes:{options:U,selected:y.modeOffered?y.mode:O+y.mode,...y.modeOffered?{}:{note:"This entity does not offer the stored mode. Pick one it has."}}}}}let Ar=d.stored==="httpAction"?{targetId:We,entry:ut,banner:d.httpBanner,seconds:Fr(d.httpBannerSeconds)}:void 0;return{direction:d.direction,title:Dr[d.direction],resolved:d.resolved,resolvedLabel:d.resolvedLabel,options:f,selected:g,...T===void 0?{}:{note:T},trigger:pt,http:Ar}}),anyStored:r.anyStored,readable:r.parses}}var Br={fan:"Spins the icon while the fan runs.",light:"Pulses the icon while the light is on.",climate:"Pulses the icon while heating or cooling.",media_player:"Pulses the icon while media plays.",timer:"Pulses the icon while the timer runs.",vacuum:"Spins the icon while the vacuum cleans."};function Oc(e){let t=_n(e).activeAnimation,n=Br[Cn(v(e))]??"Animates the icon while on.",i=t.default?"on":"off";return t.stored===void 0?`${n} The default for this kind of tile: ${i}.`:`${n} Set on this tile. The default for this kind of tile is ${i}.`}function Ic(e,t){let n=Vn(e).askBeforeRunning,i=t??n.default?"on":"off";return n.stored===void 0?`The default for this kind of tile: ${i}.`:`Set on this tile. The default for this kind of tile is ${i}.`}var fo=[["default","Default"],["skip","Skip"],["dontSkip","Don't skip"]];function mo(e){return e===null?"default":e?"skip":"dontSkip"}function go(e){return e==="default"?null:e==="skip"}function D(e,t,n){let i=e.map(r=>({value:r.value,label:r.label}));if(e.some(r=>r.value===t))return{options:i,selected:t};let o=O+t;return{options:[{value:o,label:t===""?"(empty)":n?.(t)??t,disabled:!0},...i],selected:o,note:"Not one the panel offers. Picking another replaces it."}}function _c(e){return D(Wn,e)}function Nc(e){return D(An,e)}function Dc(e,t,n,i){let o=Ie(t);if(o===void 0)return;let r=Ce(e,o.targetId),s=r??i?.(o.targetId),a=n.map(f=>({value:ht(f),label:ft(f)})),c=n.find(f=>K(f.id,o.targetId)),d={kind:o.kind,current:s,oldTargetName:s===void 0?void 0:Fn(s)};if(c!==void 0)return{...d,options:a,selected:ht(c)};let u=O+o.targetId,p=s===void 0;return{...d,options:[{value:u,label:p?"A page that is gone":ft(s),disabled:!0},...a],selected:u,note:p?"The page this tile opened is no longer there. Pick another.":r===void 0?"This page is not on the device shown. Pick another, or add the page to that device.":o.kind==="page"&&s.isHidden===!0?"A go to page tile cannot open a hidden page. Pick another, or show the page again.":"This tile cannot open that page. Pick another."}}function Ur(e,t){let n=[Wi(e,t),Ft(e,t)].filter(i=>i!==void 0);return n.length===0?t.name:`${t.name} (${n.join(", ")})`}function Vc(e,t,n="watch"){let i=z(v(e));if(i===void 0)return;let o=Pi(t,i.kind),r=o.map(m=>({value:m.id,label:Ur(i.kind,m)})),s=Dt(t,i.kind,i.id),a={kind:i.kind,targetId:i.id,current:s,oldTargetName:s?.name??null};if(s!==void 0)return{...a,options:r,selected:s.id};let c=O+i.id,d=typeof e.customLabel=="string"&&e.customLabel.trim()!==""?e.customLabel:Vt(v(e),t)??Bt[i.kind].one,u=je(t,i.kind,n),p=Ri(t,i.kind,n),f=i.kind==="httpAction"&&Mi(t);return{...a,options:[{value:c,label:`${d} (${u})`,disabled:!0},...r],selected:c,note:o.length===0?f?`${u}. ${Je}`:`${u}, and ${p==="The iPhone"?"the iPhone lists":`this ${P(n)} has`} no other ${Bt[i.kind].many}. The tile stays as it is.`:`${u}. The tile stays as it is until another is picked.`}}function Fc(e){let t=[{value:"off",label:"Off"},{value:"onOpen",label:"On open"},...Xt.map(n=>({value:String(n),label:it(String(n),!0)}))];return D(t,String(e),n=>it(n,!0))}var po="off";function Bc(e,t,n,i="watch"){let o=e.httpResponseDisplay==="toast"||e.httpResponseDisplay==="tileValue"?e.httpResponseDisplay:void 0,r=t?.hasReply===!0||o==="tileValue",a={options:[{value:po,label:"Off"},{value:"toast",label:"Banner"},{value:"tileValue",label:"Tile value",...r?{}:{disabled:!0}}],selected:o??po},c=typeof e.httpResponseDisplay=="string"&&o===void 0?e.httpResponseDisplay:void 0,d=t===void 0?je(n,"httpAction")===we:t.source==="home";return c!==void 0?a.note=`Stored as "${c}", which the ${P(i)} reads as Off.`:!r&&t===void 0?a.note=d?"This action is not in the list, so Tile value cannot be offered.":"The iPhone has not listed this action here, so Tile value cannot be offered.":r?o==="tileValue"&&t!==void 0&&!t.hasReply&&(a.note=d?"This action has no Reply Value, so the tile shows a dash.":"The iPhone does not list a Reply Value for this action, so the tile shows a dash."):a.note=d?"Tile value needs a Reply Value on this action, set on the HTTP actions screen.":"Tile value needs a Reply Value, and the iPhone's list shows none for this action.",a}function Uc(e,t,n,i){let o=Vt(v(e),i);if(o!==void 0)return o;let r={...e};return delete r.customLabel,Pn(r,t,n)}function Kc(e,t="watch"){if(Ie(e)!==void 0)return"Leave it empty to show the name of the page it opens.";let n=z(v(e))?.kind;if(n==="httpAction")return`Leave it empty and the ${P(t)} shows "Action".`;if(n==="statusPage")return"Leave it empty to show the status page's name.";let i=pe(v(e));if(i==="webhook_inbox")return'Leave it empty to show the topic, or "Inbox" for every topic.';let o=Mn[i];return o!==void 0?`Leave it empty and the ${P(t)} shows "${o}".`:"Leave it empty to show the name Home Assistant has."}var jc=[["solid","Solid"],["gradient","Gradient"]];function Jc(e){return j(e)??"none"}function Yc(e,t){let n=j(e);return n==="gradient"||n==="rainbow"||n===void 0&&t}function qc(e,t,n,i){let o=j(e);if(o!==t){if(o==="solid"||o==="gradient")return xt(e,t,i);if(!(n===void 0||j(n)===void 0||j(n)==="rainbow"))return xt(n,t,i)}}function en(e){let t=j(e);if(t===void 0||t==="rainbow")return;let n=String(e).trim();if(t==="gradient"){let[,o="",r=""]=n.split("|");return{from:Qt(o),to:Qt(r)}}let i=Qt(n);return{from:i,to:i}}function Qt(e){return`#${e.trim().replace(/^#/,"").toUpperCase()}`}function tn(e){return en(e)?.from}function be(e,t){if(typeof e!="string"||typeof t!="string")return!1;let n=i=>i.trim().toUpperCase().replace(/^(?!GRADIENT)#?/,"#");return n(e)===n(t)}function zc(e,t="watch"){if(e===void 0)return;let n=e.trim().replace(/^#/,"");if(/^[0-9a-fA-F]{8}$/.test(n))return`The ${P(t)} has no opacity. Use six digits, #RRGGBB.`;if(!/^[0-9a-fA-F]{6}$/.test(n))return"Use six hex digits, #RRGGBB."}function nn(e,t,n){if(!Number.isFinite(e))return`Use a number from ${t} to ${n}.`;let i=Math.round(e);if(i<t||i>n)return t===n?`This tile takes only ${t}.`:`Use a number from ${t} to ${n}.`}function Gc(e,t){if(In(e,t)!==void 0)return;let n=St(t),i=nn(e,wt.min,n);return Number.isFinite(e)&&Math.round(e)>n?`At this tile's size an icon stops growing at ${Kr(t)}. Use 8 to ${n}, or make the tile bigger.`:i??`Use a number from ${wt.min} to ${n}.`}function Kr(e){return Number.isInteger(e)?String(e):String(Math.round(e*100)/100)}function Zc(e){let t=St(e);return`Leave empty for Auto, or pick 8 to ${t} pt. ${t} is the biggest this tile allows.`}function Xc(e){return nn(e,mt.min,mt.max)}function Qc(e){return nn(e,gt.min,gt.max)}function el(e){return Math.round(Math.max(0,Math.min(1,e))*100)}function tl(e,t,n){let i=n?.[e]?.attributes?.friendly_name;return typeof i=="string"&&i.trim()!==""?i.trim():t!==void 0&&t!==""?t:e}var on="Default",jr="Custom",Jr="Form",Yr={solid:"Solid",gradient:"Gradient"},sn="#RAINBOW",rn="Rainbow",qr="linear-gradient(135deg, #FF453A, #FF9F0A, #FFD60A, #30D158, #64D2FF, #0A84FF, #BF5AF2)";function zr(e,t,n,i,o=h,r=h,s,a){let c=Xr(t,n,a),d=u=>{if(s===void 0)return;let p=u.relatedTarget;u.type==="focusout"&&typeof Node<"u"&&p instanceof Node&&u.currentTarget?.contains(p)||s.end()};return l`<div class="ts-swatches" role="group" aria-label=${e}
    @pointerleave=${s===void 0?h:d} @focusout=${s===void 0?h:d}>
    ${o}
    ${t.map((u,p)=>{let f=en(u);if(f===void 0)return h;let m=be(n,u),w=f.from===f.to?f.from:`Gradient from ${f.from} to ${f.to}`,g=s===void 0?h:()=>s.swatch(u,w);return l`<button type="button" class="ts-swatch ${m?"on":""}" aria-pressed=${m?"true":"false"}
        title=${w} aria-label=${w} data-fold=${c.has(p)?"":h}
        style=${`--sw:linear-gradient(135deg, ${f.from}, ${f.to})`}
        @pointerenter=${g} @focus=${g}
        @click=${()=>{i(u),s?.end()}}></button>`})}
    ${c.size===0?h:l`<button type="button" class="ts-more-btn" aria-expanded="false" @click=${Qr}>
      <span class="more">${Gr}</span><span class="less">${Zr}</span></button>`}
    ${r}
  </div>`}var Gr="More colors",Zr="Fewer colors";function Xr(e,t,n){let i=new Set;return n===void 0||e.length<=n+1||e.forEach((o,r)=>{r>=n&&!be(t,o)&&i.add(r)}),i}function Qr(e){let t=e.currentTarget,n=t.closest(".ts-swatches");if(n===null)return;let i=n.toggleAttribute("data-more");t.setAttribute("aria-expanded",i?"true":"false")}function es(e,t,n){let i=n===void 0?h:()=>n.swatch(sn,rn);return l`<button type="button" class="ts-swatch ${e?"on":""}" aria-pressed=${e?"true":"false"}
    title=${rn} aria-label=${rn}
    style=${`--sw:${qr}`}
    @pointerenter=${i} @focus=${i}
    @click=${()=>{t(),n?.end()}}></button>`}var wo={capture:!0,handleEvent(e){e.currentTarget?.hidden===!0&&e.stopPropagation()}},yo="Custom color";function ts(e,t,n){let i=r=>{n?.end();let s=r.currentTarget?.closest(".ts-swatch-row")?.nextElementSibling??null,a=null;for(;s!==null&&a===null;)a=s.matches(".ts-custom")?s:s.querySelector(".ts-custom"),s=s.nextElementSibling;if(a===null)return;a.hidden=!1;let c=a.querySelector("input[type=color]");try{c?.showPicker()}catch{c?.focus()}},o=e&&t!==void 0?`--sw-in:radial-gradient(circle, ${t} 0 45%, transparent 48%)`:"";return l`<button type="button" class="ts-swatch-custom ts-swatch ${e?"on":""}" aria-pressed=${e?"true":"false"}
    title=${yo} aria-label=${yo} style=${o} @click=${i}></button>`}function ns(e,t,n){let i=n?.default===void 0?h:()=>n.default();return l`<button type="button" class="pe-chip ts-color-default ${e.on?"on":""}" aria-pressed=${e.on?"true":"false"}
    aria-label=${t===void 0?on:`${on} ${t.toLowerCase()}`}
    @pointerenter=${i} @focus=${i}
    title=${e.title} @click=${()=>{e.pick(),n?.end()}}>${on}</button>`}var is="Tile color";function os(e,t){let n=t?.tile===void 0?h:()=>t.tile();return l`<button type="button" class="pe-chip ts-color-tile ${e.on?"on":""}" aria-pressed=${e.on?"true":"false"}
    @pointerenter=${n} @focus=${n}
    title=${e.title} @click=${()=>{e.pick(),t?.end()}}>${is}</button>`}function bo(e,t=!1){if(e.forms.length<2)return h;let n=t?"none":e.shown==="rainbow"?"gradient":e.shown;return $(e.title??Jr,n,e.forms.map(i=>[i,Yr[i]]),i=>{(i==="solid"||i==="gradient")&&e.pick(i)})}function xo(e){let t=e.mixed===!0,n=t?void 0:e.color,i=e.form===void 0||e.form.forms.length<2?void 0:e.form,o=i?.shown==="rainbow"?"gradient":i?.shown??"none",r=t?"none":o,s=be(n,sn),a=e.rainbow!==void 0&&(i===void 0||!i.forms.includes("gradient")||o==="gradient")?es(s,()=>e.pickSwatch(sn),e.trial):h,c=s?e.rainbow?.note:void 0,d=e.swatches,u=s||d.some(T=>be(n,T))||e.default?.on===!0||e.tile?.on===!0,p=!t&&e.custom.shown!==void 0&&e.custom.shown!==""&&!u,f=l`${a}${ts(p,e.custom.shown,e.trial)}`,m=l`<em class="pc-mixed">${co}</em>`,w=i?.inRow===!0?l`<div class="ts-color-form">${bo(i,t)}</div><i class="ts-color-rule" aria-hidden="true"></i>`:h,g=l`${w}${t&&e.label===void 0?m:h}${e.default===void 0?h:ns(t?{...e.default,on:!1}:e.default,e.label??(i?.inRow===!0?void 0:i?.title),e.trial)}${e.tile===void 0?h:os(t?{...e.tile,on:!1}:e.tile,e.trial)}`;return l`
    ${e.label===void 0?h:l`<div class="ts-sub-h"><span>${e.label}</span>${t?m:h}</div>`}
    ${i===void 0||i.inRow===!0?h:bo(i,t)}
    <div class="ts-swatch-row">${zr(e.swatchesLabel,d,n,e.pickSwatch,g,f,e.trial,e.fold)}</div>
    ${c===void 0?h:l`<div class="hint ts-under">${c}</div>`}
    ${e.wrap(l`<div class="ts-no-alpha ts-custom" ?hidden=${!p} @input=${wo} @change=${wo}>${ee(jr,e.custom.shown,e.custom.pick)}</div>`)}`}var xe="In the page switcher",rs="Switcher label (optional)",ss="Defaults to the page name",as=["switcherIcon","switcherColor","switcherText","switcherDisplayMode","hideFromSwitcher"],ln="switcher-settings",So=`${ln}:resetDot`;function To(e){return Hi(e,as,t=>{let n=te(t);return[n.switcherIcon,n.switcherColor,n.switcherText,n.switcherDisplayMode??"text",n.hideFromSwitcher]})}function vo(e){let t=te(e);return t.hideFromSwitcher?"Hidden":t.switcherText??(t.switcherDisplayMode==="icon"?"Icon":"Shown")}function dn(e,t){return`${ln}:typed:${e.pageId.toUpperCase()}:${t}`}function an(e,t){let n=e.uiState.get(dn(e,t));return typeof n=="string"?n:void 0}function cs(){if(typeof document>"u")return null;let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e}function ko(e){let t=cs(),n=typeof HTMLElement<"u"&&t instanceof HTMLElement?t.closest("[data-sw-field]")?.dataset.swField:void 0;for(let i of[...e.uiState.keys()])i.startsWith(`${ln}:typed:`)&&(n===void 0||i!==dn(e,n))&&e.uiState.delete(i)}function V(e,t,n=!1){let i=e.uiState.delete(So);e.busy||e.edit(t,n&&!i?{typing:!0}:void 0)}function cn(e,t,n){let i=dn(e,t),o=a=>typeof HTMLInputElement<"u"&&a instanceof HTMLInputElement&&a.type==="text"&&!a.closest(".alpha");return l`<div class="ts-typing" data-sw-field=${t}
    @input=${{capture:!0,handleEvent:a=>{o(a.target)&&e.uiState.set(i,a.target.value)}}}
    @click=${{capture:!0,handleEvent:a=>{!(a.target instanceof Element)||a.target.closest(".reset-dot")===null||(e.endCoalesce(),e.uiState.set(So,!0))}}}
    @change=${a=>{let c=a.target;typeof HTMLInputElement>"u"||!(c instanceof HTMLInputElement)||(c.type==="color"&&e.endCoalesce(),c.type==="checkbox"&&(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate()))}}
    @focusout=${a=>{!o(a.target)||a.relatedTarget instanceof Node&&a.currentTarget.contains(a.relatedTarget)||(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate())}}>${n}</div>`}function $o(e){ko(e);let t=te(e.page),n=t.switcherDisplayMode??"text",i=Ut.map(s=>[s,s==="icon"?"Icon":"Name"]),o=Ge(e),r=t.hideFromSwitcher;return l`
    ${R("Hidden",t.hideFromSwitcher,s=>V(e,a=>Jt(a,e.pageId,s)),!1)}
    ${t.hideFromSwitcher?l`<div class="hint ts-under">The page stays on the ${o}. Only the switcher leaves it out.</div>`:h}
    ${r?h:$("Show as",i.some(([s])=>s===n)?n:"text",i,s=>V(e,a=>jt(a,e.pageId,s)))}
    ${Mo(e)}`}function Mo(e){let t=e.page,n=te(t),i=n.switcherDisplayMode??"text",o=typeof t.name=="string"?t.name:"",r=p=>V(e,f=>Kt(f,e.pageId,p)),s=(p,f=!1)=>V(e,m=>Ci(m,e.pageId,p),f),a=Ge(e),c=Li(t),d=n.hideFromSwitcher,u=i==="icon";return l`
    ${cn(e,"switcherText",vi(rs,an(e,"switcherText")??n.switcherText??"",p=>V(e,f=>Ei(f,e.pageId,p),!0),{placeholder:o}))}
    <div class="hint keep ts-under">${ss}</div>
    ${d?h:l`${u?l`<div class="ts-chips" role="group" aria-label="Switcher icon">
      <button type="button" class="pe-chip ${n.switcherIcon===void 0?"on":""}" aria-pressed=${n.switcherIcon===void 0?"true":"false"}
        title=${`The ${a} picks one from the page's first tile`} @click=${()=>V(e,p=>Kt(p,e.pageId,""))}>Automatic icon</button>
    </div>
    ${cn(e,"switcherIcon",Ke({icons:e.icons,symbols:e.symbols,device:io(e),platform:e.platform},an(e,"switcherIcon")??n.switcherIcon??"",r,"sw:switcher-icon",{plainNames:!0,emptyText:`Picked by the ${a}`,tint:n.switcherColor}))}`:h}
    ${xo({label:"Color",color:n.switcherColor,swatches:Yn(c,!1),swatchesLabel:`Color: ${Jn(c)} colors`,pickSwatch:p=>s(p),default:{title:`The ${a} picks a color for each page`,on:n.switcherColor===void 0,pick:()=>s(void 0)},custom:{shown:an(e,"switcherColor")??tn(n.switcherColor),pick:p=>{p!==void 0&&s(p,!0)}},wrap:p=>cn(e,"switcherColor",p)})}
    <div class="hint ts-under">Left empty, the ${a} picks the ${u?"icon and color":"color"} itself.</div>`}`}function bl(e,t,n){ko(e);let i=e.page,o=te(i),r=o.switcherDisplayMode??"text",s=o.hideFromSwitcher,a=typeof i.name=="string"?i.name:"",c=tn(o.switcherColor),d=Ge(e);return l`<div class="sw-line" role="group" aria-label=${xe}>
    <span class="sw-line-l">In the switcher</span>
    ${s?l`<span class="sw-line-off">Left out. The page stays on the ${d}.</span>`:l`
      <div class="seg sw-line-seg" role="radiogroup" aria-label="Show as">
        ${Ut.map(u=>l`<button type="button" role="radio" class=${u===r?"on":""} aria-checked=${u===r?"true":"false"}
          ?disabled=${e.busy} @click=${()=>{u!==r&&V(e,p=>jt(p,e.pageId,u))}}>${u==="icon"?"Icon":"Name"}</button>`)}
      </div>
      <button type="button" class="sw-line-more ${t?"on":""}" aria-expanded=${t?"true":"false"} title="Its label, icon and color" @click=${n}>
        <i class=${c===void 0?"auto":""} style=${c===void 0?"":`background:${c}`} aria-hidden="true"></i>
        <span>${o.switcherText??a}</span>
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>`}
    <label class="pe-switch sw-line-hide" title="Leave the page out of the page switcher"><span>Hidden</span>
      <input type="checkbox" role="switch" .checked=${s} ?disabled=${e.busy}
        @change=${u=>V(e,p=>Jt(p,e.pageId,u.target.checked))} /></label>
  </div>
  ${t&&!s?l`<fieldset class="ts-body pe-switcher sw-line-x" ?disabled=${e.busy} aria-label=${xe}>${Mo(e)}</fieldset>`:h}`}function Se(e){return typeof e=="string"&&e.trim()!==""?e:void 0}function ls(e){let t={},n=Se(e.defaultAssistAgentId);n!==void 0&&(t.defaultAssistAgentId=n);let i=Array.isArray(e.defaultSpeakers)?e.defaultSpeakers.filter(r=>Se(r)!==void 0):[];i.length>0&&(t.defaultSpeakers=i);let o=Se(e.defaultTTSEngine);return o!==void 0&&(t.defaultTTSEngine=o),t}function kl(e){return e!==void 0&&e.revision>0&&ue(e.document)?e.document:void 0}function $l(e,t){return e!==void 0?ls(e):t?.voice}function Ml(e){return(e!==void 0&&Array.isArray(e.phrases)?e.phrases:[]).filter(ue).filter(n=>typeof n.id=="string"&&n.id!=="").map(n=>({id:n.id,name:Se(n.label)?.trim()??Se(n.message)?.trim()??"New phrase"}))}var Ro="Set the voice defaults in Voice";function Co(e,t,n,i,o,r,s=""){return l`<div class="mi-look">
    <div class="mi-look-title">${Ti(e,t,n,c=>r(c),c=>i.find(([d])=>d===c)?.[1]??c)}</div>
    <div class="mi-pics ${s}" role="group" aria-label=${e} style=${`--n:${i.length}`}>
      ${i.map(([c,d])=>{let u=c===t;return l`<button type="button" class="mi-pic ${u?"on":""}" aria-pressed=${u?"true":"false"} aria-label=${`${e}: ${d}`}
          @click=${()=>{c!==t&&r(c)}}>${o(c)}<span class="mi-pic-name">${d}</span></button>`})}
    </div>
  </div>`}function rt(e,t,n,i,o){return l`<div class="mi-switch">${R(e,t,n,i)}<div class="hint mi-switch-hint">${o}</div></div>`}function ds(e){return l`<div class="mi-wrap">${e}</div>`}function ve(e,t){return Be(e).find(n=>n.key===t)}function un(e,t){return typeof e=="number"&&typeof t=="number"?Math.abs(e-t)<1e-9:typeof e=="string"&&typeof t=="string"?e.toUpperCase()===t.toUpperCase():e===t}function ke(e,t,n){return Be(t).some(i=>n.includes(i.key)&&Ue(e,t,i)&&!un(q(e,t,i),i.default))}function Te(e,t,n){let i=ve(t,n);if(i===void 0)return;let o=`style:${t}:${n}`;return{field:i,value:q(e.document,t,i),set:(r,s=!1)=>e.edit(a=>xi(a,t,n,r),s?o:void 0)}}function pn(e){return typeof e.value=="number"?e.value:Number(e.field.default)}function st(e,t){return t===void 0?h:ge(e,pn(t),n=>t.set(n,!0),{min:t.field.min??0,max:t.field.max??1,step:t.field.step??.01,def:Number(t.field.default)})}function Po(e,t,n,i){if(t===void 0)return h;let o=t.value===!0?"on":"off",r=t.field.default===!0?"on":"off";return Co(e,o,r,[["off",n[0]],["on",n[1]]],s=>i(s==="on"),s=>t.set(s==="on"))}var us=["showIconBubble","backgroundDim","showNeonOutline","showContextLabel","glowIntensity"],Eo=["entranceStyle","beamStyle","beamColor","beamIntensity","showFingerShadow"],Wo=[[.4,"Light"],[.65,"Medium"],[1,"Full"]];function ps(e){return l`<span class="mi-well mi-backdrop ${e?"glass":""}" aria-hidden="true">
    <span class="mi-tiles"><i></i><i></i><i></i><i></i></span><span class="mi-veil"></span>
    <span class="mi-ring"><i></i><i></i><i></i></span>
  </span>`}function hs(e){return l`<span class="mi-well mi-buttons ${e?"neon":""}" aria-hidden="true"><i></i><i></i><i></i></span>`}function fs(e){if(e===void 0)return h;let t=pn(e),n=(e.field.presets??Wo.map(([o,r])=>({value:o,label:r}))).map(o=>[String(o.value),Wo.find(([r])=>un(r,o.value))?.[1]??o.label]),i=n.find(([o])=>un(Number(o),t))?.[0]??"";return l`${$("How dark",i,n,o=>e.set(Number(o)),{def:String(e.field.default)})}
    ${st("Exact",e)}`}function Lo(e,t={}){let n=i=>Te(e,"quickAction",i);return l`
    ${Po("Behind the ring",n("showIconBubble"),["Solid","Glass"],ps)}
    ${fs(n("backgroundDim"))}
    ${Po("Buttons",n("showNeonOutline"),["Plain","Neon"],hs)}
    ${t.names===!1?h:hn(e)}
    ${st("Glow",n("glowIntensity"))}`}var Ho=us.filter(e=>e!=="showContextLabel"),Oo=["showContextLabel"];function hn(e){let t=Te(e,"quickAction","showContextLabel");return t===void 0?h:rt("Names under the buttons",t.value===!0,n=>t.set(n),t.field.default===!0,"Each slot's name shows under its button.")}function Io(e){let t=ve("quickAction","showContextLabel");return t===void 0?"":q(e,"quickAction",t)===!0?"Shown under buttons":"Hidden under buttons"}function _o(e){let t=n=>{let i=ve("quickAction",n);return i===void 0?void 0:q(e,"quickAction",i)};return`${t("showIconBubble")===!0?"Glass":"Solid"}, ${t("showNeonOutline")===!0?"Neon":"Plain"} buttons`}function ms(){let e=Q("BeamStyle");return[...e.filter(([t])=>t==="none"),...e.filter(([t])=>t!=="none")]}function gs(e){let t=E``;switch(e){case"sectorWedge":t=E`<path class="b soft" d="M9 14 L33 5 A10 10 0 0 1 33 23 Z" />`;break;case"auroraWash":t=E`<path class="b faint" d="M9 14 C17 4 25 4 33 14 C25 24 17 24 9 14 Z" /><path class="b soft" d="M9 14 C18 9 25 9 33 14 C25 19 18 19 9 14 Z" />`;break;case"radiantBloom":t=E`<circle class="b faint" cx="33" cy="14" r="9" /><circle class="b soft" cx="33" cy="14" r="6" /><path class="l" d="M9 14 H27" />`;break;case"ripplePulse":t=E`<circle class="r" cx="33" cy="14" r="6" /><circle class="r faint" cx="33" cy="14" r="9.5" /><path class="l dash" d="M9 14 H26" />`;break;case"wakeWave":t=E`<path class="l" d="M9 14 Q13 8 17 14 T25 14 T33 14" /><path class="l faint" d="M9 17 Q13 11 17 17 T25 17 T33 17" />`;break}return l`<span class="mi-well mi-beam" aria-hidden="true"><svg viewBox="0 0 42 28" width="42" height="28">
    ${t}<circle class="dot" cx="9" cy="14" r="2.6" /><circle class="dot" cx="33" cy="14" r="3.4" />
  </svg></span>`}function ws(e,t){if(t===void 0||!Ue(e.document,"quickAction",t.field))return h;let n=typeof t.value=="string"?t.value:String(t.field.default),i=t.field.swatches;return l`<div class="ts-no-alpha">${ee("Beam color",n,o=>{o!==void 0&&t.set(o,!0)},!1,String(t.field.default))}</div>
    ${i===void 0?h:l`<div class="ts-swatch-row"><div class="ts-swatches" role="group" aria-label="Beam color">
      ${i.map(o=>{let r=o.toUpperCase()===n.toUpperCase();return l`<button type="button" class="ts-swatch ${r?"on":""}" aria-pressed=${r?"true":"false"} title=${o} aria-label=${o}
          style=${`--sw:${o}`} @click=${()=>t.set(o)}></button>`})}</div></div>`}`}function No(e){let t=s=>Te(e,"quickAction",s),n=t("entranceStyle"),i=t("beamStyle"),o=t("beamIntensity"),r=t("showFingerShadow");return l`
    ${n===void 0?h:ds($("Opening",String(n.value),Q("EntranceStyle"),s=>n.set(s),{def:String(n.field.default)}))}
    ${i===void 0?h:Co("Beam from your finger to the slot",String(i.value),String(i.field.default),ms(),gs,s=>i.set(s),"beams")}
    ${ws(e,t("beamColor"))}
    ${o===void 0||!Ue(e.document,"quickAction",o.field)?h:st("Beam strength",o)}
    ${r===void 0?h:rt("Finger shadow",r.value===!0,s=>r.set(s),r.field.default===!0,"A soft dark spot where your finger rests.")}`}function Do(e){let t=s=>{let a=ve("quickAction",s);return a===void 0?"":String(q(e,"quickAction",a))},n=(s,a)=>Q(s).find(([c])=>c===a)?.[1]??a,i=t("beamStyle"),o=t("entranceStyle");return`${o==="none"?"No opening motion":`Opening ${n("EntranceStyle",o).toLowerCase()}`}, ${i==="none"?"no beam":`${n("BeamStyle",i).toLowerCase()} beam`}`}var Vo=["glowIntensity","selectedScale"];function oe(e){return Math.round(e*1e3)/10}function Fo(e){let t=Te(e,"pageSwitcher","glowIntensity"),n=Te(e,"pageSwitcher","selectedScale");return l`${st("Glow",t)}
    ${n===void 0?h:ge("Picked page size",oe(pn(n)),i=>n.set(Math.round(i*100)/1e4,!0),{min:oe(n.field.min??1),max:oe(n.field.max??1.5),step:oe(n.field.step??.05),def:oe(Number(n.field.default)),unit:"%",format:i=>`${Math.round(i)}%`})}`}function Bo(e){let t=ve("pageSwitcher","selectedScale"),n=t===void 0?void 0:q(e,"pageSwitcher",t);return typeof n=="number"?`Picked page ${Math.round(oe(n))}%`:""}function ot(e,t,n,i){return e.render(t,n,i)??l`<span class="mi-glyph-dot" style=${`background:${i}`}></span>`}var Uo=["light","switch","lock","cover","climate","media_player"],ys={media_player:"Media player"};function Ko(e,t,n,i,o){let r=n.some(a=>a.domain===t),s=r?[["","Pick another type"],...i]:[...i];return l`<div class="mi-pics mi-types" role="group" aria-label="Types">
      ${n.map(a=>{let c=a.domain===t,d=ys[a.domain]??a.label;return l`<button type="button" class="mi-pic mi-type ${c?"on":""}" aria-pressed=${c?"true":"false"} data-type=${a.domain}
          @click=${()=>{c||o(a.domain)}}><span class="mi-icon-well" aria-hidden="true">${ot(e,a.icon,16,a.color)}</span><span class="mi-pic-name">${d}</span></button>`})}
    </div>
    ${N("More types",r?"":t,s,a=>{a!==""&&a!==t&&o(a)},{snapBack:!0})}`}function jo(e,t,n,i){return l`<div class="mi-acts">${n.map(o=>l`<div class="mi-act-group" role="group" aria-label=${o.heading}>
    <div class="mi-act-h">${o.heading}</div>
    <div class="mi-act-grid">${o.tiles.map(r=>{let s=r.raw===t,a=!s&&r.why!==void 0;return l`<button type="button" class="mi-act ${s?"on":""}" aria-pressed=${s?"true":"false"} ?disabled=${a} data-action=${r.raw}
        title=${r.why??h} @click=${()=>{s||i(r.raw)}}>
        <span class="mi-icon-well" aria-hidden="true">${ot(e,r.icon,14,r.color)}</span>
        <span class="mi-act-t"><span class="mi-act-name">${r.label}</span>
          ${r.why===void 0||s?h:l`<small class="mi-act-why">${r.why}</small>`}</span>
      </button>`})}</div>
  </div>`)}</div>`}var bs=[["topLeft","topCenter","topRight"],["leftCenter",null,"rightCenter"],["bottomLeft","bottomCenter","bottomRight"]];function Ao(e){return e.here?e.holder===void 0?`${e.label}, here now`:`${e.label}, here now, shared with ${e.holder.name}`:e.holder===void 0?`${e.label}, move here`:`${e.label}, swap with ${e.holder.name}`}function Jo(e,t,n,i){let o=new Map(n.map(s=>[s.position,s])),r=s=>{if(s===null)return l`<span class="mi-where-finger" aria-hidden="true"><i></i></span>`;let a=o.get(s);if(a===void 0)return l`<span class="mi-where-cell" aria-hidden="true"></span>`;let c=a.here?"here":a.holder===void 0?"free":"held",d=a.here?ot(e,t.icon,14,t.color):a.holder===void 0?H("plus"):ot(e,a.holder.icon,13,a.holder.color);return l`<button type="button" class="mi-where-cell ${c}" data-place=${s} aria-label=${Ao(a)} title=${Ao(a)}
      aria-current=${a.here?"true":"false"} style=${a.here?`--c:${t.color}`:h}
      @click=${()=>{a.here||i(s)}}>${d}</button>`};return l`<div class="mi-where">
    <div class="mi-where-ring" role="group" aria-label="Place on the ring">${bs.map(s=>s.map(r))}</div>
    <p class="hint mi-where-note">Click a place to move it there. A place that holds another slot swaps with it.</p>
  </div>`}var Hl=Ae`
  /* The menu inspector's lines read upright, as plain text: the shared card
     sets shown help in italic, so this matches its selector and follows it. */
  .sec[data-help="on"] > .sec-b .me-body .hint:not(.warn):not(.err):not(.keep):not(.value-pop .hint) { font-style: normal; }
  /* The marks drawn on the watch's black (slots, beams, the finger): a grey
     that reads on the screen in both skins, where the case grey sinks into
     the dark one. */
  .me-body { --mi-mark: color-mix(in srgb, var(--wa-art-case) 45%, var(--wa-muted)); }

  /* A titled group of picture buttons. */
  .mi-look { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 4px 0; }
  .mi-look-title > span { position: relative; display: inline-block; font-size: 12px; color: var(--wa-muted); }
  .mi-look-title > span.changed { color: var(--wa-ink); }
  .mi-look-title button.reset-dot { top: 50%; margin-top: -2.5px; }
  .mi-pics { display: grid; grid-template-columns: repeat(var(--n, 3), minmax(0, 1fr)); gap: 6px; }
  .mi-pics.beams { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .mi-pic {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-width: 0;
    padding: 7px 6px 6px; border: 1px solid var(--wa-line-strong); border-radius: 9px; background: transparent;
    color: var(--wa-label); font: inherit; font-size: 11.5px; line-height: 1.2; cursor: pointer;
    transition: background-color .12s ease-out, border-color .12s ease-out;
  }
  .mi-pic:hover:not(:disabled):not(.on) { background: color-mix(in srgb, var(--wa-ink) 4%, transparent); color: var(--wa-ink); }
  .mi-pic.on { background: var(--wa-pick-bg); border-color: var(--wa-pick-line); color: var(--wa-ink); }
  .mi-pic:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .mi-pic:disabled { opacity: .45; cursor: default; }
  .mi-pic-name { text-align: center; overflow-wrap: anywhere; }

  /* The drawings, on the watch's black. */
  .mi-well { position: relative; display: block; overflow: hidden; border-radius: 7px; background: var(--wa-art-screen); }
  .mi-backdrop { width: 100%; max-width: 72px; aspect-ratio: 5 / 4; }
  .mi-tiles { position: absolute; inset: 5px; display: grid; grid-template-columns: 1fr 1fr; gap: 3px; }
  .mi-tiles > i { display: block; border-radius: 3px; background: var(--wa-art-clock); }
  .mi-tiles > i:nth-child(2), .mi-tiles > i:nth-child(3) { background: var(--mi-mark); }
  .mi-veil { position: absolute; inset: 0; background: var(--wa-art-screen); opacity: .82; }
  .mi-backdrop.glass .mi-tiles { filter: blur(1.6px); }
  .mi-backdrop.glass .mi-veil { opacity: 1; background: color-mix(in srgb, var(--mi-mark) 20%, transparent); }
  .mi-ring { position: absolute; inset: 0; }
  .mi-ring > i { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: var(--mi-mark); }
  .mi-ring > i:nth-child(1) { left: 50%; top: 24%; }
  .mi-ring > i:nth-child(2) { left: 24%; top: 66%; }
  .mi-ring > i:nth-child(3) { left: 76%; top: 66%; }
  .mi-buttons { width: 100%; max-width: 72px; aspect-ratio: 5 / 4; }
  .mi-buttons > i { position: absolute; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; border-radius: 50%; background: var(--wa-art-clock); }
  .mi-buttons > i:nth-child(1) { left: 50%; top: 28%; }
  .mi-buttons > i:nth-child(2) { left: 26%; top: 66%; }
  .mi-buttons > i:nth-child(3) { left: 74%; top: 66%; }
  .mi-buttons.neon > i {
    background: var(--wa-art-dim);
    box-shadow: 0 0 0 1px var(--mi-mark), 0 0 5px 1px color-mix(in srgb, var(--mi-mark) 55%, transparent);
  }
  .mi-beam { display: grid; place-items: center; width: 100%; max-width: 64px; padding: 2px 0; }
  .mi-beam svg { display: block; width: 100%; height: auto; }
  .mi-beam .dot { fill: var(--mi-mark); }
  .mi-beam .b { fill: var(--mi-mark); stroke: none; }
  .mi-beam .soft { opacity: .45; }
  .mi-beam .faint { opacity: .22; }
  .mi-beam .l, .mi-beam .r { fill: none; stroke: var(--mi-mark); stroke-width: 1.4; stroke-linecap: round; }
  .mi-beam .l.faint, .mi-beam .r.faint { opacity: .4; }
  .mi-beam .dash { stroke-dasharray: 2 2.4; }

  /* A switch with its line. */
  .mi-switch { display: flex; flex-direction: column; }
  .mi-switch > .hint.mi-switch-hint { margin: -2px 0 4px; padding-left: calc(var(--wa-lab) + 8px); }

  /* Segmented choices whose words wrap rather than clip. */
  .mi-wrap .seg.wide { height: auto; min-height: 28px; }
  .mi-wrap .seg.wide button { white-space: normal; overflow: visible; text-overflow: clip; line-height: 1.25; padding: 4px; }

  /* An icon on the watch's black, as the slot rows show it. */
  .mi-icon-well {
    flex: none; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%;
    background: var(--wa-art-screen); box-shadow: inset 0 0 0 1px var(--wa-art-dim);
  }
  .mi-icon-well svg { display: block; }
  .mi-glyph-dot { display: block; width: 9px; height: 9px; border-radius: 50%; }

  /* The Entity quick menu's type tiles. */
  .mi-pics.mi-types { grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 2px 0 4px; }
  .mi-type { gap: 4px; padding: 6px 4px; }

  /* A slot's actions, two across under their headings. */
  .mi-acts { display: flex; flex-direction: column; gap: 8px; padding: 2px 0 4px; }
  .mi-act-group { display: flex; flex-direction: column; gap: 4px; }
  .mi-act-h { font-size: 12px; color: var(--wa-muted); }
  .mi-act-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
  .mi-act {
    display: flex; align-items: center; gap: 7px; min-width: 0; padding: 5px 7px; text-align: left;
    border: 1px solid var(--wa-line-strong); border-radius: 12px; background: transparent;
    color: var(--wa-ink); font: inherit; font-size: 12px; line-height: 1.25; cursor: pointer;
    transition: background-color .12s ease-out, border-color .12s ease-out;
  }
  .mi-act:hover:not(:disabled):not(.on) { background: color-mix(in srgb, var(--wa-ink) 4%, transparent); }
  .mi-act.on { background: var(--wa-panel); border-color: var(--wa-accent); font-weight: 600; }
  .mi-act:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .mi-act:disabled { cursor: default; color: var(--wa-muted); }
  .mi-act:disabled .mi-icon-well { opacity: .5; }
  .mi-act-t { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 5px; min-width: 0; }
  .mi-act-name { overflow-wrap: anywhere; }
  .mi-act-why { flex-basis: 100%; font-size: 11px; font-weight: 400; color: var(--wa-muted); }
  .mi-desc {
    margin: 4px 0 6px; padding: 7px 9px; border: 1px solid var(--wa-line); border-radius: 10px;
    background: var(--wa-panel); color: var(--wa-label); font-size: 12px; line-height: 1.4;
  }

  /* Where: the ring as a 3 by 3 grid of round places. */
  .mi-where { display: flex; align-items: center; gap: 12px; padding: 4px 0 6px; }
  .mi-where-ring {
    flex: none; display: grid; grid-template-columns: repeat(3, 30px); grid-auto-rows: 30px; gap: 6px; padding: 8px;
    border: 1px solid var(--wa-art-dim); border-radius: 18px; background: var(--wa-art-screen);
  }
  .mi-where-cell {
    display: grid; place-items: center; width: 30px; height: 30px; margin: 0; padding: 0; border-radius: 50%;
    border: 1px solid var(--wa-art-clock); background: var(--wa-art-dim); color: var(--mi-mark); cursor: pointer;
  }
  .mi-where-cell svg { display: block; }
  .mi-where-cell.held > * { opacity: .45; }
  .mi-where-cell.held:hover:not(:disabled) > * { opacity: .9; }
  .mi-where-cell.free { border-style: dashed; background: transparent; }
  .mi-where-cell.free svg.ui-icon { width: 13px; height: 13px; }
  .mi-where-cell.free:hover:not(:disabled) { border-color: var(--mi-mark); }
  .mi-where-cell.here { border: 1px solid var(--c, var(--mi-mark)); background: var(--wa-art-screen); cursor: default; }
  .mi-where-cell:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .mi-where-cell:disabled { cursor: default; }
  .mi-where-finger { display: grid; place-items: center; }
  .mi-where-finger > i { display: block; width: 12px; height: 12px; border-radius: 50%; background: var(--mi-mark); opacity: .7; }
  .hint.mi-where-note { margin: 0; flex: 1 1 auto; min-width: 0; }

  /* A narrow inspector stacks each row, so what sat under a control starts
     at the edge too. */
  @container insp (max-width: 360px) {
    .me-style .ts-swatch-row, .mi-switch > .hint.mi-switch-hint { padding-left: 0; }
  }
`;var F=Ze.routing;function fn(e){return F.actions.find(t=>t.action===e)}function Z(e){return fn(e)?.keys??[]}function C(e){return Object.hasOwn(F.keys,e)?F.keys[e]:void 0}function se(e){return ue(e.voiceConfig)?e.voiceConfig:{}}function xs(e,t){let n=F.legacy[`${e}.${t}`];return n===void 0?t:/reads as (\w+)/.exec(n)?.[1]??t}function B(e,t){let n=C(t);if(n===void 0)return;let i=Object.hasOwn(e,t)?e[t]:void 0;switch(n.type){case"enum":{let o=F.enums[n.enum??""]??[];return typeof i=="string"&&o.includes(i)?xs(t,i):n.default}case"bool":return typeof i=="boolean"?i:n.default;case"int":{if(typeof i!="number"||!Number.isFinite(i))return n.default;let[o,r]=n.clamp??[-1/0,1/0];return Math.min(r,Math.max(o,Math.round(i)))}case"entity":return typeof i=="string"?i.trim():n.default;case"array":return Array.isArray(i)?i.filter(o=>typeof o=="string"):n.default}}function qo(e,t){let n=C(t)?.shownWhen;if(n===void 0)return!0;let i=/^(\w+) is (not )?(.+)$/.exec(n.trim());if(i===null)return!0;let o=B(e,i[1]),r=i[3].split(/\s+or\s+/).map(a=>a.trim()),s=typeof o=="string"&&r.includes(o);return i[2]===void 0?s:!s}function at(e,t){let n=C(t);if(n?.type!=="enum")return[];let i=F.labels[n.enum??""]??{},o=F.offered[t]??F.enums[n.enum??""]??[],r=B(e,t);return(typeof r=="string"&&!o.includes(r)?[r,...o]:o).map(a=>[a,i[a]??a])}function zo(e){return C(e)?.label??Ss[e]??e}var Ss={assistAutoSendOnPause:"Send When I Pause",broadcastImmediateListen:"Start Listening Immediately"};function mn(e,t,n){let i=C(t);if(i===void 0)return e;let o;switch(i.type){case"enum":if(typeof n!="string"||!at(e,t).some(([s])=>s===n))return e;o=n;break;case"bool":if(typeof n!="boolean")return e;o=n;break;case"int":{if(typeof n!="number"||!Number.isFinite(n))return e;let[s,a]=i.clamp??[-1/0,1/0];o=Math.min(a,Math.max(s,Math.round(n)));break}case"entity":{if(n!==void 0&&typeof n!="string")return e;let s=(n??"").trim();if(s==="")return Mt(e,t);o=s;break}case"array":{if(!Array.isArray(n)||!n.every(a=>typeof a=="string"))return e;let s=[...new Set(n.map(a=>a.trim()).filter(a=>a!==""))];if(s.length===0)return Mt(e,t);o=s;break}}return(Object.hasOwn(e,t)?$t(e[t],o):$t(B(e,t),o))?e:J(e,t,o)}function Go(e,t,n,i){let o=B(e,t),r=Array.isArray(o)?o:[];return i===r.includes(n)?e:mn(e,t,i?[...r,n]:r.filter(s=>s!==n))}function Ts(e,t){switch(e.fallsBackTo){case"defaultAssistAgentId":return t?.agent;case"defaultTTSEngine":return t?.engine;case"defaultSpeakers":return t?.speakers;default:return}}function vs(e,t){let n=C(t);if(n?.fallsBackTo===void 0)return!1;let i=n.fallsBackWhen;if(i===void 0)return!0;let o=t.startsWith("assist")?"assistReplyOutputMode":t.startsWith("speakMessage")?"speakMessageOutputMode":"broadcastTargetMode",r=B(e,o);return typeof r=="string"&&i.includes(r)}function gn(e,t,n,i){let o=C(t);if(o===void 0)return"None";if(!vs(e,t))return o.type==="array"?"None":"Not set";if(n===void 0)return"Default";let r=Ts(o,n);return typeof r=="string"&&r.trim()!==""?`Default (${i(r.trim())})`:Array.isArray(r)&&r.length>0?`Default (${r.map(i).join(", ")})`:o.fallsBackTo==="defaultAssistAgentId"?"Default (Home Assistant default)":"Default (Not set)"}function Yo(e){return Array.isArray(e)?e.filter(t=>typeof t=="string"):[]}function re(e,t){let n=t.toUpperCase();return e.some(i=>i.toUpperCase()===n)}function ct(e,t,n){let i=Yo(t),o=Yo(n);return e.filter(r=>!re(i,r)&&(o.length===0||re(o,r)))}function ks(e,t){return{hiddenPhraseIds:e.filter(n=>!re(t,n)),knownPhraseIds:e.slice()}}function Zo(e,t,n,i){if(!re(t,n))return e;let o=ct(t,e.hiddenPhraseIds,e.knownPhraseIds);if(re(o,n)===i)return e;let r=i?t.filter(a=>re(o,a)||a.toUpperCase()===n.toUpperCase()):o.filter(a=>a.toUpperCase()!==n.toUpperCase()),s=ks(t,r);return J(J(e,"hiddenPhraseIds",s.hiddenPhraseIds),"knownPhraseIds",s.knownPhraseIds)}function Xo(e){if(e!==void 0)return{agent:e.defaultAssistAgentId,engine:e.defaultTTSEngine,speakers:e.defaultSpeakers??[]}}function $s(e,t,n,i,o){return De(e,t,n,r=>{if(!Z(x(r)).includes(i))return r;let s=se(r),a=mn(s,i,o);return a===s?r:J(r,"voiceConfig",a)})}function Ms(e,t,n,i,o,r){return De(e,t,n,s=>{if(!Z(x(s)).includes(i))return s;let a=se(s),c=Go(a,i,o,r);return c===a?s:J(s,"voiceConfig",c)})}function Rs(e,t,n,i,o,r){return De(e,t,n,s=>x(s)==="ttsMenu"?Zo(s,i,o,r):s)}function Qo(e){return Object.keys(se(e)).some(t=>Z(x(e)).includes(t))}function er(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function Ps(e,t,n,i){let o=Ki(e.hass.states),r=Yt(o,n),s=a=>R(a.missing?`${a.entityId} (not found)`:a.name,n.includes(a.entityId),c=>i(a.entityId,c));return l`<div class="me-sub-h">${t}</div>
    <div class="me-voice-list" role="group" aria-label=${t}>
      ${r.length===0?l`<div class="hint">No media players in Home Assistant.</div>`:r.map(s)}
    </div>`}function Ws(e,t,n,i){let o=C(n),r=Xo(e.voice?.defaults),s=o?.domain==="conversation"?Bi(e.hass.states):Ui(e.hass.states,Object.keys(e.hass.services?.tts??{}),void 0),a=Yt(s,i===""?[]:[i]);return[["",gn(t,n,r,d=>a.find(u=>u.entityId===d&&!u.missing)?.name??er(e.hass,d))],...a.map(d=>[d.entityId,d.missing?`${d.entityId} (not found)`:d.name])]}function As(e,t,n,i,o){let r=C(o);if(r===void 0||!qo(i,o))return h;let s=zo(o),a=B(i,o),c=(d,u)=>e.edit(p=>$s(p,t,n,o,d),u);switch(r.type){case"enum":return N(s,String(a),at(i,o),d=>c(d),{snapBack:!0,def:String(r.default)});case"bool":return R(s,a===!0,d=>c(d),r.default);case"int":{let d=typeof a=="number"?a:Number(r.default),u=Ze.volume,[p,f]=r.clamp??[u.min,u.max];return l`${ge(s,d,m=>c(m,`slot:${n}:${o}`),{min:p,max:f,step:u.step,def:Number(r.default),format:m=>`${Math.round(m)}${u.unit}`})}
        <div class="ts-after">${u.presets.map(m=>l`<button type="button" class="pe-chip ${m.value===d?"on":""}"
          aria-pressed=${m.value===d?"true":"false"} @click=${()=>c(m.value)}>${m.label} ${m.value}%</button>`)}</div>`}case"entity":{let d=typeof a=="string"?a:"";return N(s,d,Ws(e,i,o,d),u=>c(u===""?void 0:u),{snapBack:!0})}case"array":{let d=Array.isArray(a)?a:[],u=Xo(e.voice?.defaults),p=r.whenBlank!==void 0?`None picked: ${r.whenBlank}.`:r.fallsBackTo!==void 0?`None picked: ${gn(i,o,u,f=>er(e.hass,f))}.`:"None picked.";return l`${Ps(e,s,d,(f,m)=>e.edit(w=>Ms(w,t,n,o,f,m)))}
        <div class="hint ${d.length===0&&r.fallsBackTo===void 0&&r.whenBlank===void 0?"warn":""}">${d.length===0?p:`${d.length} picked.`}</div>`}}}function Cs(e,t,n){let i=typeof n.id=="string"?n.id:"",o=se(n),r=Z(x(n));return l`${e.voice?.defaults===void 0?l`<div class="hint">${Ro}.</div>`:h}
    ${r.map(s=>As(e,t,i,o,s))}`}function Es(e,t,n){let i=typeof n.id=="string"?n.id:"",o=e.voice?.phrases;if(o===void 0)return l`<div class="hint">No voice settings saved for this watch yet. Save them once in Voice to pick the phrases this slot shows.</div>`;if(o.length===0)return l`<div class="hint">No phrases yet. Add them in Voice.</div>`;let r=o.map(u=>u.id),s=ct(r,n.hiddenPhraseIds,n.knownPhraseIds),a=Array.isArray(n.knownPhraseIds)?n.knownPhraseIds.filter(u=>typeof u=="string"):[],c=a.length>0&&r.some(u=>!a.some(p=>p.toUpperCase()===u.toUpperCase())),d=u=>s.some(p=>p.toUpperCase()===u.toUpperCase());return l`<div class="me-sub-h">${fn("ttsMenu")?.slotLabel??"Phrase List"}</div>
    <div class="me-voice-list" role="group" aria-label="Phrases this slot shows">
      ${o.map(u=>R(u.name,d(u.id),p=>e.edit(f=>Rs(f,t,i,r,u.id,p))))}
    </div>
    <div class="hint">${s.length===0?"No phrase shows: the list on the watch is empty.":`${s.length} of ${o.length} show on the watch.`}</div>
    ${c?l`<div class="hint">A phrase added after this slot's list was set stays hidden here until it is ticked.</div>`:h}`}function wn(e,t,n){let i=x(n);if(i==="ttsMenu")return Es(e,t,n);if(Z(i).length>0)return Cs(e,t,n)}function tr(e,t){let n=x(t);if(n==="ttsMenu"){let s=e.voice?.phrases;return s===void 0?"":`${ct(s.map(c=>c.id),t.hiddenPhraseIds,t.knownPhraseIds).length} of ${s.length} phrases`}let i=se(t),o=Z(n)[0];if(o===void 0)return"";let r=B(i,o);return at(i,o).find(([s])=>s===r)?.[1]??""}var rr=[["anywhere","Anywhere menu"],["entity","Entity quick menu"],["switcher","Page switcher"]];function wd(e){return e==="entity"?["entity"]:["anywhere","switcher"]}var sr="Each page's icon, color and name are set here: pick a page in the Pages card.",Ls="Pick a page in the Pages card to set how it shows here.",Hs={anywhere:"Opens on any screen. Your shortcuts for the whole watch.",entity:"Opens over a tile. Controls for that kind of thing.",switcher:"Jumps to another page. Set how each page shows."},Os={anywhere:"Opens on any screen. Each place around the ring holds one slot.",entity:"Opens over a tile. Each type of entity has its own menu, and an entity can have a menu of its own.",switcher:sr},Is="Click a slot or its label to edit it. Click anywhere else for the menu's look.",ar=.36,cr=44,lr=22;function yd(e,t){let n=Math.min(e.width,e.height),i=o=>Math.round(o*1e4)/1e4;return{x:i(.5+(t.x-.5)*n/e.width),y:i(.5+(t.y-.5)*n/e.height)}}function _s(e,t,n=ar){let i=(270-e*360/Math.max(1,t))*Math.PI/180,o=r=>Math.round(r*1e4)/1e4;return{x:o(.5+n*Math.cos(i)),y:o(.5+n*Math.sin(i))}}var dr="wrist-assistant-panel.menus.zoom.v1";function bd(e=_t()){try{let t=e?.getItem(dr);if(t==null||t==="")return;let n=Number(t);return oo.includes(n)?n:void 0}catch{return}}function xd(e,t=_t()){try{t?.setItem(dr,e===void 0?"":String(e))}catch{}}var Ns="#26a69a",Ds=b.complication;function $e(e,t,n){return`${e} ${e===1?t:n}`}function ae(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function ur(e,t){return{entityId:t,displayName:t===""?"":ae(e,t),domain:Ne(t)}}function Vs(e,t,n,i){return e.icons.render(t,n,i)??l`<span class="me-glyph-dot" style=${`background:${i}`}></span>`}function le(e){return Y(x(e))===void 0?{icon:he.unknownActionIcon,color:he.unknownActionColor}:{icon:typeof e.icon=="string"&&e.icon!==""?e.icon:"circle",color:typeof e.color=="string"?e.color:"#FFFFFF"}}function pr(e){let t=x(e);if(t==="triggerEntity"){let i=fe(e).entityId;return Pt(Ne(typeof i=="string"?i:""))}let n=Y(t);return n===void 0?void 0:{icon:n.icon,color:n.color}}function M(e,t){return e.toUpperCase()===t.toUpperCase()}function Fs(e,t){return e.toUpperCase()===t.toUpperCase()}function Bs(e,t){let n=x(t),i=fe(t),o=Y(n);for(let r of o?.payload??[]){let s=i[r.key];if(!(typeof s!="string"||s==="")){if(r.type==="entity")return ae(e.hass,s);if(r.target==="page")return e.targets.pages.find(a=>M(a.id,s))?.name??"A page not in the pages";if(r.target==="statusPage")return e.targets.statusPages.find(a=>M(a.id,s))?.name??"A status page";if(r.target==="httpAction")return e.targets.httpActions.find(a=>M(a.id,s))?.name??"An HTTP action";if(r.target==="ttsPhrase"){let a=e.targets.phrases;return a?.find(c=>M(c.id,s))?.name??(a===void 0?"A phrase":"A phrase that is gone")}}}}function xn(e,t){return Bs(e,t)??_e(x(t))}function ce(e){return me(e)?.label??e}var hr="me:menu",fr="me:er:mode",mr="me:er:domain",bn="me:er:entity",yn="me:er:add";function I(e){let t=e.uiState.get(hr);return t==="entity"||t==="switcher"?t:"anywhere"}function gr(e,t){t!==I(e)&&e.uiState.delete(Me),e.uiState.set(hr,t),e.requestUpdate()}function Sd(e,t){for(let n of[...e.uiState.keys()])n.startsWith(Tr)&&e.uiState.delete(n);e.uiState.delete(Me),gr(e,t)}var Me="me:sw:page";function wr(e){return e.switcherRows??e.switcherPages.map(t=>({...t,hidden:!1}))}function Re(e){if(I(e)!=="switcher")return;let t=e.uiState.get(Me);if(typeof t=="string")return wr(e).find(n=>M(n.id,t))}function Sn(e,t){t===void 0?e.uiState.delete(Me):e.uiState.set(Me,t),e.requestUpdate()}function yr(e){let t=Re(e);return t===void 0?void 0:e.switcherSettings?.(t.id)}function Us(e){return rr.find(([t])=>t===e)?.[1]??e}function br(e){return e.uiState.get(fr)==="entity"?"entity":"domain"}function xr(e){let t=e.uiState.get(mr);return typeof t=="string"&&me(t)!==void 0?t:"light"}function Sr(e){let t=It(e.document),n=e.uiState.get(bn);return typeof n=="string"&&t.includes(n)?n:t[0]}function Pe(e){switch(I(e)){case"anywhere":return X;case"entity":return lt(e);case"switcher":return}}function lt(e){if(br(e)==="domain")return{list:"domain",domain:xr(e)};let t=Sr(e);return t===void 0?void 0:{list:"entity",entityId:t}}function Td(e,t){return t.list==="anywhere"?"Anywhere menu":t.list==="domain"?`${ce(t.domain)} menu`:`${ae(e.hass,t.entityId)} menu`}var Tr="me:sel:";function vr(e){return`${Tr}${ti(e)}`}function Tn(e,t){let n=e.uiState.get(vr(t));if(typeof n=="string")return _(e.document,t).find(i=>M(k(i),n))}function dt(e,t,n){e.uiState.set(vr(t),n),e.requestUpdate()}function vd(e){if(Re(e)!==void 0)return Sn(e,void 0),!0;let t=Pe(e);return t===void 0||Tn(e,t)===void 0?!1:(dt(e,t,void 0),!0)}function Ks(e,t,n){let i;e.edit(o=>{let r=ai(o,t,{...n===void 0?{}:{position:n},targets:e.targets});return i=r.id,r.document}),i!==void 0&&dt(e,t,i)}function nr(e){let n=(i,o)=>Math.round((o+(i-.5)/ar*8)*100)/100;return l`<span class="thumb me-ring-thumb" aria-hidden="true"><svg viewBox=${`0 0 ${cr} ${lr}`}>
    <circle cx="22" cy="11" r=${8} class="me-thumb-track"></circle>
    ${e.map(i=>E`<circle cx=${n(i.x,22)} cy=${n(i.y,11)} r="2.2" fill=${i.color}></circle>`)}
  </svg></span>`}function js(e,t){return t===void 0?[]:_(e.document,t).flatMap(n=>{if(n.isVisible===!1)return[];let i=ii(typeof n.position=="string"?n.position:"");return i===void 0?[]:[{...i,color:le(n).color}]})}function Js(e,t){if(t==="switcher")return $e(e.switcherPages.length,"page","pages");let n=t==="anywhere"?X:lt(e);return n===void 0?"none yet":$e(_(e.document,n).length,"slot","slots")}function Ys(e,t){if(t==="switcher"){let n=e.switcherPages;return nr(n.map((i,o)=>({..._s(o,n.length),color:i.color})))}return nr(js(e,t==="anywhere"?X:lt(e)))}var qs="Round shortcut menus on your watch. Each opens with its own gesture. Pick one to see how it opens, then click its slots to choose what they do.",zs="Each kind is its own menu. A device keeps one of each.";function kd(e){let t=I(e);return l`<nav class="me-rail me-menus-card" aria-label="Menus" title=${qs}>
    <div class="me-rail-list me-menu-list" role="list">
      ${rr.filter(([n])=>e.sections===void 0||e.sections.includes(n)).map(([n,i])=>{let o=n===t,r=()=>{o||gr(e,n)};return l`<div class="me-rail-row me-menu-row ${o?"on":""}" data-menu=${n} role="listitem" tabindex="0"
          aria-current=${o?"true":"false"} aria-label=${i} title=${Hs[n]} style=${`--h:${so[n]}`}
          @click=${r}
          @keydown=${s=>{s.target!==s.currentTarget||s.key!=="Enter"&&s.key!==" "||(s.preventDefault(),r())}}>
          <span class="me-rail-ic" aria-hidden="true">${H(ao[n])}</span>
          <span class="me-rail-t"><b>${i}</b><small class="me-menu-count">${Js(e,n)}</small></span>
          ${Ys(e,n)}
        </div>`})}
    </div>
    <p class="me-rail-note">${zs}</p>
  </nav>`}function kr(e,t,n){return l`<span class="thumb me-thumb" style=${`--c:${n}`} aria-hidden="true"><span class="me-thumb-glyph">${Vs(e,t,14,n)}</span></span>`}function ir(e,t){return t===void 0||t.list==="anywhere"?"By entity: none has a menu of its own yet":t.list==="domain"?`${ce(t.domain)} menu, by type`:`${ae(e.hass,t.entityId)}'s own menu`}function Gs(e){return e.hidden?"Not in the switcher":e.text===void 0?"Shown as its icon":e.text===e.name?"Shown by name":`Shown as ${e.text}`}function Zs(e,t,n){let i=n!==void 0&&M(n.id,t.id),o=Gs(t),r=()=>Sn(e,t.id);return l`<div class="layer me-page-row ${i?"hl":""} ${t.hidden?"dim":""}" data-page=${t.id} style=${`--k:${t.color}`}
    role="listitem" tabindex="0" aria-current=${i?"true":"false"} aria-label=${t.name}
    title=${`${t.name} \xB7 ${o}`}
    @click=${s=>{s.target instanceof Element&&s.target.closest("button")||r()}}
    @keydown=${s=>{s.target!==s.currentTarget||s.key!=="Enter"&&s.key!==" "||(s.preventDefault(),r())}}>
    <span class="grip" aria-hidden="true"></span>
    ${kr(e,t.icon,t.color)}
    <span class="name"><b><span class="nm-t">${t.name}</span></b><small>${o}</small></span>
    <span class="right"><span class="badges">${t.hidden?l`<span class="badge">hidden</span>`:h}</span></span>
  </div>`}function Xs(e){let t=wr(e),n=Re(e),i=t.filter(o=>o.hidden).length;return l`<section class="card lc me-slots-card" aria-label="Pages"
    style=${`--c: var(--wa-lc-layers, #4a7fe8); --thumb-w: ${cr}px; --thumb-h: ${lr}px`}>
    <div class="lc-head">
      <span class="swatch">${H("pages")}</span><span class="lc-title">Pages</span>
      <span class="lc-sub">${$e(t.length,"page","pages")}${i===0?"":`, ${i} hidden`}</span>
    </div>
    ${t.length===0?l`<div class="lc-note">No page shows in the switcher.</div>`:l`<div class="layers me-page-list" role="list">${t.map(o=>Zs(e,o,n))}</div>`}
  </section>`}function $d(e){return I(e)==="switcher"?Xs(e):h}function Md(e){if(I(e)==="switcher")return[$e(e.switcherPages.length,"page","pages")];let t=Pe(e);if(t===void 0)return[ir(e,t)];let n=$e(_(e.document,t).length,"slot","slots");return t.list==="anywhere"?[n]:[ir(e,t),n]}function Rd(e){return I(e)==="switcher"?sr:Pe(e)===void 0?"Add an entity in the menu's settings to give it a menu of its own.":Is}function Qs(e){let t=Re(e),n=yr(e);if(t!==void 0&&n!==void 0)return{context:`page:${t.id}`,specs:[ea(e,n)]};let i=Pe(e),o=i===void 0?void 0:Tn(e,i);if(o!==void 0&&i!==void 0)return{context:`slot:${k(o)}`,specs:ga(e,i,o)};let r=I(e);return{context:`menu:${r}`,specs:Sa(e,r)}}function Pd(e){let t=I(e),n=Us(t),i=Pe(e),o=i===void 0?void 0:Tn(e,i),r=Re(e),s=yr(e),{context:a,specs:c}=Qs(e),d=c.filter(m=>m!==h&&m.body!==h).map(m=>m.key),u=d.some(m=>Un(e.uiState,m)),p,f=h;if(r!==void 0&&s!==void 0)p=l`<div class="crumbs"><button class="root" title="The switcher's own style" @click=${()=>Sn(e,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${Ds}`}>Page</span><span class="nm" title=${r.name}>${r.name}</span></div>`;else if(o===void 0||i===void 0)p=l`<div class="crumbs"><span class="kchip" style=${`--k:${Ns}`}>Menu</span><span class="nm" title=${Os[t]}>${n}</span></div>`,f=l`<p class="me-menu-note me-pick-note">${t==="switcher"?Ls:xa}</p>`;else{let m=xn(e,o),w=k(o);p=l`<div class="crumbs"><button class="root" title="Edit the menu" @click=${()=>dt(e,i,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${le(o).color}`}>Slot</span><span class="nm me-name" title=${`${m}. A slot is named by what it runs, else by its action.`}>${m}</span></div>`,f=l`<div class="me-acts">
      <button type="button" class="pe-btn pe-danger" ?disabled=${e.busy} title="Remove this slot from the menu"
        @click=${()=>e.edit(g=>ci(g,i,w))}>${H("delete")}<span>Remove</span></button>
    </div>`}return l`<div class="insp-head me-insp-head">
      ${p}
      ${d.length<2?h:l`<button class="expand icon" title=${u?"Fold every section":"Open every section"} aria-label=${u?"Fold all":"Open all"}
        @click=${()=>{for(let m of d)e.uiState.set(m,!u);e.requestUpdate()}}>${H(u?"foldAll":"unfoldAll")}</button>`}
    </div>
    <div class="insp-body me-insp">${jn(e.uiState,c,a,()=>e.requestUpdate(),"me-ff")}${f}</div>`}function ea(e,t){let n=t.page;return{key:"mf:page",title:xe,short:"Switcher",icon:"watch",hue:S.page,summary:vo(n),changed:To(n),body:l`<fieldset class="ts-body me-body" ?disabled=${e.busy} aria-label=${xe}>${$o(t)}</fieldset>`}}var ta={triggerMode:"Mode",confirmOnRelease:"Confirm on release",showBanner:"Show banner",bannerSeconds:"Banner seconds",openOnRelease:"Open on release",instanceSwitchBehavior:"Behavior",phraseId:"Phrase"};function $r(e,t){return t.key==="entityId"?t.target==="httpAction"?"HTTP action":e==="runScene"?"Scene":e==="runScript"?"Script":"Entity":t.key==="pageId"?t.target==="statusPage"?"Status page":"Page":ta[t.key]??t.key}var na={navigation:"Go around",quickAction:"Do something",information:"Show something",remote:"Remote control"};function ia(e,t){if(t==="entityControl"){let n=ni(e)??"all";return n==="all"?"Any entity":ce(n)}return na[t]??zn(t)}function oa(e,t,n){let i=x(n),o=si(t),r=a=>{let c=Y(a),d=c===void 0?{icon:he.unknownActionIcon,color:he.unknownActionColor}:c,u=a===i?void 0:Gn(a,e.targets);return{raw:a,label:_e(a),icon:d.icon,color:d.color,...u===void 0?{}:{why:u}}};return[...o.some(a=>a.actions.includes(i))?[]:[{heading:"Now",tiles:[r(i)]}],...o.map(a=>({heading:ia(t,a.category),tiles:a.actions.map(r)}))]}function ra(e){return e.needsSetup===!0?`${e.name} (needs setup)`:e.source==="iphone"?`${e.name} (on the iPhone)`:e.name}function or(){return l`<button type="button" class="link" @click=${ro}>Open HTTP actions</button>`}function sa(e,t,n){let i=t.find(o=>M(o.id,n));return i?.source==="home"&&i.needsSetup===!0?l`<div class="hint warn ts-under">Needs setup. ${or()}</div>`:e.httpLibrary!==void 0&&t.length===0?l`<div class="hint ts-under">${Je} ${or()}</div>`:!e.catalogKnown&&e.httpLibrary!=="held"?l`<div class="hint ts-under">No HTTP actions to list yet.</div>`:h}function aa(e,t,n,i,o){let r=k(n),s=fe(n)[o.key],a=typeof s=="string"?s:"",c=o.target==="page"?e.targets.pages:o.target==="statusPage"?e.targets.statusPages:o.target==="ttsPhrase"?e.targets.phrases??[]:e.targets.httpActions,d=a===""||c.some(g=>M(g.id,a)),u=g=>e.edit(T=>Lt(T,t,r,o.key,g===""?void 0:g)),p=o.target==="statusPage"&&e.statusPagesKnown===!0,f=o.target==="httpAction"&&e.httpLibrary==="held"&&!e.catalogKnown,m=o.target==="page"?"A page that is gone":o.target==="ttsPhrase"?e.targets.phrases===void 0?"A phrase not listed here":"A phrase that is gone":p?`Not in this ${P(e.device??"watch")}'s status pages`:f?we:$i,w=g=>o.target==="httpAction"?ra(g):g.name;return l`<label class="field"><span>${$r(i,o)}</span>
    <select .value=${Bn(c.find(g=>M(g.id,a))?.id??a)} @change=${g=>u(g.target.value)}>
      ${o.required===!0?h:l`<option value="" ?selected=${a===""}>None</option>`}
      ${d?h:l`<option value=${a} selected>${m}</option>`}
      ${c.map(g=>l`<option value=${g.id} ?selected=${M(g.id,a)}>${w(g)}</option>`)}
    </select></label>
    ${o.target==="ttsPhrase"?e.device==="iphone"?l`<div class="hint ts-under">${Si()}</div>`:e.voice?.phrases===void 0?l`<div class="hint ts-under">No voice settings from this watch yet. Add phrases in Voice.</div>`:h:o.target==="statusPage"?p||e.catalogKnown?h:l`<div class="hint ts-under">${$n("status pages",e.device??"watch")} Add them in Status pages.</div>`:o.target==="httpAction"?sa(e,e.targets.httpActions,a):h}`}function Mr(e,t,n,i,o){let r=k(n),s=fe(n),a=(u,p)=>e.edit(f=>Lt(f,t,r,o.key,u),p),c=$r(i,o),d=Ht(n,o);switch(o.type){case"entity":{let u=typeof s[o.key]=="string"?s[o.key]:"",p=i==="runScene"?"scene":i==="runScript"?"script":Xn();return l`<div class="ts-stack">${Nt({hass:e.hass},c,ur(e.hass,u),f=>a(f.entityId),`me:entity:${r}`,{domain:p,clearable:!1,needed:u===""})}</div>
        ${u===""?l`<div class="hint keep">Pick what it runs. A slot left without one is dropped when you save.</div>`:h}`}case"uuid":return aa(e,t,n,i,o);case"enum":{if(o.key==="triggerMode"){let f=Ne(typeof s.entityId=="string"?s.entityId:""),m=Zn(f),w=typeof d=="string"?d:m[0]??"",g=m.map(T=>[T,Rt(T)]);return m.includes(w)||g.unshift([w,Rt(w)]),N(c,w,g,T=>a(T),{snapBack:!0})}let u=Q(o.enum),p=typeof d=="string"?d:String(o.default??"");return u.length<=4?$(c,p,u,f=>a(f)):N(c,p,u,f=>a(f),{snapBack:!0})}case"bool":return R(c,d===!0,u=>a(u),o.default);case"number":{if(o.key==="bannerSeconds"&&Ht(n,{key:"showBanner",type:"bool",default:!0})===!1)return h;let u=typeof s[o.key]=="number"?s[o.key]:void 0;return ki(c,u,p=>a(p,`slot:${r}:${o.key}`),{...o.min===void 0?{}:{min:o.min},...o.max===void 0?{}:{max:o.max},step:1,optional:!0,placeholder:typeof o.absentMeans=="number"?String(o.absentMeans):"",unit:"s",def:null})}}}function Rr(e,t,n){if(!Ct(t,n))return h;let i=k(n);return l`<div class="ts-stack">${$("Skip conditions",mo(Et(n)),fo,o=>e.edit(r=>ui(r,t,i,go(o))))}</div>
    <div class="hint ts-under">Skip runs the automation's actions without checking its conditions first. Default follows the tile, then ${kn("automationTriggerSkipConditions",P(e.device??"watch"))}, which skips them unless it is turned off.</div>`}function ca(e){let t=Fe(e);return t===void 0?"Every screen":t.length===0?"No entity under the finger":t.map(ce).join(", ")}function la(e,t){let n=k(t),i=Fe(t),o=i===void 0,r=c=>e.edit(d=>gi(d,n,c)),s=mi(),a=(i??[]).filter(c=>!Ot(c));return l`<div class="mi-wrap">${$("Show on",o?"every":"some",[["every","Every screen"],["some","Only over some tiles"]],c=>r(c==="every"?void 0:s.slice(0,1)),{def:"every"})}</div>
    ${o?h:l`<div class="me-chips" role="group" aria-label="Entity types">
      ${[...s,...a].map(c=>{let d=i.includes(c),u=!Ot(c);return l`<button type="button" class="pe-chip ${d?"on":""} ${u?"odd":""}" aria-pressed=${d?"true":"false"}
          title=${u?"Not reported by the watch":h}
          @click=${()=>r(d?i.filter(p=>p!==c):[...i,c])}>${ce(c)}</button>`})}
    </div>
    ${a.length===0?h:l`<div class="hint warn">${a.map(ce).join(", ")}: Not reported by the watch.</div>`}
    <div class="hint">The slot shows only while the finger is over an entity of these types. With none picked, it shows only where no entity is under the finger.</div>`}`}function da(e,t){return Ct(t,e)&&Et(e)!==null}function ua(e){return e.isVisible===!1}function pa(e){return Fe(e)!==void 0}function ha(e){let t=pr(e);if(t===void 0)return!1;let n=le(e);return n.icon!==t.icon||!Fs(n.color,t.color)}function fa(e){let t=Ve(e);return t.charAt(0)+t.slice(1).toLowerCase()}function ma(e,t,n){let i=k(n),o=_(e.document,t).filter(r=>!M(k(r),i));return Wt().map(r=>{let s=o.find(c=>c.position===r),a={position:r,label:fa(r),here:n.position===r};return s!==void 0&&(a.holder={name:xn(e,s),...le(s)}),a})}function Wd(e,t,n){let i=x(n),o=Y(i);return{fields:l`${o?.description?l`<div class="mi-desc">${o.description}</div>`:h}
    ${At(i)?l`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:h}
    ${(o?.payload??[]).map(s=>Mr(e,t,n,i,s))}
    ${Rr(e,t,n)}`,voice:wn(e,t,n),known:o!==void 0}}function ga(e,t,n){let i=k(n),o=x(n),r=Y(o),s=le(n),a=pr(n),c=typeof n.position=="string"?n.position:"",d=l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="What it does">
    ${r===void 0?l`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`:h}
    ${jo(e.icons,o,oa(e,t,n),w=>e.edit(g=>fi(g,t,i,w,e.targets)))}
    ${r?.description?l`<div class="mi-desc">${r.description}</div>`:h}
    ${At(o)?l`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:h}
    ${(r?.payload??[]).map(w=>Mr(e,t,n,o,w))}
    ${Rr(e,t,n)}
  </fieldset>`,u=l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Where">
    ${Jo(e.icons,s,ma(e,t,n),w=>e.edit(g=>li(g,t,i,w)))}
    ${R("Shown on the watch",n.isVisible!==!1,w=>e.edit(g=>di(g,t,i,w)),!0)}
  </fieldset>`,p=l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Icon and color">
    <div class="ts-stack">${Ke({icons:e.icons,symbols:e.symbols},typeof n.icon=="string"?n.icon:"",w=>e.edit(g=>pi(g,t,i,w),`slot:${i}:icon`),`me:icon:${i}`,{plainNames:!0,tint:typeof n.color=="string"?n.color:a?.color})}</div>
    <div class="ts-no-alpha">${ee("Color",typeof n.color=="string"?n.color:void 0,w=>{w!==void 0&&e.edit(g=>hi(g,t,i,w),`slot:${i}:color`)},!1,a?.color)}</div>
  </fieldset>`,f=wn(e,t,n),m=[{key:"mf:what",title:"What it does",short:"Action",icon:"content",hue:S.what,summary:_e(o),changed:da(n,t),body:d},{key:"mf:where",title:"Where",icon:"place",hue:S.where,summary:`${Ve(c)}${n.isVisible===!1?", hidden":""}`,changed:ua(n),body:u}];return f!==void 0&&m.push({key:"mf:voice",title:"Voice",icon:"mic",hue:S.voice,summary:tr(e,n),changed:Qo(n),body:l`<fieldset class="me-body me-voice" ?disabled=${e.busy} aria-label="Voice">${f}</fieldset>`}),m.push({key:"mf:icon",title:"Icon and color",short:"Icon",icon:"look",hue:S.icon,summary:l`${Kn(s.color)}<span>${s.icon}</span>`,changed:ha(n),body:p}),t.list==="anywhere"&&m.push({key:"mf:shows",title:"Shows on",icon:"states",hue:S.shows,summary:ca(n),changed:pa(n),body:l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Shows on">${la(e,n)}</fieldset>`}),m}function Pr(e,t){return t===void 0?"none yet":`${_(e.document,t).length} of ${Wt().length} filled`}function Wr(e,t){if(t===void 0)return l`<p class="hint keep">Add an entity in Which menu first. Its slots show here.</p>`;let n=_(e.document,t),i=ri(e.document,t);return l`<div class="me-slot-list" role="list" aria-label="Slots">
    ${n.length===0?l`<p class="hint keep">No slot yet.</p>`:h}
    ${n.map(o=>{let r=k(o),s=le(o),a=xn(e,o),c=typeof o.position=="string"?Ve(o.position):"";return l`<div role="listitem"><button type="button" class="me-slot-row ${o.isVisible===!1?"off":""}" data-slot=${r}
        title=${`Edit ${a}`} @click=${()=>dt(e,t,r)}>
        ${kr(e,s.icon,s.color)}
        <span class="me-slot-t"><b>${a}</b><small>${c}${o.isVisible===!1?", hidden":""}</small></span>
        <span class="me-slot-go" aria-hidden="true">${H("right")}</span>
      </button></div>`})}
    <button type="button" class="pe-btn me-slot-add" ?disabled=${e.busy||i.length===0}
      title=${i.length===0?"Every place around the ring is taken.":"Add a slot at the first free place"}
      @click=${()=>Ks(e,t)}>${H("plus")}<span>Add a slot</span></button>
  </div>`}function wa(e){return[{key:"mf:look",title:"Look",icon:"look",hue:S.look,summary:_o(e.document),changed:ke(e.document,"quickAction",Ho),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Lo(e,{names:!1})}</fieldset>`},{key:"mf:motion",title:"Motion",icon:"radial",hue:S.motion,summary:Do(e.document),changed:ke(e.document,"quickAction",Eo),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Motion">${No(e)}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:S.slots,summary:Pr(e,X),body:Wr(e,X)},{key:"mf:names",title:"Names",icon:"text",hue:S.names,summary:Io(e.document),changed:ke(e.document,"quickAction",Oo),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Names">${hn(e)}</fieldset>`}]}function ya(e){return[{key:"mf:sw-look",title:"Look",icon:"look",hue:S.look,summary:Bo(e.document),changed:ke(e.document,"pageSwitcher",Vo),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Fo(e)}</fieldset>`}]}function ba(e){let t=br(e),n=c=>{e.uiState.set(fr,c),e.requestUpdate()},i=$("Edit",t,[["domain","By type"],["entity","By entity"]],c=>n(c)),o,r,s=!1;if(t==="domain"){let c=xr(e),d=me(c),u=ei(c),p=Qn().map(w=>[w.domain,w.label]),f=Uo.flatMap(w=>{let g=me(w);return g===void 0?[]:[{domain:g.domain,label:g.label,icon:g.icon,color:Pt(g.domain).color}]}),m=d?.inheritKey?oi(e.document,c):!1;s=m,r=`By type \xB7 ${d?.label??c}`,o=l`<p class="hint keep">Each kind of thing gets its own menu. Pick one to edit it.</p>
      ${Ko(e.icons,c,f,p,w=>{e.uiState.set(mr,w),e.requestUpdate()})}
      ${u.length>0?l`<div class="hint ts-under keep">The same menu as ${u.map(w=>w.label).join(", ")}.</div>`:h}
      ${d?.inheritKey?rt("Fill gaps with the All menu",m,w=>e.edit(g=>wi(g,c,w)),!1,"Its slots show in places this menu leaves free. They are dashed on the watch."):h}`}else{let c=It(e.document),d=Sr(e);r=`By entity \xB7 ${d===void 0?"none yet":ae(e.hass,d)}`;let u=p=>{let f=p.entityId.trim();f!==""&&(e.edit(m=>yi(m,f)),e.uiState.set(bn,f),e.uiState.set(yn,(Number(e.uiState.get(yn)??0)||0)+1),e.requestUpdate())};o=l`<div class="me-entities">
      ${c.length===0?l`<p class="hint keep">No entity has a menu of its own. Add one below: it starts as a copy of its type's menu.</p>`:h}
      ${c.map(p=>{let f=p===d;return l`<div class="me-entity ${f?"on":""}">
          <button type="button" class="me-entity-pick" aria-pressed=${f?"true":"false"}
            @click=${()=>{e.uiState.set(bn,p),e.requestUpdate()}}>
            <b>${ae(e.hass,p)}</b><code>${p}</code></button>
          <button type="button" class="pe-btn pe-danger" title="Remove this entity's own menu. It follows its type's menu again."
            @click=${()=>e.edit(m=>bi(m,p))}>Remove</button>
        </div>`})}
      <div class="ts-stack">
        ${Nt({hass:e.hass},"Add an entity",ur(e.hass,""),u,`me:er:add:${String(e.uiState.get(yn)??0)}`,{clearable:!1})}
      </div>
    </div>`}let a=lt(e);return[{key:"mf:which",title:"Which menu",short:"Which",icon:"tap",hue:S.which,summary:r,changed:s,body:l`<fieldset class="me-body me-pick" ?disabled=${e.busy} aria-label="Which menu">${i}${o}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:S.slots,summary:Pr(e,a),body:Wr(e,a)}]}var xa="Click a slot on the watch, or in Slots, to change what it does.";function Sa(e,t){return t==="anywhere"?wa(e):t==="switcher"?ya(e):ba(e)}var Ad=Ae`
  /* The switcher's Pages card, under the rail. */
  .me-slots-card > .layers { padding: 6px 8px 8px; overflow: visible; }
  .me-slots-card > .lc-note { margin: 8px 12px; color: var(--wa-muted); }
  /* The rail of menus (mock "Menu editor"): one grouped list, a row per
     kind with its icon square in its own color, the shown one tinted. */
  .me-rail { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .me-rail-list {
    display: flex; flex-direction: column; min-width: 0; overflow: clip;
    background: var(--wa-card); border: 1px solid var(--wa-line); border-radius: 18px;
  }
  .me-rail-row { position: relative; display: flex; align-items: center; gap: 11px; min-height: 56px; padding: 9px 12px; cursor: pointer; }
  .me-rail-row + .me-rail-row { border-top: 1px solid var(--wa-line); }
  .me-rail-row:hover { background: color-mix(in srgb, var(--h) 7%, transparent); }
  .me-rail-row.on { background: color-mix(in srgb, var(--h) 13%, var(--wa-card)); }
  .me-rail-row.on::before { content: ""; position: absolute; left: 0; top: 10px; bottom: 10px; width: 3px; border-radius: 0 3px 3px 0; background: var(--h); }
  .me-rail-row:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  .me-rail-ic {
    flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px;
    background: var(--h); color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .22), 0 1px 2px rgb(0 0 0 / .18);
  }
  .me-rail-ic svg { width: 16px; height: 16px; }
  .me-rail-t { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .me-rail-t > b { font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .me-rail-t > small { font-size: 12px; color: var(--wa-muted); white-space: nowrap; }
  .me-rail-row > .me-ring-thumb { flex: none; display: block; width: 44px; height: 22px; border-radius: 6px; background: #000; }
  .me-rail-row > .me-ring-thumb > svg { display: block; width: 100%; height: 100%; }
  .me-rail-note { margin: 0; padding: 0 6px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  /* A menu's Slots section: a row per slot that selects it, then Add. */
  .me-slot-list { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .me-slot-row {
    display: flex; align-items: center; gap: 10px; width: 100%; min-height: 40px; margin: 0; padding: 4px 6px;
    border: 0; border-radius: 10px; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
  }
  .me-slot-row:hover { background: color-mix(in srgb, var(--h, var(--wa-ink)) 9%, transparent); }
  .me-slot-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .me-slot-row.off { opacity: .6; }
  .me-slot-row > .me-thumb {
    flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%;
    background: color-mix(in srgb, var(--c, #888) 22%, #000); box-shadow: inset 0 0 0 1.5px var(--c, transparent);
  }
  .me-slot-row > .me-thumb .me-thumb-glyph { display: grid; place-items: center; width: 16px; height: 16px; }
  .me-slot-row > .me-thumb .me-thumb-glyph svg { width: 14px; height: 14px; display: block; }
  .me-slot-t { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .me-slot-t > b { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .me-slot-t > small { font-size: 11.5px; color: var(--wa-muted); }
  .me-slot-go { flex: none; display: inline-flex; color: var(--wa-muted); }
  .me-slot-go svg { width: 14px; height: 14px; }
  .me-slot-add { align-self: flex-start; margin-top: 6px; }
  .me-slot-add svg { width: 14px; height: 14px; }
  .me-insp .me-acts { padding: 12px 2px 0; }
  .me-insp > .me-menu-note { margin: 10px 4px 0; }
  .layer .acts button.icon { display: inline-grid; place-items: center; padding: 0; }
  .layer .acts button.icon:disabled { opacity: .35; cursor: default; }
  /* A slot's or a page's icon in its color, on the black well. */
  .layer .thumb.me-thumb {
    display: grid; place-items: center;
    background: color-mix(in srgb, var(--c, #888) 22%, #000);
  }
  .layer .thumb .me-thumb-glyph { display: grid; place-items: center; width: 16px; height: 16px; }
  .layer .thumb .me-thumb-glyph svg { width: 14px; height: 14px; display: block; }
  .me-thumb-track { fill: none; stroke: rgba(255, 255, 255, .22); stroke-width: 1; stroke-dasharray: 2 2; }

  /* The watch screen on the stage. */
  .me-screen { position: relative; flex: none; background: #000; }
  .me-screen-bg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .me-track { fill: none; stroke: rgba(255, 255, 255, .14); stroke-width: 1; stroke-dasharray: 3 3; }
  .me-center { fill: rgba(255, 255, 255, .35); }
  .me-screen-note {
    position: absolute; left: 14px; right: 14px; top: 62%; margin: 0;
    color: rgba(255, 255, 255, .6); font-size: 12px; line-height: 1.3; text-align: center;
  }
  /* Sizes on the screen are points times the stage's scale, --me-s. */
  .me-page {
    position: absolute; transform: translate(-50%, -50%); max-width: calc(68px * var(--me-s, 1));
    padding: calc(2px * var(--me-s, 1)) calc(6px * var(--me-s, 1));
    border: 1px solid var(--c, rgba(255, 255, 255, .3)); border-radius: 999px;
    background: color-mix(in srgb, var(--c, #888) 22%, #000); color: #fff;
    font-size: calc(9.5px * var(--me-s, 1)); font-weight: 600; line-height: 1.35;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .me-dot.me-page-dot { width: calc(28px * var(--me-s, 1)); height: calc(28px * var(--me-s, 1)); cursor: default; }
  .me-dot {
    position: absolute; width: calc(36px * var(--me-s, 1)); height: calc(36px * var(--me-s, 1));
    margin: 0; padding: 0; transform: translate(-50%, -50%);
    display: grid; place-items: center; border-radius: 50%; border: 1.5px solid var(--c, rgba(255, 255, 255, .3));
    background: color-mix(in srgb, var(--c, #888) 22%, #000); color: #fff; cursor: pointer;
  }
  .me-dot svg { display: block; }
  /* The marks on the black screen are a light form of the accent, as the
     page editor's are: the light skin's own accent is too dark there. */
  .me-screen { --me-mark: color-mix(in srgb, var(--wa-accent) 55%, #fff); }
  .me-dot.on, .me-page.on { box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--me-mark); }
  .me-dot:focus-visible { outline: none; box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--me-mark), var(--wa-ring); }
  .me-dot.off { opacity: .4; }
  .me-dot.two { width: calc(23px * var(--me-s, 1)); height: calc(23px * var(--me-s, 1)); border-width: 1px; z-index: 1; }
  .me-count {
    position: absolute; top: -5px; right: -5px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px;
    background: var(--wa-accent); color: var(--wa-accent-ink); font-size: 10px; font-weight: 700; line-height: 16px; text-align: center;
  }
  .me-dot.inh { opacity: .45; border-style: dashed; cursor: default; width: calc(28px * var(--me-s, 1)); height: calc(28px * var(--me-s, 1)); }
  .me-dot.free {
    border: 1.5px dashed rgba(255, 255, 255, .28); background: transparent; color: rgba(255, 255, 255, .55);
    width: calc(28px * var(--me-s, 1)); height: calc(28px * var(--me-s, 1));
  }
  .me-dot.free:hover:not(:disabled) { color: #fff; border-color: rgba(255, 255, 255, .6); }
  .me-dot.free svg.ui-icon { width: calc(13px * var(--me-s, 1)); height: calc(13px * var(--me-s, 1)); }
  .me-glyph-dot { width: 10px; height: 10px; border-radius: 50%; }

  /* The inspector's cards. A fieldset only to switch every control off at
     once while a save is out; it draws nothing of its own. */
  fieldset.me-body { margin: 0; padding: 2px 0 0; border: 0; min-width: 0; display: flex; flex-direction: column; gap: 2px; --wa-lab: 96px; }
  .me-body .hint { margin: 0 0 4px; }
  .me-menu-note { margin: 6px 2px 2px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  .me-menu-note.me-pick-note { margin-top: 10px; }
  .name-sec .sec-h > .me-name {
    flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere;
    font-size: 12.5px; font-weight: 600; color: var(--wa-ink);
  }
  .me-acts { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 0 0; }
  .me-readonly { font-size: 12px; color: var(--wa-muted); }
  .me-sub-h { margin: 8px 0 2px; font-size: 12px; font-weight: 600; color: var(--wa-muted); }
  .me-voice-list { display: flex; flex-direction: column; margin-bottom: 2px; }
  .me-body .hint.warn { color: var(--wa-amber); }
  .me-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 4px 0; }
  .me-entities { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
  .me-entity { display: flex; align-items: center; gap: 8px; padding: 4px 6px; border: 1px solid transparent; border-radius: var(--wa-r-sm, 8px); }
  .me-entity.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); }
  .me-entity-pick { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; flex: 1; min-width: 0; border: 0; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer; padding: 2px; }
  .me-entity-pick:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }
  .me-entity-pick code { color: var(--wa-muted); }
  .pe-chip {
    padding: 3px 10px; border: 1px solid var(--wa-line); border-radius: 999px; background: var(--wa-card); color: var(--wa-ink);
    font: inherit; font-size: 12px; cursor: pointer;
  }
  .pe-chip.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); font-weight: 600; }
  .pe-chip.odd { border-style: dashed; color: var(--wa-amber); }
  .pe-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hint.ts-under { padding-left: calc(var(--wa-lab) + 8px); margin-top: -2px; }
  .ts-after { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 6px calc(var(--wa-lab) + 8px); }
  /* A picked page's Automatic icon chip, as the page editor drew it. */
  .ts-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 6px; }
  .ts-swatch-row { padding: 2px 0 4px calc(var(--wa-lab) + 8px); }
  /* The page switcher's Color heading, as the tile settings draw one. */
  .ts-sub-h { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 6px;
    font-size: 11.5px; font-weight: 650; color: var(--wa-muted); letter-spacing: .02em; }
  .ts-swatches { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .ts-swatches > .ts-color-default { min-height: 24px; margin-right: 2px; }
  .ts-swatch {
    width: 20px; height: 20px; padding: 0; border: 0; border-radius: 50%; cursor: pointer;
    background: var(--sw); box-shadow: inset 0 0 0 1px rgba(128, 128, 128, .45);
  }
  .ts-swatch.on { box-shadow: 0 0 0 2px var(--wa-card), 0 0 0 4px var(--wa-accent); }
  .ts-swatch:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--wa-card), 0 0 0 4px var(--wa-accent), var(--wa-ring); }
  .ts-no-alpha .color-box .alpha { display: none; }
  .ts-no-alpha .color-box { padding-right: 6px; }
  .ts-stack .field { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 2px 0; }
  .ts-stack .field.entity-field > :not(:first-child) { grid-column: 1; }
`;export{so as a,ao as b,Da as c,Qe as d,Fa as e,Ba as f,Ua as g,Ka as h,ja as i,Ja as j,Ya as k,qa as l,za as m,Ga as n,Za as o,gc as p,wc as q,bc as r,_r as s,xc as t,Sc as u,Tc as v,vc as w,kc as x,$c as y,Mc as z,Rc as A,Pc as B,Wc as C,Ac as D,ie as E,Cc as F,Ec as G,Lc as H,Fr as I,Hc as J,Oc as K,Ic as L,fo as M,mo as N,go as O,D as P,_c as Q,Nc as R,Dc as S,Vc as T,Fc as U,po as V,Bc as W,Uc as X,Kc as Y,jc as Z,Jc as _,Yc as $,qc as aa,en as ba,tn as ca,be as da,zc as ea,nn as fa,Gc as ga,Zc as ha,Xc as ia,Qc as ja,el as ka,tl as la,Or as ma,Ma as na,Ra as oa,Pa as pa,Wa as qa,Aa as ra,co as sa,xo as ta,bl as ua,kl as va,$l as wa,Ml as xa,Ro as ya,jo as za,Hl as Aa,wd as Ba,Is as Ca,ar as Da,yd as Ea,bd as Fa,xd as Ga,Vs as Ha,le as Ia,pr as Ja,M as Ka,xn as La,I as Ma,gr as Na,Sd as Oa,Re as Pa,Us as Qa,Pe as Ra,Td as Sa,Tn as Ta,dt as Ua,vd as Va,Ks as Wa,Js as Xa,kd as Ya,$d as Za,Md as _a,Rd as $a,Pd as ab,oa as bb,Wd as cb,Ad as db};
