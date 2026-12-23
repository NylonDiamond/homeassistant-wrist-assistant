import{a as qe,g as ze,h as qt}from"./stacks-chunk-P2FMJ7MY.js";import{z as Pi}from"./stacks-chunk-5YIC4FMQ.js";import{d as Ht}from"./stacks-chunk-CPKA4TEP.js";import{a as Ri,c as Ke}from"./stacks-chunk-PUVS4HPY.js";import{Ab as zi,Bb as Gi,C as Ni,Cb as Ye,Db as Zi,b as Ti,cb as Di,db as Ft,fb as Vi,g as vi,gb as Fi,ib as Bi,j as fe,l as Be,m as Ue,mb as Ui,n as ki,q as $i,r as It,s as J,sb as ji,t as _t,u as Mi,ub as Ji,vb as Bt,w as Nt,wb as Je,x as Dt,xb as Yi,yb as qi,zb as Ut}from"./stacks-chunk-3J6MTBSF.js";import{I as Ki,Na as Kt,Oa as jt,Pa as Xi,Qa as Qi,Ra as Jt,Sa as Yt,Za as eo,cb as X,db as to}from"./stacks-chunk-BHR4FIGP.js";import{Vb as Oi,Wb as Ii,Xb as _i,Zb as Vt,a as Wi,eb as Ai,fb as Ci,ib as Ei,jb as Li,lb as je,mb as Hi}from"./stacks-chunk-YNWU2U3X.js";import{Ca as xi,Da as Si,Ea as I,Ga as $,Ha as he,Ja as R,Ka as Z,Ra as Ot,Ta as Fe,za as bi}from"./stacks-chunk-B34DQ55J.js";import{$a as no}from"./stacks-chunk-CYYYMH3P.js";import{a as Rn,d as Pn,e as Wn}from"./stacks-chunk-ZYTNEJFA.js";import{$ as Mt,Cb as yi,E as En,Ma as fi,W as si,Wa as Et,X as ai,Ya as mi,Za as Lt,_ as $t,aa as Rt,ba as ci,ca as li,da as di,db as gi,ea as ui,fa as Ie,hb as wi,ia as _e,ja as Ne,ka as De,la as E,ma as Pt,na as Wt,o as An,oa as pi,pa as j,qa as At,s as Cn,wa as Ct,xa as hi,yb as Ve}from"./stacks-chunk-A6XSUMDC.js";import{a as Mn}from"./stacks-chunk-XEJMJQGE.js";import{jh as C}from"./stacks-chunk-K2MEWA5K.js";import{$ as ti,A as k,C as Ce,D as wt,E as Ee,F as Fn,G as Bn,I as Un,J as Kn,K as yt,L as jn,M as Jn,N as Yn,O as qn,P as bt,Q as xt,R as zn,S as Gn,T as Zn,U as Xn,V as St,W as Tt,X as Qn,Y as vt,Z as ei,_ as Le,a as de,aa as kt,ca as ni,da as ii,ea as He,f as ft,fa as K,ga as Oe,h as U,ha as G,i as We,ia as oi,j as Ln,k as x,l as ue,ma as ri,n as Hn,o as Ae,p as On,q as mt,r as gt,s as In,t as _n,u as pe,v as Nn,w as z,x as Dn,y as Vn,z as O}from"./stacks-chunk-VL4LWCKK.js";import{c as B,e as Pe}from"./stacks-chunk-ED3VSPPM.js";import{Aa as P,Bd as ht,Fc as vn,Ic as kn,Qc as $n,ba as Sn,l as ae,mc as ce,p as b,qc as ut,rc as pt,yc as v,za as Tn,zc as le}from"./stacks-chunk-U3HBQY7J.js";import{b as Re,f as l,g as A,i as h}from"./stacks-chunk-LCNNL3CX.js";var Ge="color-mix(in srgb, var(--wa-hue-green) 55%, var(--wa-hue-blue))",io={anywhere:"var(--wa-hue-purple)",switcher:"var(--wa-hue-blue)",entity:Ge},oo={anywhere:"radial",switcher:"pages",entity:"tap"},S={look:"var(--wa-hue-pink)",motion:"var(--wa-hue-orange)",slots:"var(--wa-hue-blue)",names:Ge,which:Ge,pages:"var(--wa-hue-blue)",name:"var(--wa-hue-grey)",what:"var(--wa-hue-blue)",where:"var(--wa-hue-pink)",voice:"var(--wa-hue-purple)",icon:"var(--wa-hue-green)",shows:"var(--wa-hue-yellow)",page:Ge};function Wr(e,t){return Object.is(e,t)?!0:typeof e!="object"||typeof t!="object"||e===null||t===null?!1:JSON.stringify(e)===JSON.stringify(t)}function Ar(e,t,n=Wr){if(e.length===0)return{mixed:!0};let i=t(e[0]);for(let o=1;o<e.length;o+=1)if(!n(i,t(e[o])))return{mixed:!0};return{mixed:!1,value:i}}function Cr(e,t,n,i){if(t===e)return!0;let o=new Set([...Object.keys(e),...Object.keys(t)]);for(let c of o)if(c!=="pages"&&e[c]!==t[c])return!1;let r=Array.isArray(e.pages)?e.pages:[],s=Array.isArray(t.pages)?t.pages:[];if(r.length!==s.length)return!1;let a=Pe(e,n);for(let c=0;c<r.length;c+=1){if(r[c]===s[c])continue;if(r[c]!==a)return!1;let d=r[c],u=s[c];for(let m of new Set([...Object.keys(d),...Object.keys(u)]))if(m!=="items"&&d[m]!==u[m])return!1;let p=Array.isArray(d.items)?d.items:[],f=Array.isArray(u.items)?u.items:[];if(p.length!==f.length)return!1;for(let m=0;m<p.length;m+=1){if(p[m]===f[m])continue;let w=p[m]?.id;if(!B(w,i)||!B(f[m]?.id,i))return!1}}return!0}function Er(e,t,n,i){let o=e;for(let r of n){let s=i(o,r);if(!Cr(o,s,t,r))return e;o=s}return o}function Sa(e,t){let n=e.picked;return n===void 0?t:i=>Er(i,e.pageId,n.ids,(o,r)=>n.as(r,()=>t(o)))}function Ta(e,t){let n=e.picked;return n!==void 0&&Ar(n.tiles,t).mixed}function va(e,t){let n=e.picked;return n===void 0?t():n.ids.every(i=>n.as(i,t))}function ka(e,t){let n=e.picked;return n===void 0?t():n.ids.some(i=>n.as(i,t))}function $a(e,t){let n=e.picked;if(n===void 0)return t();for(let i of n.ids){let o=n.as(i,t);if(o!==void 0)return o}}var ro="Mixed";function Ea(e,t,n,i,o,r=[]){return typeof o?.id!="string"||o.id===""||typeof o.name!="string"?e:Ie(e,t,n,s=>{let a=J(v(s));if(a===void 0||a.kind!==i||B(a.id,o.id))return s;let c=s.customLabel,d=c==null||c===""||typeof c=="string"&&r.includes(c),u=_e(s,"entityId",En(i,o.id));return d?_e(u,"customLabel",o.name):u})}var so=["httpAutoRefreshOnOpen","httpAutoRefreshOnPull","httpAutoRefreshInterval","httpTileValueShowName","httpTileValueFontSize","httpTileValueColorHex","httpTileValueOffsetY","httpTileValueLineLimit","httpTileValueLineSpacing"],La=["entityId","customLabel","icon","httpResponseDisplay","httpToastSeconds",...so],Lr=[1,2,5],zt=[1,3,5,10,30],Ze={fontSize:{min:6,max:36,auto:14},lineLimit:{min:1,max:8,auto:2},lineSpacing:{min:0,max:12},offsetY:{min:-20,max:20}};function Xe(e){return J(v(e))?.kind==="httpAction"}function me(e){return e.httpResponseDisplay==="toast"||e.httpResponseDisplay==="tileValue"?e.httpResponseDisplay:void 0}var Q=e=>typeof e=="number"&&Number.isFinite(e)?e:void 0;function Ha(e){let t=Q(e.httpAutoRefreshInterval),n=e.httpResponseDisplay;return{reply:me(e),replyStoredUnknown:typeof n=="string"&&me(e)===void 0?n:void 0,toastSeconds:Q(e.httpToastSeconds),refresh:t!==void 0&&t>0?t:e.httpAutoRefreshOnOpen===!0?"onOpen":"off",refreshOnPull:e.httpAutoRefreshOnPull===!0,showName:e.httpTileValueShowName!==!1,fontSize:Q(e.httpTileValueFontSize),lineLimit:Q(e.httpTileValueLineLimit),lineSpacing:Q(e.httpTileValueLineSpacing)??0,offsetY:Q(e.httpTileValueOffsetY)??0,color:typeof e.httpTileValueColorHex=="string"?e.httpTileValueColorHex:void 0}}function Oa(e,t,n,i){return i!==null&&i!=="toast"&&i!=="tileValue"?e:Ie(e,t,n,o=>{if(!Xe(o))return o;let r=me(o),s=De(o,"httpResponseDisplay",i??void 0);if(i==="tileValue"&&r!=="tileValue"?s=_e(s,"icon",""):i!=="tileValue"&&r==="tileValue"&&s.icon===""&&(s=Ne(s,"icon")),i!=="toast"&&(s=Ne(s,"httpToastSeconds")),i!=="tileValue")for(let a of so)s=Ne(s,a);return s})}function Ia(e,t,n,i){let o=i===null||i===3;return!o&&(typeof i!="number"||!Lr.includes(i))?e:Pt(e,t,n,"httpToastSeconds",r=>Xe(r)?o?E:i:void 0)}function Y(e,t,n,i,o){return o===void 0?e:Pt(e,t,n,i,r=>Xe(r)&&me(r)==="tileValue"?o:void 0)}function Qe(e,t,n){if(typeof e!="number"||!Number.isFinite(e))return;let i=Math.round(e);return i<t||i>n?void 0:i}function _a(e,t,n,i){let o=typeof i=="number"?i:void 0;return i!=="off"&&i!=="onOpen"&&(o===void 0||!zt.includes(o))?e:Ie(e,t,n,r=>{if(!Xe(r)||me(r)!=="tileValue")return r;let s=De(r,"httpAutoRefreshOnOpen",i==="onOpen"?!0:void 0);return De(s,"httpAutoRefreshInterval",o)})}function Na(e,t,n,i){return Wt(i)?Y(e,t,n,"httpAutoRefreshOnPull",i?!0:E):e}function Da(e,t,n,i){return Wt(i)?Y(e,t,n,"httpTileValueShowName",i?E:!1):e}function Va(e,t,n,i){let o=Ze.fontSize;return Y(e,t,n,"httpTileValueFontSize",i===null?E:Qe(i,o.min,o.max))}function Fa(e,t,n,i){let o=Ze.lineLimit;return Y(e,t,n,"httpTileValueLineLimit",i===null?E:Qe(i,o.min,o.max))}function Ba(e,t,n,i){let o=Ze.lineSpacing,r=Qe(i,o.min,o.max);return Y(e,t,n,"httpTileValueLineSpacing",r===0?E:r)}function Ua(e,t,n,i){let o=Ze.offsetY,r=Qe(i,o.min,o.max);return Y(e,t,n,"httpTileValueOffsetY",r===0?E:r)}function Ka(e,t,n,i){return Y(e,t,n,"httpTileValueColorHex",i===null?E:pi(i,"solid"))}var sc={opens:"Opens",target:"Target",request:"Request",removed:"Removed",header:"Header",special:"Special",icon:"Icon and color",state:"State",text:"Text",border:"Border",action:"Action",visibility:"Visibility",size:"Size",background:"Background",control:"Under your finger",get phone(){return ae("iPhone","Phone")},get phoneExtras(){return ae("iPhone extras","Phone extras")},get phoneTile(){return ae("iPhone","Phone")}},ac={size:{color:b.position,icon:"place"},opens:{color:b.content,icon:"content"},target:{color:b.content,icon:"content"},request:{color:b.content,icon:"content"},removed:{color:b.content,icon:"content"},header:{color:b.content,icon:"content"},special:{color:b.content,icon:"content"},icon:{color:b.look,icon:"look"},background:{color:b.look,icon:"shape"},border:{color:b.look,icon:"shape"},text:{color:b.numbers,icon:"text"},state:{color:b.states,icon:"states"},action:{color:b.tap,icon:"tap"},visibility:{color:b.visibility,icon:"show"},control:{color:b.tap,icon:"tap"},phone:{color:b.content,icon:"phone"},phoneExtras:{color:b.place,icon:"phone"},phoneTile:{color:b.content,icon:"phone"}},cc={color:b.place,icon:"text"};function lc(e){return["icon",...e?["state"]:[],"text","border","action","size","background"]}function Hr(e,t){let n=le(v(e));if(n==="spacer")return["border","background"];if(n==="divider")return["header","action","visibility"];if(kn(n))return["removed"];if(Wi(n))return["phoneTile","icon","text","border","visibility","background"];if(n==="home_map")return["target","icon","text","border","visibility","background"];if(n==="designer")return["special","visibility"];let i=[];Ve(e)!==void 0&&i.push("opens");let o=J(v(e));return o!==void 0&&(i.push("target"),o.kind==="httpAction"&&i.push("request")),Ni(e,t)!==void 0&&i.push("special"),i.push("icon"),Ki(e)&&i.push("state"),Vi(e,t)&&i.push("control"),i.push("text","border","action","visibility","background"),i}function dc(e,t,n){let i=Hr(e,t);if(qi(e,t).length===0)return i;if(n==="watch")return[...i,"phoneExtras"];let o=["control","state","special"].map(s=>i.indexOf(s)).find(s=>s>=0),r=o!==void 0?o+1:Math.max(0,i.indexOf("icon"));return[...i.slice(0,r),"phone",...i.slice(r)]}var uc="The watch ignores these",pc={cameraTileLive:{title:"Live video",label:"Live video in the tile",help:"Off by default, so the tile shows snapshots. On, it plays live video while it is on screen. Up to 12 cameras play at once; the rest show snapshots."},cameraTileStream:{title:"Stream",label:"Stream",help:"HD starts on SD so video shows at once, then switches to HD when the tile is big enough to show more. SD starts fastest and uses the least data."},cameraFullScreenStream:{title:"Full screen",label:"Full screen",help:"The stream a tap opens. SD by default: it starts fastest. HD starts on SD for a moment, then switches. A double tap on the iPhone switches between SD and HD."},sensorChart:{title:"Chart",label:"Chart under the value",help:`Needs a tile at least ${Je} rows tall.`},mediaArtwork:{title:"Artwork",label:"Artwork and controls",help:`Shows the album art, title and artist, with previous, play and next on tiles ${Yi} columns and wider.`}};function hc(e,t){let n="A longer hold still opens its controls.",i="Hold it for a moment, then slide up or down to";switch(t){case"slider":return`${i} ${{light:"set the brightness. A tap still turns the light on or off.",fan:"set the speed. A tap still turns the fan on or off.",cover:"open or close it as far as you like. A tap still does what it did.",valve:"open or close it as far as you like. A tap still does what it did.",media_player:"set the volume. The play button in the corner plays and pauses, and a tap still does what it did.",music_hub:"set the volume of every speaker that plays. The play button in the corner plays and pauses."}[e]??"set the level."} ${n}`;case"steps":return e==="cover"||e==="valve"?`Two buttons: one opens it, one closes it. While it moves, the same button stops it. A tap beside them still does what it did. ${n}`:`Two buttons: one step down, one step up. Some taps after each other are sent as one change. A tap beside them still does what it did. ${n}`;case"player":return`Shows the artwork and what plays. A low tile has play and next, a wider one previous too, and a tall one is filled with the artwork. A tap beside the buttons still does what it did. ${n}`;case"speaker":return`A tap adds this speaker to the music that plays, or takes it out. ${i} set its volume. It plays with the speakers of the Music Hub on this page, or with the page's other speaker tiles. ${n}`;case"search":return`A tap opens the Music Hub's search, for all your music services. ${n}`;case"favorites":return`Shows the Music Hub's favorites. A tap on one starts it. Save them on the hub's Favorites page. ${n}`;default:return"A tap runs the tile's own tap."}}function fc(e){let t=Bt.map(n=>({value:n.value??ee,label:n.label}));return _(t,Ye(e)??ee)}function mc(e){if(Ye(e)===void 0)return;let t=Number(e.rowSpan);if(!(!Number.isFinite(t)||t>=Je))return`This tile is ${t} ${t===1?"row":"rows"} tall, so the ${ae("iPhone","phone")} shows no chart. Make it ${Je} or taller.`}function gc(e,t){let n=Fi(e);if(n===Di)return;let i=le(v(e)),o=t!==void 0&&t.state!=="unavailable"&&t.state!=="unknown";if(n==="slider"&&i!=="music_hub"&&o&&Ui(i,t.state,t.attributes)===void 0){let c={light:"This light only turns on and off",fan:"This fan has no speeds to set",cover:"This one only opens and closes",valve:"This valve only opens and closes",media_player:"This player does not let Home Assistant set its volume"};if(Object.hasOwn(c,i))return`${c[i]}, so the tile stays a button.`}let r=Number(e.colSpan),s=Number(e.rowSpan);return!Number.isFinite(r)||!Number.isFinite(s)||Bi(n,r,s)?void 0:`This tile is too small, so it stays a button. Make it ${n==="steps"?"5 columns by 2 rows, or 4 by 3":n==="player"?"6 columns by 2 rows, or 4 by 5":`${Ft.columns} columns by ${Ft.rows} rows`}, or larger.`}function wc(e){let{min:t,max:n,absent:i}=Ai,o=Array.from({length:n-t+1},(s,a)=>{let c=t+a;return{value:String(c),label:c===i?`${c} (default)`:String(c)}}),r=Ci(e);return _(o,String(r===void 0?i:r))}function ao(e){if(e<60)return`${e} min`;let t=Math.floor(e/60),n=e%60,i=t===1?"1 hour":`${t} hours`;return n===0?i:`${t} h ${n} min`}function yc(e){let t=[{value:"off",label:"Off"},...Ei.menu.map(i=>({value:String(i),label:ao(i)}))],n=Li(e);return _(t,n===void 0?"off":String(n),i=>ao(Number(i)))}function Or(e){let t=String(e-je.min+1),n=je.names[String(e)];return n===void 0?t:`${t} (${n})`}function bc(e){let{min:t,max:n}=je,i=Array.from({length:n-t+1},(s,a)=>t+a),o=[{value:"auto",label:"Auto"},...i.map(s=>({value:String(s),label:Or(s)}))],r=Hi(e);return _(o,r===void 0?"auto":String(r))}function xc(e,t){switch(t){case"cameraTileLive":return Ut(e)?"Live":"";case"cameraTileStream":return zi(e)===ji||!Ut(e)?"":"SD";case"cameraFullScreenStream":return Gi(e)===Ji?"":"Full screen HD";case"mediaArtwork":return Zi(e)?"On":"";case"sensorChart":{let n=Ye(e);return n===void 0?"":Bt.find(i=>i.value===n)?.label??n}}}var ee="",L="stored:",lo="Not one the panel offers. Picking another action here replaces it.";function Sc(e){return e.startsWith(L)}function Tc(e){let t=Et(e);if(!t.picker)return;let n=Et({...e,singleTapAction:void 0}),i=[{value:ee,label:`Default (${n.resolvedLabel})`}],o=t.stored??ee,r;return t.storedNotOffered&&t.stored!==void 0&&(o=L+t.stored,i.push({value:o,label:t.storedLabel??t.stored,disabled:!0}),r=lo),i.push(...t.offered),r===void 0?{options:i,selected:o}:{options:i,selected:o,note:r}}var Ir={up:"Up",down:"Down",left:"Left",right:"Right"},et="http:";function vc(e){return e.startsWith(et)?e.slice(et.length):void 0}function _r(e){let t=Nt("httpAction",e);return t===void 0?e.name:`${e.name} (${t.charAt(0).toLowerCase()}${t.slice(1)})`}function tt(e,t=!1){let n=Number(e);return e.trim()===""||!Number.isFinite(n)?e:t?n===1?"Every second":`Every ${n} seconds`:n===1?"1 second":`${n} seconds`}function Nr(e){let t=[1,2,3,5].map(i=>({value:String(i),label:tt(String(i))})),n=e==null?"3":String(e);return _(t,n,i=>tt(i))}function kc(e,t,n="watch"){let i=`the ${P(n)}`,o=(t?.httpActions??[]).filter(d=>mi(d.id)),r=Lt(e,{httpActions:o.length>0});if(!r.picker)return;let s=Lt({...e,holdSlideActions:void 0,holdSlideTriggerTargets:void 0,holdSlideHTTPActionTargets:void 0}),a=di(li(e),"httpAction");return{rows:r.directions.map((d,u)=>{let p=s.directions[u].resolvedLabel,f=[{value:ee,label:`Default (${p})`}],m=d.offered.filter(y=>!ui(y.value)||y.value==="httpAction"&&o.length>0),w=m.filter(y=>y.value==="none"),g=d.stored??ee,T,xn=d.stored==="httpAction"&&m.some(y=>y.value==="httpAction"),Me=typeof d.httpTarget=="string"?d.httpTarget:"",lt=xn?It(t,"httpAction",Me):void 0;if(xn)if(lt!==void 0)g=et+lt.id;else{let y=Be(t,"httpAction",n),F=y===fe;g=L+"httpAction",f.push({value:g,label:`${a} (${Me===""?"no action picked":y.charAt(0).toLowerCase()+y.slice(1)})`,disabled:!0}),T=Me===""?`No action is picked, so ${i} shows Update App. Pick one.`:F?`This action is no longer in the list. Pick another, or ${i} fails the slide.`:`The iPhone no longer lists this action. Pick another, or ${i} fails the slide.`}else d.stored!==void 0&&!m.some(y=>y.value===d.stored)&&(g=L+d.stored,f.push({value:g,label:d.storedLabel??d.stored,disabled:!0}),T=lo);for(let y of m)if(y.value!=="none"){if(y.value!=="httpAction"){f.push(y);continue}f.push(...o.map(F=>({value:et+F.id,label:_r(F),group:y.label})))}f.push(...w);let dt;if(d.stored==="triggerEntity"){let y=d.target;if(y===void 0)dt={entityId:"",friendlyName:void 0,modes:void 0};else{let F=gi(le(y.entityId)).map(Pr=>({...Pr}));y.modeOffered||F.unshift({value:L+y.mode,label:y.mode,disabled:!0}),dt={entityId:y.entityId,friendlyName:y.friendlyName,modes:{options:F,selected:y.modeOffered?y.mode:L+y.mode,...y.modeOffered?{}:{note:"This entity does not offer the stored mode. Pick one it has."}}}}}let Rr=d.stored==="httpAction"?{targetId:Me,entry:lt,banner:d.httpBanner,seconds:Nr(d.httpBannerSeconds)}:void 0;return{direction:d.direction,title:Ir[d.direction],resolved:d.resolved,resolvedLabel:d.resolvedLabel,options:f,selected:g,...T===void 0?{}:{note:T},trigger:dt,http:Rr}}),anyStored:r.anyStored,readable:r.parses}}var Dr={fan:"Spins the icon while the fan runs.",light:"Pulses the icon while the light is on.",climate:"Pulses the icon while heating or cooling.",media_player:"Pulses the icon while media plays.",timer:"Pulses the icon while the timer runs.",vacuum:"Spins the icon while the vacuum cleans."};function $c(e){let t=fi(e).activeAnimation,n=Dr[ci(v(e))]??"Animates the icon while on.",i=t.default?"on":"off";return t.stored===void 0?`${n} The default for this kind of tile: ${i}.`:`${n} Set on this tile. The default for this kind of tile is ${i}.`}function Mc(e){let t=wi(e).askBeforeRunning,n=t.default?"on":"off";return t.stored===void 0?`The default for this kind of tile: ${n}.`:`Set on this tile. The default for this kind of tile is ${n}.`}var uo=[["default","Default"],["skip","Skip"],["dontSkip","Don't skip"]];function po(e){return e===null?"default":e?"skip":"dontSkip"}function ho(e){return e==="default"?null:e==="skip"}function _(e,t,n){let i=e.map(r=>({value:r.value,label:r.label}));if(e.some(r=>r.value===t))return{options:i,selected:t};let o=L+t;return{options:[{value:o,label:t===""?"(empty)":n?.(t)??t,disabled:!0},...i],selected:o,note:"Not one the panel offers. Picking another replaces it."}}function Rc(e){return _(si,e)}function Pc(e){return _(ai,e)}function Wc(e,t,n,i){let o=Ve(t);if(o===void 0)return;let r=Pe(e,o.targetId),s=r??i?.(o.targetId),a=n.map(f=>({value:ut(f),label:pt(f)})),c=n.find(f=>B(f.id,o.targetId)),d={kind:o.kind,current:s,oldTargetName:s===void 0?void 0:yi(s)};if(c!==void 0)return{...d,options:a,selected:ut(c)};let u=L+o.targetId,p=s===void 0;return{...d,options:[{value:u,label:p?"A page that is gone":pt(s),disabled:!0},...a],selected:u,note:p?"The page this tile opened is no longer there. Pick another.":r===void 0?"This page is not on the device shown. Pick another, or add the page to that device.":o.kind==="page"&&s.isHidden===!0?"A go to page tile cannot open a hidden page. Pick another, or show the page again.":"This tile cannot open that page. Pick another."}}function Vr(e,t){let n=[Mi(e,t),Nt(e,t)].filter(i=>i!==void 0);return n.length===0?t.name:`${t.name} (${n.join(", ")})`}function Ac(e,t,n="watch"){let i=J(v(e));if(i===void 0)return;let o=$i(t,i.kind),r=o.map(m=>({value:m.id,label:Vr(i.kind,m)})),s=It(t,i.kind,i.id),a={kind:i.kind,targetId:i.id,current:s,oldTargetName:s?.name??null};if(s!==void 0)return{...a,options:r,selected:s.id};let c=L+i.id,d=typeof e.customLabel=="string"&&e.customLabel.trim()!==""?e.customLabel:_t(v(e),t)??Dt[i.kind].one,u=Be(t,i.kind,n),p=ki(t,i.kind,n),f=i.kind==="httpAction"&&vi(t);return{...a,options:[{value:c,label:`${d} (${u})`,disabled:!0},...r],selected:c,note:o.length===0?f?`${u}. ${Ue}`:`${u}, and ${p==="The iPhone"?"the iPhone lists":`this ${P(n)} has`} no other ${Dt[i.kind].many}. The tile stays as it is.`:`${u}. The tile stays as it is until another is picked.`}}function Cc(e){let t=[{value:"off",label:"Off"},{value:"onOpen",label:"On open"},...zt.map(n=>({value:String(n),label:tt(String(n),!0)}))];return _(t,String(e),n=>tt(n,!0))}var co="off";function Ec(e,t,n,i="watch"){let o=e.httpResponseDisplay==="toast"||e.httpResponseDisplay==="tileValue"?e.httpResponseDisplay:void 0,r=t?.hasReply===!0||o==="tileValue",a={options:[{value:co,label:"Off"},{value:"toast",label:"Banner"},{value:"tileValue",label:"Tile value",...r?{}:{disabled:!0}}],selected:o??co},c=typeof e.httpResponseDisplay=="string"&&o===void 0?e.httpResponseDisplay:void 0,d=t===void 0?Be(n,"httpAction")===fe:t.source==="home";return c!==void 0?a.note=`Stored as "${c}", which the ${P(i)} reads as Off.`:!r&&t===void 0?a.note=d?"This action is not in the list, so Tile value cannot be offered.":"The iPhone has not listed this action here, so Tile value cannot be offered.":r?o==="tileValue"&&t!==void 0&&!t.hasReply&&(a.note=d?"This action has no Reply Value, so the tile shows a dash.":"The iPhone does not list a Reply Value for this action, so the tile shows a dash."):a.note=d?"Tile value needs a Reply Value on this action, set on the HTTP actions screen.":"Tile value needs a Reply Value, and the iPhone's list shows none for this action.",a}function Lc(e,t,n,i){let o=_t(v(e),i);if(o!==void 0)return o;let r={...e};return delete r.customLabel,$n(r,t,n)}function Hc(e,t="watch"){if(Ve(e)!==void 0)return"Leave it empty to show the name of the page it opens.";let n=J(v(e))?.kind;if(n==="httpAction")return`Leave it empty and the ${P(t)} shows "Action".`;if(n==="statusPage")return"Leave it empty to show the status page's name.";let i=le(v(e));if(i==="webhook_inbox")return'Leave it empty to show the topic, or "Inbox" for every topic.';let o=vn[i];return o!==void 0?`Leave it empty and the ${P(t)} shows "${o}".`:"Leave it empty to show the name Home Assistant has."}var Oc=[["solid","Solid"],["gradient","Gradient"]];function Ic(e){return j(e)??"none"}function _c(e,t){let n=j(e);return n==="gradient"||n==="rainbow"||n===void 0&&t}function Nc(e,t,n,i){let o=j(e);if(o!==t){if(o==="solid"||o==="gradient")return At(e,t,i);if(!(n===void 0||j(n)===void 0||j(n)==="rainbow"))return At(n,t,i)}}function Zt(e){let t=j(e);if(t===void 0||t==="rainbow")return;let n=String(e).trim();if(t==="gradient"){let[,o="",r=""]=n.split("|");return{from:Gt(o),to:Gt(r)}}let i=Gt(n);return{from:i,to:i}}function Gt(e){return`#${e.trim().replace(/^#/,"").toUpperCase()}`}function Xt(e){return Zt(e)?.from}function ge(e,t){if(typeof e!="string"||typeof t!="string")return!1;let n=i=>i.trim().toUpperCase().replace(/^(?!GRADIENT)#?/,"#");return n(e)===n(t)}function Dc(e,t="watch"){if(e===void 0)return;let n=e.trim().replace(/^#/,"");if(/^[0-9a-fA-F]{8}$/.test(n))return`The ${P(t)} has no opacity. Use six digits, #RRGGBB.`;if(!/^[0-9a-fA-F]{6}$/.test(n))return"Use six hex digits, #RRGGBB."}function Qt(e,t,n){if(!Number.isFinite(e))return`Use a number from ${t} to ${n}.`;let i=Math.round(e);if(i<t||i>n)return t===n?`This tile takes only ${t}.`:`Use a number from ${t} to ${n}.`}function Vc(e,t){if(hi(e,t)!==void 0)return;let n=Ct(t),i=Qt(e,Rt.min,n);return Number.isFinite(e)&&Math.round(e)>n?`At this tile's size an icon stops growing at ${Fr(t)}. Use 8 to ${n}, or make the tile bigger.`:i??`Use a number from ${Rt.min} to ${n}.`}function Fr(e){return Number.isInteger(e)?String(e):String(Math.round(e*100)/100)}function Fc(e){let t=Ct(e);return`Leave empty for Auto, or pick 8 to ${t} pt. ${t} is the biggest this tile allows.`}function Bc(e){return Qt(e,$t.min,$t.max)}function Uc(e){return Qt(e,Mt.min,Mt.max)}function Kc(e){return Math.round(Math.max(0,Math.min(1,e))*100)}function jc(e,t,n){let i=n?.[e]?.attributes?.friendly_name;return typeof i=="string"&&i.trim()!==""?i.trim():t!==void 0&&t!==""?t:e}var en="Default",Br="Custom",Ur="Form",Kr={solid:"Solid",gradient:"Gradient"},nn="#RAINBOW",tn="Rainbow",jr="linear-gradient(135deg, #FF453A, #FF9F0A, #FFD60A, #30D158, #64D2FF, #0A84FF, #BF5AF2)";function Jr(e,t,n,i,o=h,r=h,s,a){let c=zr(t,n,a),d=u=>{if(s===void 0)return;let p=u.relatedTarget;u.type==="focusout"&&typeof Node<"u"&&p instanceof Node&&u.currentTarget?.contains(p)||s.end()};return l`<div class="ts-swatches" role="group" aria-label=${e}
    @pointerleave=${s===void 0?h:d} @focusout=${s===void 0?h:d}>
    ${o}
    ${t.map((u,p)=>{let f=Zt(u);if(f===void 0)return h;let m=ge(n,u),w=f.from===f.to?f.from:`Gradient from ${f.from} to ${f.to}`,g=s===void 0?h:()=>s.swatch(u,w);return l`<button type="button" class="ts-swatch ${m?"on":""}" aria-pressed=${m?"true":"false"}
        title=${w} aria-label=${w} data-fold=${c.has(p)?"":h}
        style=${`--sw:linear-gradient(135deg, ${f.from}, ${f.to})`}
        @pointerenter=${g} @focus=${g}
        @click=${()=>{i(u),s?.end()}}></button>`})}
    ${c.size===0?h:l`<button type="button" class="ts-more-btn" aria-expanded="false" @click=${Gr}>
      <span class="more">${Yr}</span><span class="less">${qr}</span></button>`}
    ${r}
  </div>`}var Yr="More colors",qr="Fewer colors";function zr(e,t,n){let i=new Set;return n===void 0||e.length<=n+1||e.forEach((o,r)=>{r>=n&&!ge(t,o)&&i.add(r)}),i}function Gr(e){let t=e.currentTarget,n=t.closest(".ts-swatches");if(n===null)return;let i=n.toggleAttribute("data-more");t.setAttribute("aria-expanded",i?"true":"false")}function Zr(e,t,n){let i=n===void 0?h:()=>n.swatch(nn,tn);return l`<button type="button" class="ts-swatch ${e?"on":""}" aria-pressed=${e?"true":"false"}
    title=${tn} aria-label=${tn}
    style=${`--sw:${jr}`}
    @pointerenter=${i} @focus=${i}
    @click=${()=>{t(),n?.end()}}></button>`}var fo={capture:!0,handleEvent(e){e.currentTarget?.hidden===!0&&e.stopPropagation()}},mo="Custom color";function Xr(e,t,n){let i=r=>{n?.end();let s=r.currentTarget?.closest(".ts-swatch-row")?.nextElementSibling??null,a=null;for(;s!==null&&a===null;)a=s.matches(".ts-custom")?s:s.querySelector(".ts-custom"),s=s.nextElementSibling;if(a===null)return;a.hidden=!1;let c=a.querySelector("input[type=color]");try{c?.showPicker()}catch{c?.focus()}},o=e&&t!==void 0?`--sw-in:radial-gradient(circle, ${t} 0 45%, transparent 48%)`:"";return l`<button type="button" class="ts-swatch-custom ts-swatch ${e?"on":""}" aria-pressed=${e?"true":"false"}
    title=${mo} aria-label=${mo} style=${o} @click=${i}></button>`}function Qr(e,t,n){let i=n?.default===void 0?h:()=>n.default();return l`<button type="button" class="pe-chip ts-color-default ${e.on?"on":""}" aria-pressed=${e.on?"true":"false"}
    aria-label=${t===void 0?en:`${en} ${t.toLowerCase()}`}
    @pointerenter=${i} @focus=${i}
    title=${e.title} @click=${()=>{e.pick(),n?.end()}}>${en}</button>`}var es="Tile color";function ts(e,t){let n=t?.tile===void 0?h:()=>t.tile();return l`<button type="button" class="pe-chip ts-color-tile ${e.on?"on":""}" aria-pressed=${e.on?"true":"false"}
    @pointerenter=${n} @focus=${n}
    title=${e.title} @click=${()=>{e.pick(),t?.end()}}>${es}</button>`}function go(e,t=!1){if(e.forms.length<2)return h;let n=t?"none":e.shown==="rainbow"?"gradient":e.shown;return $(e.title??Ur,n,e.forms.map(i=>[i,Kr[i]]),i=>{(i==="solid"||i==="gradient")&&e.pick(i)})}function wo(e){let t=e.mixed===!0,n=t?void 0:e.color,i=e.form===void 0||e.form.forms.length<2?void 0:e.form,o=i?.shown==="rainbow"?"gradient":i?.shown??"none",r=t?"none":o,s=ge(n,nn),a=e.rainbow!==void 0&&(i===void 0||!i.forms.includes("gradient")||o==="gradient")?Zr(s,()=>e.pickSwatch(nn),e.trial):h,c=s?e.rainbow?.note:void 0,d=e.swatches,u=s||d.some(T=>ge(n,T))||e.default?.on===!0||e.tile?.on===!0,p=!t&&e.custom.shown!==void 0&&e.custom.shown!==""&&!u,f=l`${a}${Xr(p,e.custom.shown,e.trial)}`,m=l`<em class="pc-mixed">${ro}</em>`,w=i?.inRow===!0?l`<div class="ts-color-form">${go(i,t)}</div><i class="ts-color-rule" aria-hidden="true"></i>`:h,g=l`${w}${t&&e.label===void 0?m:h}${e.default===void 0?h:Qr(t?{...e.default,on:!1}:e.default,e.label??(i?.inRow===!0?void 0:i?.title),e.trial)}${e.tile===void 0?h:ts(t?{...e.tile,on:!1}:e.tile,e.trial)}`;return l`
    ${e.label===void 0?h:l`<div class="ts-sub-h"><span>${e.label}</span>${t?m:h}</div>`}
    ${i===void 0||i.inRow===!0?h:go(i,t)}
    <div class="ts-swatch-row">${Jr(e.swatchesLabel,d,n,e.pickSwatch,g,f,e.trial,e.fold)}</div>
    ${c===void 0?h:l`<div class="hint ts-under">${c}</div>`}
    ${e.wrap(l`<div class="ts-no-alpha ts-custom" ?hidden=${!p} @input=${fo} @change=${fo}>${Z(Br,e.custom.shown,e.custom.pick)}</div>`)}`}var we="In the page switcher",ns="Switcher label (optional)",is="Defaults to the page name",os=["switcherIcon","switcherColor","switcherText","switcherDisplayMode","hideFromSwitcher"],sn="switcher-settings",yo=`${sn}:resetDot`;function bo(e){return to(e,os,t=>{let n=X(t);return[n.switcherIcon,n.switcherColor,n.switcherText,n.switcherDisplayMode??"text",n.hideFromSwitcher]})}function xo(e){let t=X(e);return t.hideFromSwitcher?"Hidden":t.switcherText??(t.switcherDisplayMode==="icon"?"Icon":"Shown")}function an(e,t){return`${sn}:typed:${e.pageId.toUpperCase()}:${t}`}function on(e,t){let n=e.uiState.get(an(e,t));return typeof n=="string"?n:void 0}function rs(){if(typeof document>"u")return null;let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e}function So(e){let t=rs(),n=typeof HTMLElement<"u"&&t instanceof HTMLElement?t.closest("[data-sw-field]")?.dataset.swField:void 0;for(let i of[...e.uiState.keys()])i.startsWith(`${sn}:typed:`)&&(n===void 0||i!==an(e,n))&&e.uiState.delete(i)}function N(e,t,n=!1){let i=e.uiState.delete(yo);e.busy||e.edit(t,n&&!i?{typing:!0}:void 0)}function rn(e,t,n){let i=an(e,t),o=a=>typeof HTMLInputElement<"u"&&a instanceof HTMLInputElement&&a.type==="text"&&!a.closest(".alpha");return l`<div class="ts-typing" data-sw-field=${t}
    @input=${{capture:!0,handleEvent:a=>{o(a.target)&&e.uiState.set(i,a.target.value)}}}
    @click=${{capture:!0,handleEvent:a=>{!(a.target instanceof Element)||a.target.closest(".reset-dot")===null||(e.endCoalesce(),e.uiState.set(yo,!0))}}}
    @change=${a=>{let c=a.target;typeof HTMLInputElement>"u"||!(c instanceof HTMLInputElement)||(c.type==="color"&&e.endCoalesce(),c.type==="checkbox"&&(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate()))}}
    @focusout=${a=>{!o(a.target)||a.relatedTarget instanceof Node&&a.currentTarget.contains(a.relatedTarget)||(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate())}}>${n}</div>`}function To(e){So(e);let t=X(e.page),n=t.switcherDisplayMode??"text",i=Kt.map(s=>[s,s==="icon"?"Icon":"Name"]),o=Ke(e),r=t.hideFromSwitcher;return l`
    ${R("Hidden",t.hideFromSwitcher,s=>N(e,a=>Yt(a,e.pageId,s)),!1)}
    ${t.hideFromSwitcher?l`<div class="hint ts-under">The page stays on the ${o}. Only the switcher leaves it out.</div>`:h}
    ${r?h:$("Show as",i.some(([s])=>s===n)?n:"text",i,s=>N(e,a=>Jt(a,e.pageId,s)))}
    ${vo(e)}`}function vo(e){let t=e.page,n=X(t),i=n.switcherDisplayMode??"text",o=typeof t.name=="string"?t.name:"",r=p=>N(e,f=>jt(f,e.pageId,p)),s=(p,f=!1)=>N(e,m=>Xi(m,e.pageId,p),f),a=Ke(e),c=eo(t),d=n.hideFromSwitcher,u=i==="icon";return l`
    ${rn(e,"switcherText",xi(ns,on(e,"switcherText")??n.switcherText??"",p=>N(e,f=>Qi(f,e.pageId,p),!0),{placeholder:o}))}
    <div class="hint keep ts-under">${is}</div>
    ${d?h:l`${u?l`<div class="ts-chips" role="group" aria-label="Switcher icon">
      <button type="button" class="pe-chip ${n.switcherIcon===void 0?"on":""}" aria-pressed=${n.switcherIcon===void 0?"true":"false"}
        title=${`The ${a} picks one from the page's first tile`} @click=${()=>N(e,p=>jt(p,e.pageId,""))}>Automatic icon</button>
    </div>
    ${rn(e,"switcherIcon",Fe({icons:e.icons,symbols:e.symbols,device:Ri(e),platform:e.platform},on(e,"switcherIcon")??n.switcherIcon??"",r,"sw:switcher-icon",{emptyText:`Picked by the ${a}`,tint:n.switcherColor}))}`:h}
    ${wo({label:"Color",color:n.switcherColor,swatches:Cn(c,!1),swatchesLabel:`Color: ${An(c)} colors`,pickSwatch:p=>s(p),default:{title:`The ${a} picks a color for each page`,on:n.switcherColor===void 0,pick:()=>s(void 0)},custom:{shown:on(e,"switcherColor")??Xt(n.switcherColor),pick:p=>{p!==void 0&&s(p,!0)}},wrap:p=>rn(e,"switcherColor",p)})}
    <div class="hint ts-under">Left empty, the ${a} picks the ${u?"icon and color":"color"} itself.</div>`}`}function rl(e,t,n){So(e);let i=e.page,o=X(i),r=o.switcherDisplayMode??"text",s=o.hideFromSwitcher,a=typeof i.name=="string"?i.name:"",c=Xt(o.switcherColor),d=Ke(e);return l`<div class="sw-line" role="group" aria-label=${we}>
    <span class="sw-line-l">In the switcher</span>
    ${s?l`<span class="sw-line-off">Left out. The page stays on the ${d}.</span>`:l`
      <div class="seg sw-line-seg" role="radiogroup" aria-label="Show as">
        ${Kt.map(u=>l`<button type="button" role="radio" class=${u===r?"on":""} aria-checked=${u===r?"true":"false"}
          ?disabled=${e.busy} @click=${()=>{u!==r&&N(e,p=>Jt(p,e.pageId,u))}}>${u==="icon"?"Icon":"Name"}</button>`)}
      </div>
      <button type="button" class="sw-line-more ${t?"on":""}" aria-expanded=${t?"true":"false"} title="Its label, icon and color" @click=${n}>
        <i class=${c===void 0?"auto":""} style=${c===void 0?"":`background:${c}`} aria-hidden="true"></i>
        <span>${o.switcherText??a}</span>
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>`}
    <label class="pe-switch sw-line-hide" title="Leave the page out of the page switcher"><span>Hidden</span>
      <input type="checkbox" role="switch" .checked=${s} ?disabled=${e.busy}
        @change=${u=>N(e,p=>Yt(p,e.pageId,u.target.checked))} /></label>
  </div>
  ${t&&!s?l`<fieldset class="ts-body pe-switcher sw-line-x" ?disabled=${e.busy} aria-label=${we}>${vo(e)}</fieldset>`:h}`}function ye(e){return typeof e=="string"&&e.trim()!==""?e:void 0}function ss(e){let t={},n=ye(e.defaultAssistAgentId);n!==void 0&&(t.defaultAssistAgentId=n);let i=Array.isArray(e.defaultSpeakers)?e.defaultSpeakers.filter(r=>ye(r)!==void 0):[];i.length>0&&(t.defaultSpeakers=i);let o=ye(e.defaultTTSEngine);return o!==void 0&&(t.defaultTTSEngine=o),t}function cl(e){return e!==void 0&&e.revision>0&&ce(e.document)?e.document:void 0}function ll(e,t){return e!==void 0?ss(e):t?.voice}function dl(e){return(e!==void 0&&Array.isArray(e.phrases)?e.phrases:[]).filter(ce).filter(n=>typeof n.id=="string"&&n.id!=="").map(n=>({id:n.id,name:ye(n.label)?.trim()??ye(n.message)?.trim()??"New phrase"}))}var ko="Set the voice defaults in Voice";function Po(e,t,n,i,o,r,s=""){return l`<div class="mi-look">
    <div class="mi-look-title">${bi(e,t,n,c=>r(c),c=>i.find(([d])=>d===c)?.[1]??c)}</div>
    <div class="mi-pics ${s}" role="group" aria-label=${e} style=${`--n:${i.length}`}>
      ${i.map(([c,d])=>{let u=c===t;return l`<button type="button" class="mi-pic ${u?"on":""}" aria-pressed=${u?"true":"false"} aria-label=${`${e}: ${d}`}
          @click=${()=>{c!==t&&r(c)}}>${o(c)}<span class="mi-pic-name">${d}</span></button>`})}
    </div>
  </div>`}function it(e,t,n,i,o){return l`<div class="mi-switch">${R(e,t,n,i)}<div class="hint mi-switch-hint">${o}</div></div>`}function as(e){return l`<div class="mi-wrap">${e}</div>`}function xe(e,t){return He(e).find(n=>n.key===t)}function cn(e,t){return typeof e=="number"&&typeof t=="number"?Math.abs(e-t)<1e-9:typeof e=="string"&&typeof t=="string"?e.toUpperCase()===t.toUpperCase():e===t}function Se(e,t,n){return He(t).some(i=>n.includes(i.key)&&Oe(e,t,i)&&!cn(K(e,t,i),i.default))}function be(e,t,n){let i=xe(t,n);if(i===void 0)return;let o=`style:${t}:${n}`;return{field:i,value:K(e.document,t,i),set:(r,s=!1)=>e.edit(a=>oi(a,t,n,r),s?o:void 0)}}function ln(e){return typeof e.value=="number"?e.value:Number(e.field.default)}function ot(e,t){return t===void 0?h:he(e,ln(t),n=>t.set(n,!0),{min:t.field.min??0,max:t.field.max??1,step:t.field.step??.01,def:Number(t.field.default)})}function $o(e,t,n,i){if(t===void 0)return h;let o=t.value===!0?"on":"off",r=t.field.default===!0?"on":"off";return Po(e,o,r,[["off",n[0]],["on",n[1]]],s=>i(s==="on"),s=>t.set(s==="on"))}var cs=["showIconBubble","backgroundDim","showNeonOutline","showContextLabel","glowIntensity"],Wo=["entranceStyle","beamStyle","beamColor","beamIntensity","showFingerShadow"],Mo=[[.4,"Light"],[.65,"Medium"],[1,"Full"]];function ls(e){return l`<span class="mi-well mi-backdrop ${e?"glass":""}" aria-hidden="true">
    <span class="mi-tiles"><i></i><i></i><i></i><i></i></span><span class="mi-veil"></span>
    <span class="mi-ring"><i></i><i></i><i></i></span>
  </span>`}function ds(e){return l`<span class="mi-well mi-buttons ${e?"neon":""}" aria-hidden="true"><i></i><i></i><i></i></span>`}function us(e){if(e===void 0)return h;let t=ln(e),n=(e.field.presets??Mo.map(([o,r])=>({value:o,label:r}))).map(o=>[String(o.value),Mo.find(([r])=>cn(r,o.value))?.[1]??o.label]),i=n.find(([o])=>cn(Number(o),t))?.[0]??"";return l`${$("How dark",i,n,o=>e.set(Number(o)),{def:String(e.field.default)})}
    ${ot("Exact",e)}`}function Ao(e,t={}){let n=i=>be(e,"quickAction",i);return l`
    ${$o("Behind the ring",n("showIconBubble"),["Solid","Glass"],ls)}
    ${us(n("backgroundDim"))}
    ${$o("Buttons",n("showNeonOutline"),["Plain","Neon"],ds)}
    ${t.names===!1?h:dn(e)}
    ${ot("Glow",n("glowIntensity"))}`}var Co=cs.filter(e=>e!=="showContextLabel"),Eo=["showContextLabel"];function dn(e){let t=be(e,"quickAction","showContextLabel");return t===void 0?h:it("Names under the buttons",t.value===!0,n=>t.set(n),t.field.default===!0,"Each slot's name shows under its button.")}function Lo(e){let t=xe("quickAction","showContextLabel");return t===void 0?"":K(e,"quickAction",t)===!0?"Shown under buttons":"Hidden under buttons"}function Ho(e){let t=n=>{let i=xe("quickAction",n);return i===void 0?void 0:K(e,"quickAction",i)};return`${t("showIconBubble")===!0?"Glass":"Solid"}, ${t("showNeonOutline")===!0?"Neon":"Plain"} buttons`}function ps(){let e=G("BeamStyle");return[...e.filter(([t])=>t==="none"),...e.filter(([t])=>t!=="none")]}function hs(e){let t=A``;switch(e){case"sectorWedge":t=A`<path class="b soft" d="M9 14 L33 5 A10 10 0 0 1 33 23 Z" />`;break;case"auroraWash":t=A`<path class="b faint" d="M9 14 C17 4 25 4 33 14 C25 24 17 24 9 14 Z" /><path class="b soft" d="M9 14 C18 9 25 9 33 14 C25 19 18 19 9 14 Z" />`;break;case"radiantBloom":t=A`<circle class="b faint" cx="33" cy="14" r="9" /><circle class="b soft" cx="33" cy="14" r="6" /><path class="l" d="M9 14 H27" />`;break;case"ripplePulse":t=A`<circle class="r" cx="33" cy="14" r="6" /><circle class="r faint" cx="33" cy="14" r="9.5" /><path class="l dash" d="M9 14 H26" />`;break;case"wakeWave":t=A`<path class="l" d="M9 14 Q13 8 17 14 T25 14 T33 14" /><path class="l faint" d="M9 17 Q13 11 17 17 T25 17 T33 17" />`;break}return l`<span class="mi-well mi-beam" aria-hidden="true"><svg viewBox="0 0 42 28" width="42" height="28">
    ${t}<circle class="dot" cx="9" cy="14" r="2.6" /><circle class="dot" cx="33" cy="14" r="3.4" />
  </svg></span>`}function fs(e,t){if(t===void 0||!Oe(e.document,"quickAction",t.field))return h;let n=typeof t.value=="string"?t.value:String(t.field.default),i=t.field.swatches;return l`<div class="ts-no-alpha">${Z("Beam color",n,o=>{o!==void 0&&t.set(o,!0)},!1,String(t.field.default))}</div>
    ${i===void 0?h:l`<div class="ts-swatch-row"><div class="ts-swatches" role="group" aria-label="Beam color">
      ${i.map(o=>{let r=o.toUpperCase()===n.toUpperCase();return l`<button type="button" class="ts-swatch ${r?"on":""}" aria-pressed=${r?"true":"false"} title=${o} aria-label=${o}
          style=${`--sw:${o}`} @click=${()=>t.set(o)}></button>`})}</div></div>`}`}function Oo(e){let t=s=>be(e,"quickAction",s),n=t("entranceStyle"),i=t("beamStyle"),o=t("beamIntensity"),r=t("showFingerShadow");return l`
    ${n===void 0?h:as($("Opening",String(n.value),G("EntranceStyle"),s=>n.set(s),{def:String(n.field.default)}))}
    ${i===void 0?h:Po("Beam from your finger to the slot",String(i.value),String(i.field.default),ps(),hs,s=>i.set(s),"beams")}
    ${fs(e,t("beamColor"))}
    ${o===void 0||!Oe(e.document,"quickAction",o.field)?h:ot("Beam strength",o)}
    ${r===void 0?h:it("Finger shadow",r.value===!0,s=>r.set(s),r.field.default===!0,"A soft dark spot where your finger rests.")}`}function Io(e){let t=s=>{let a=xe("quickAction",s);return a===void 0?"":String(K(e,"quickAction",a))},n=(s,a)=>G(s).find(([c])=>c===a)?.[1]??a,i=t("beamStyle"),o=t("entranceStyle");return`${o==="none"?"No opening motion":`Opening ${n("EntranceStyle",o).toLowerCase()}`}, ${i==="none"?"no beam":`${n("BeamStyle",i).toLowerCase()} beam`}`}var _o=["glowIntensity","selectedScale"];function te(e){return Math.round(e*1e3)/10}function No(e){let t=be(e,"pageSwitcher","glowIntensity"),n=be(e,"pageSwitcher","selectedScale");return l`${ot("Glow",t)}
    ${n===void 0?h:he("Picked page size",te(ln(n)),i=>n.set(Math.round(i*100)/1e4,!0),{min:te(n.field.min??1),max:te(n.field.max??1.5),step:te(n.field.step??.05),def:te(Number(n.field.default)),unit:"%",format:i=>`${Math.round(i)}%`})}`}function Do(e){let t=xe("pageSwitcher","selectedScale"),n=t===void 0?void 0:K(e,"pageSwitcher",t);return typeof n=="number"?`Picked page ${Math.round(te(n))}%`:""}function nt(e,t,n,i){return e.render(t,n,i)??l`<span class="mi-glyph-dot" style=${`background:${i}`}></span>`}var Vo=["light","switch","lock","cover","climate","media_player"],ms={media_player:"Media player"};function Fo(e,t,n,i,o){let r=n.some(a=>a.domain===t),s=r?[["","Pick another type"],...i]:[...i];return l`<div class="mi-pics mi-types" role="group" aria-label="Types">
      ${n.map(a=>{let c=a.domain===t,d=ms[a.domain]??a.label;return l`<button type="button" class="mi-pic mi-type ${c?"on":""}" aria-pressed=${c?"true":"false"} data-type=${a.domain}
          @click=${()=>{c||o(a.domain)}}><span class="mi-icon-well" aria-hidden="true">${nt(e,a.icon,16,a.color)}</span><span class="mi-pic-name">${d}</span></button>`})}
    </div>
    ${I("More types",r?"":t,s,a=>{a!==""&&a!==t&&o(a)},{snapBack:!0})}`}function Bo(e,t,n,i){return l`<div class="mi-acts">${n.map(o=>l`<div class="mi-act-group" role="group" aria-label=${o.heading}>
    <div class="mi-act-h">${o.heading}</div>
    <div class="mi-act-grid">${o.tiles.map(r=>{let s=r.raw===t,a=!s&&r.why!==void 0;return l`<button type="button" class="mi-act ${s?"on":""}" aria-pressed=${s?"true":"false"} ?disabled=${a} data-action=${r.raw}
        title=${r.why??h} @click=${()=>{s||i(r.raw)}}>
        <span class="mi-icon-well" aria-hidden="true">${nt(e,r.icon,14,r.color)}</span>
        <span class="mi-act-t"><span class="mi-act-name">${r.label}</span>
          ${r.why===void 0||s?h:l`<small class="mi-act-why">${r.why}</small>`}</span>
      </button>`})}</div>
  </div>`)}</div>`}var gs=[["topLeft","topCenter","topRight"],["leftCenter",null,"rightCenter"],["bottomLeft","bottomCenter","bottomRight"]];function Ro(e){return e.here?e.holder===void 0?`${e.label}, here now`:`${e.label}, here now, shared with ${e.holder.name}`:e.holder===void 0?`${e.label}, move here`:`${e.label}, swap with ${e.holder.name}`}function Uo(e,t,n,i){let o=new Map(n.map(s=>[s.position,s])),r=s=>{if(s===null)return l`<span class="mi-where-finger" aria-hidden="true"><i></i></span>`;let a=o.get(s);if(a===void 0)return l`<span class="mi-where-cell" aria-hidden="true"></span>`;let c=a.here?"here":a.holder===void 0?"free":"held",d=a.here?nt(e,t.icon,14,t.color):a.holder===void 0?C("plus"):nt(e,a.holder.icon,13,a.holder.color);return l`<button type="button" class="mi-where-cell ${c}" data-place=${s} aria-label=${Ro(a)} title=${Ro(a)}
      aria-current=${a.here?"true":"false"} style=${a.here?`--c:${t.color}`:h}
      @click=${()=>{a.here||i(s)}}>${d}</button>`};return l`<div class="mi-where">
    <div class="mi-where-ring" role="group" aria-label="Place on the ring">${gs.map(s=>s.map(r))}</div>
    <p class="hint mi-where-note">Click a place to move it there. A place that holds another slot swaps with it.</p>
  </div>`}var gl=Re`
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
`;var D=qe.routing;function un(e){return D.actions.find(t=>t.action===e)}function q(e){return un(e)?.keys??[]}function W(e){return Object.hasOwn(D.keys,e)?D.keys[e]:void 0}function ie(e){return ce(e.voiceConfig)?e.voiceConfig:{}}function ws(e,t){let n=D.legacy[`${e}.${t}`];return n===void 0?t:/reads as (\w+)/.exec(n)?.[1]??t}function V(e,t){let n=W(t);if(n===void 0)return;let i=Object.hasOwn(e,t)?e[t]:void 0;switch(n.type){case"enum":{let o=D.enums[n.enum??""]??[];return typeof i=="string"&&o.includes(i)?ws(t,i):n.default}case"bool":return typeof i=="boolean"?i:n.default;case"int":{if(typeof i!="number"||!Number.isFinite(i))return n.default;let[o,r]=n.clamp??[-1/0,1/0];return Math.min(r,Math.max(o,Math.round(i)))}case"entity":return typeof i=="string"?i.trim():n.default;case"array":return Array.isArray(i)?i.filter(o=>typeof o=="string"):n.default}}function jo(e,t){let n=W(t)?.shownWhen;if(n===void 0)return!0;let i=/^(\w+) is (not )?(.+)$/.exec(n.trim());if(i===null)return!0;let o=V(e,i[1]),r=i[3].split(/\s+or\s+/).map(a=>a.trim()),s=typeof o=="string"&&r.includes(o);return i[2]===void 0?s:!s}function rt(e,t){let n=W(t);if(n?.type!=="enum")return[];let i=D.labels[n.enum??""]??{},o=D.offered[t]??D.enums[n.enum??""]??[],r=V(e,t);return(typeof r=="string"&&!o.includes(r)?[r,...o]:o).map(a=>[a,i[a]??a])}function Jo(e){return W(e)?.label??ys[e]??e}var ys={assistAutoSendOnPause:"Send When I Pause",broadcastImmediateListen:"Start Listening Immediately"};function pn(e,t,n){let i=W(t);if(i===void 0)return e;let o;switch(i.type){case"enum":if(typeof n!="string"||!rt(e,t).some(([s])=>s===n))return e;o=n;break;case"bool":if(typeof n!="boolean")return e;o=n;break;case"int":{if(typeof n!="number"||!Number.isFinite(n))return e;let[s,a]=i.clamp??[-1/0,1/0];o=Math.min(a,Math.max(s,Math.round(n)));break}case"entity":{if(n!==void 0&&typeof n!="string")return e;let s=(n??"").trim();if(s==="")return qt(e,t);o=s;break}case"array":{if(!Array.isArray(n)||!n.every(a=>typeof a=="string"))return e;let s=[...new Set(n.map(a=>a.trim()).filter(a=>a!==""))];if(s.length===0)return qt(e,t);o=s;break}}return(Object.hasOwn(e,t)?ht(e[t],o):ht(V(e,t),o))?e:ze(e,t,o)}function Yo(e,t,n,i){let o=V(e,t),r=Array.isArray(o)?o:[];return i===r.includes(n)?e:pn(e,t,i?[...r,n]:r.filter(s=>s!==n))}function bs(e,t){switch(e.fallsBackTo){case"defaultAssistAgentId":return t?.agent;case"defaultTTSEngine":return t?.engine;case"defaultSpeakers":return t?.speakers;default:return}}function xs(e,t){let n=W(t);if(n?.fallsBackTo===void 0)return!1;let i=n.fallsBackWhen;if(i===void 0)return!0;let o=t.startsWith("assist")?"assistReplyOutputMode":t.startsWith("speakMessage")?"speakMessageOutputMode":"broadcastTargetMode",r=V(e,o);return typeof r=="string"&&i.includes(r)}function hn(e,t,n,i){let o=W(t);if(o===void 0)return"None";if(!xs(e,t))return o.type==="array"?"None":"Not set";if(n===void 0)return"Default";let r=bs(o,n);return typeof r=="string"&&r.trim()!==""?`Default (${i(r.trim())})`:Array.isArray(r)&&r.length>0?`Default (${r.map(i).join(", ")})`:o.fallsBackTo==="defaultAssistAgentId"?"Default (Home Assistant default)":"Default (Not set)"}function Ko(e){return Array.isArray(e)?e.filter(t=>typeof t=="string"):[]}function ne(e,t){let n=t.toUpperCase();return e.some(i=>i.toUpperCase()===n)}function st(e,t,n){let i=Ko(t),o=Ko(n);return e.filter(r=>!ne(i,r)&&(o.length===0||ne(o,r)))}function Ss(e,t){return{hiddenPhraseIds:e.filter(n=>!ne(t,n)),knownPhraseIds:e.slice()}}function qo(e,t,n,i){if(!ne(t,n))return e;let o=st(t,e.hiddenPhraseIds,e.knownPhraseIds);if(ne(o,n)===i)return e;let r=i?t.filter(a=>ne(o,a)||a.toUpperCase()===n.toUpperCase()):o.filter(a=>a.toUpperCase()!==n.toUpperCase()),s=Ss(t,r);return ze(ze(e,"hiddenPhraseIds",s.hiddenPhraseIds),"knownPhraseIds",s.knownPhraseIds)}function zo(e){if(e!==void 0)return{agent:e.defaultAssistAgentId,engine:e.defaultTTSEngine,speakers:e.defaultSpeakers??[]}}function Ts(e,t,n,i,o){return Ce(e,t,n,r=>{if(!q(x(r)).includes(i))return r;let s=ie(r),a=pn(s,i,o);return a===s?r:ft(r,"voiceConfig",a)})}function vs(e,t,n,i,o,r){return Ce(e,t,n,s=>{if(!q(x(s)).includes(i))return s;let a=ie(s),c=Yo(a,i,o,r);return c===a?s:ft(s,"voiceConfig",c)})}function ks(e,t,n,i,o,r){return Ce(e,t,n,s=>x(s)==="ttsMenu"?qo(s,i,o,r):s)}function Go(e){return Object.keys(ie(e)).some(t=>q(x(e)).includes(t))}function Zo(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function $s(e,t,n,i){let o=_i(e.hass.states),r=Vt(o,n),s=a=>R(a.missing?`${a.entityId} (not found)`:a.name,n.includes(a.entityId),c=>i(a.entityId,c));return l`<div class="me-sub-h">${t}</div>
    <div class="me-voice-list" role="group" aria-label=${t}>
      ${r.length===0?l`<div class="hint">No media players in Home Assistant.</div>`:r.map(s)}
    </div>`}function Ms(e,t,n,i){let o=W(n),r=zo(e.voice?.defaults),s=o?.domain==="conversation"?Oi(e.hass.states):Ii(e.hass.states,Object.keys(e.hass.services?.tts??{}),void 0),a=Vt(s,i===""?[]:[i]);return[["",hn(t,n,r,d=>a.find(u=>u.entityId===d&&!u.missing)?.name??Zo(e.hass,d))],...a.map(d=>[d.entityId,d.missing?`${d.entityId} (not found)`:d.name])]}function Rs(e,t,n,i,o){let r=W(o);if(r===void 0||!jo(i,o))return h;let s=Jo(o),a=V(i,o),c=(d,u)=>e.edit(p=>Ts(p,t,n,o,d),u);switch(r.type){case"enum":return I(s,String(a),rt(i,o),d=>c(d),{snapBack:!0,def:String(r.default)});case"bool":return R(s,a===!0,d=>c(d),r.default);case"int":{let d=typeof a=="number"?a:Number(r.default),u=qe.volume,[p,f]=r.clamp??[u.min,u.max];return l`${he(s,d,m=>c(m,`slot:${n}:${o}`),{min:p,max:f,step:u.step,def:Number(r.default),format:m=>`${Math.round(m)}${u.unit}`})}
        <div class="ts-after">${u.presets.map(m=>l`<button type="button" class="pe-chip ${m.value===d?"on":""}"
          aria-pressed=${m.value===d?"true":"false"} @click=${()=>c(m.value)}>${m.label} ${m.value}%</button>`)}</div>`}case"entity":{let d=typeof a=="string"?a:"";return I(s,d,Ms(e,i,o,d),u=>c(u===""?void 0:u),{snapBack:!0})}case"array":{let d=Array.isArray(a)?a:[],u=zo(e.voice?.defaults),p=r.whenBlank!==void 0?`None picked: ${r.whenBlank}.`:r.fallsBackTo!==void 0?`None picked: ${hn(i,o,u,f=>Zo(e.hass,f))}.`:"None picked.";return l`${$s(e,s,d,(f,m)=>e.edit(w=>vs(w,t,n,o,f,m)))}
        <div class="hint ${d.length===0&&r.fallsBackTo===void 0&&r.whenBlank===void 0?"warn":""}">${d.length===0?p:`${d.length} picked.`}</div>`}}}function Ps(e,t,n){let i=typeof n.id=="string"?n.id:"",o=ie(n),r=q(x(n));return l`${e.voice?.defaults===void 0?l`<div class="hint">${ko}.</div>`:h}
    ${r.map(s=>Rs(e,t,i,o,s))}`}function Ws(e,t,n){let i=typeof n.id=="string"?n.id:"",o=e.voice?.phrases;if(o===void 0)return l`<div class="hint">No voice settings saved for this watch yet. Save them once in Voice to pick the phrases this slot shows.</div>`;if(o.length===0)return l`<div class="hint">No phrases yet. Add them in Voice.</div>`;let r=o.map(u=>u.id),s=st(r,n.hiddenPhraseIds,n.knownPhraseIds),a=Array.isArray(n.knownPhraseIds)?n.knownPhraseIds.filter(u=>typeof u=="string"):[],c=a.length>0&&r.some(u=>!a.some(p=>p.toUpperCase()===u.toUpperCase())),d=u=>s.some(p=>p.toUpperCase()===u.toUpperCase());return l`<div class="me-sub-h">${un("ttsMenu")?.slotLabel??"Phrase List"}</div>
    <div class="me-voice-list" role="group" aria-label="Phrases this slot shows">
      ${o.map(u=>R(u.name,d(u.id),p=>e.edit(f=>ks(f,t,i,r,u.id,p))))}
    </div>
    <div class="hint">${s.length===0?"No phrase shows: the list on the watch is empty.":`${s.length} of ${o.length} show on the watch.`}</div>
    ${c?l`<div class="hint">A phrase added after this slot's list was set stays hidden here until it is ticked.</div>`:h}`}function fn(e,t,n){let i=x(n);if(i==="ttsMenu")return Ws(e,t,n);if(q(i).length>0)return Ps(e,t,n)}function Xo(e,t){let n=x(t);if(n==="ttsMenu"){let s=e.voice?.phrases;return s===void 0?"":`${st(s.map(c=>c.id),t.hiddenPhraseIds,t.knownPhraseIds).length} of ${s.length} phrases`}let i=ie(t),o=q(n)[0];if(o===void 0)return"";let r=V(i,o);return rt(i,o).find(([s])=>s===r)?.[1]??""}var nr=[["anywhere","Anywhere menu"],["entity","Entity quick menu"],["switcher","Page switcher"]];function Yl(e){return e==="entity"?["entity"]:["anywhere","switcher"]}var ir="Each page's icon, color and name are set here: pick a page in the Pages card.",As="Pick a page in the Pages card to set how it shows here.",Cs={anywhere:"Opens on any screen. Your shortcuts for the whole watch.",entity:"Opens over a tile. Controls for that kind of thing.",switcher:"Jumps to another page. Set how each page shows."},Es={anywhere:"Opens on any screen. Each place around the ring holds one slot.",entity:"Opens over a tile. Each type of entity has its own menu, and an entity can have a menu of its own.",switcher:ir},Ls="Click a slot or its label to edit it. Click anywhere else for the menu's look.",or=.36,rr=44,sr=22;function ql(e,t){let n=Math.min(e.width,e.height),i=o=>Math.round(o*1e4)/1e4;return{x:i(.5+(t.x-.5)*n/e.width),y:i(.5+(t.y-.5)*n/e.height)}}function Hs(e,t,n=or){let i=(270-e*360/Math.max(1,t))*Math.PI/180,o=r=>Math.round(r*1e4)/1e4;return{x:o(.5+n*Math.cos(i)),y:o(.5+n*Math.sin(i))}}var ar="wrist-assistant-panel.menus.zoom.v1";function zl(e=Ht()){try{let t=e?.getItem(ar);if(t==null||t==="")return;let n=Number(t);return Pi.includes(n)?n:void 0}catch{return}}function Gl(e,t=Ht()){try{t?.setItem(ar,e===void 0?"":String(e))}catch{}}var Os="#26a69a",Is=b.complication;function Te(e,t,n){return`${e} ${e===1?t:n}`}function oe(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function cr(e,t){return{entityId:t,displayName:t===""?"":oe(e,t),domain:Ae(t)}}function _s(e,t,n,i){return e.icons.render(t,n,i)??l`<span class="me-glyph-dot" style=${`background:${i}`}></span>`}function se(e){return U(x(e))===void 0?{icon:de.unknownActionIcon,color:de.unknownActionColor}:{icon:typeof e.icon=="string"&&e.icon!==""?e.icon:"circle",color:typeof e.color=="string"?e.color:"#FFFFFF"}}function lr(e){let t=x(e);if(t==="triggerEntity"){let i=ue(e).entityId;return gt(Ae(typeof i=="string"?i:""))}let n=U(t);return n===void 0?void 0:{icon:n.icon,color:n.color}}function M(e,t){return e.toUpperCase()===t.toUpperCase()}function Ns(e,t){return e.toUpperCase()===t.toUpperCase()}function Ds(e,t){let n=x(t),i=ue(t),o=U(n);for(let r of o?.payload??[]){let s=i[r.key];if(!(typeof s!="string"||s==="")){if(r.type==="entity")return oe(e.hass,s);if(r.target==="page")return e.targets.pages.find(a=>M(a.id,s))?.name??"A page not in the pages";if(r.target==="statusPage")return e.targets.statusPages.find(a=>M(a.id,s))?.name??"A status page";if(r.target==="httpAction")return e.targets.httpActions.find(a=>M(a.id,s))?.name??"An HTTP action";if(r.target==="ttsPhrase"){let a=e.targets.phrases;return a?.find(c=>M(c.id,s))?.name??(a===void 0?"A phrase":"A phrase that is gone")}}}}function wn(e,t){return Ds(e,t)??We(x(t))}function re(e){return pe(e)?.label??e}var dr="me:menu",ur="me:er:mode",pr="me:er:domain",gn="me:er:entity",mn="me:er:add";function H(e){let t=e.uiState.get(dr);return t==="entity"||t==="switcher"?t:"anywhere"}function hr(e,t){t!==H(e)&&e.uiState.delete(ve),e.uiState.set(dr,t),e.requestUpdate()}function Zl(e,t){for(let n of[...e.uiState.keys()])n.startsWith(br)&&e.uiState.delete(n);e.uiState.delete(ve),hr(e,t)}var ve="me:sw:page";function fr(e){return e.switcherRows??e.switcherPages.map(t=>({...t,hidden:!1}))}function ke(e){if(H(e)!=="switcher")return;let t=e.uiState.get(ve);if(typeof t=="string")return fr(e).find(n=>M(n.id,t))}function yn(e,t){t===void 0?e.uiState.delete(ve):e.uiState.set(ve,t),e.requestUpdate()}function mr(e){let t=ke(e);return t===void 0?void 0:e.switcherSettings?.(t.id)}function Vs(e){return nr.find(([t])=>t===e)?.[1]??e}function gr(e){return e.uiState.get(ur)==="entity"?"entity":"domain"}function wr(e){let t=e.uiState.get(pr);return typeof t=="string"&&pe(t)!==void 0?t:"light"}function yr(e){let t=kt(e.document),n=e.uiState.get(gn);return typeof n=="string"&&t.includes(n)?n:t[0]}function $e(e){switch(H(e)){case"anywhere":return z;case"entity":return at(e);case"switcher":return}}function at(e){if(gr(e)==="domain")return{list:"domain",domain:wr(e)};let t=yr(e);return t===void 0?void 0:{list:"entity",entityId:t}}function Xl(e,t){return t.list==="anywhere"?"Anywhere menu":t.list==="domain"?`${re(t.domain)} menu`:`${oe(e.hass,t.entityId)} menu`}var br="me:sel:";function xr(e){return`${br}${Dn(e)}`}function bn(e,t){let n=e.uiState.get(xr(t));if(typeof n=="string")return O(e.document,t).find(i=>M(k(i),n))}function ct(e,t,n){e.uiState.set(xr(t),n),e.requestUpdate()}function Ql(e){if(ke(e)!==void 0)return yn(e,void 0),!0;let t=$e(e);return t===void 0||bn(e,t)===void 0?!1:(ct(e,t,void 0),!0)}function Fs(e,t,n){let i;e.edit(o=>{let r=jn(o,t,{...n===void 0?{}:{position:n},targets:e.targets});return i=r.id,r.document}),i!==void 0&&ct(e,t,i)}function Qo(e){let n=(i,o)=>Math.round((o+(i-.5)/or*8)*100)/100;return l`<span class="thumb me-ring-thumb" aria-hidden="true"><svg viewBox=${`0 0 ${rr} ${sr}`}>
    <circle cx="22" cy="11" r=${8} class="me-thumb-track"></circle>
    ${e.map(i=>A`<circle cx=${n(i.x,22)} cy=${n(i.y,11)} r="2.2" fill=${i.color}></circle>`)}
  </svg></span>`}function Bs(e,t){return t===void 0?[]:O(e.document,t).flatMap(n=>{if(n.isVisible===!1)return[];let i=Fn(typeof n.position=="string"?n.position:"");return i===void 0?[]:[{...i,color:se(n).color}]})}function Us(e,t){if(t==="switcher")return Te(e.switcherPages.length,"page","pages");let n=t==="anywhere"?z:at(e);return n===void 0?"none yet":Te(O(e.document,n).length,"slot","slots")}function Ks(e,t){if(t==="switcher"){let n=e.switcherPages;return Qo(n.map((i,o)=>({...Hs(o,n.length),color:i.color})))}return Qo(Bs(e,t==="anywhere"?z:at(e)))}var js="Round shortcut menus on your watch. Each opens with its own gesture. Pick one to see how it opens, then click its slots to choose what they do.",Js="Each kind is its own menu. A device keeps one of each.";function ed(e){let t=H(e);return l`<nav class="me-rail me-menus-card" aria-label="Menus" title=${js}>
    <div class="me-rail-list me-menu-list" role="list">
      ${nr.filter(([n])=>e.sections===void 0||e.sections.includes(n)).map(([n,i])=>{let o=n===t,r=()=>{o||hr(e,n)};return l`<div class="me-rail-row me-menu-row ${o?"on":""}" data-menu=${n} role="listitem" tabindex="0"
          aria-current=${o?"true":"false"} aria-label=${i} title=${Cs[n]} style=${`--h:${io[n]}`}
          @click=${r}
          @keydown=${s=>{s.target!==s.currentTarget||s.key!=="Enter"&&s.key!==" "||(s.preventDefault(),r())}}>
          <span class="me-rail-ic" aria-hidden="true">${C(oo[n])}</span>
          <span class="me-rail-t"><b>${i}</b><small class="me-menu-count">${Us(e,n)}</small></span>
          ${Ks(e,n)}
        </div>`})}
    </div>
    <p class="me-rail-note">${Js}</p>
  </nav>`}function Sr(e,t,n){return l`<span class="thumb me-thumb" style=${`--c:${n}`} aria-hidden="true"><span class="me-thumb-glyph">${_s(e,t,14,n)}</span></span>`}function er(e,t){return t===void 0||t.list==="anywhere"?"By entity: none has a menu of its own yet":t.list==="domain"?`${re(t.domain)} menu, by type`:`${oe(e.hass,t.entityId)}'s own menu`}function Ys(e){return e.hidden?"Not in the switcher":e.text===void 0?"Shown as its icon":e.text===e.name?"Shown by name":`Shown as ${e.text}`}function qs(e,t,n){let i=n!==void 0&&M(n.id,t.id),o=Ys(t),r=()=>yn(e,t.id);return l`<div class="layer me-page-row ${i?"hl":""} ${t.hidden?"dim":""}" data-page=${t.id} style=${`--k:${t.color}`}
    role="listitem" tabindex="0" aria-current=${i?"true":"false"} aria-label=${t.name}
    title=${`${t.name} \xB7 ${o}`}
    @click=${s=>{s.target instanceof Element&&s.target.closest("button")||r()}}
    @keydown=${s=>{s.target!==s.currentTarget||s.key!=="Enter"&&s.key!==" "||(s.preventDefault(),r())}}>
    <span class="grip" aria-hidden="true"></span>
    ${Sr(e,t.icon,t.color)}
    <span class="name"><b><span class="nm-t">${t.name}</span></b><small>${o}</small></span>
    <span class="right"><span class="badges">${t.hidden?l`<span class="badge">hidden</span>`:h}</span></span>
  </div>`}function zs(e){let t=fr(e),n=ke(e),i=t.filter(o=>o.hidden).length;return l`<section class="card lc me-slots-card" aria-label="Pages"
    style=${`--c: var(--wa-lc-layers, #4a7fe8); --thumb-w: ${rr}px; --thumb-h: ${sr}px`}>
    <div class="lc-head">
      <span class="swatch">${C("pages")}</span><span class="lc-title">Pages</span>
      <span class="lc-sub">${Te(t.length,"page","pages")}${i===0?"":`, ${i} hidden`}</span>
    </div>
    ${t.length===0?l`<div class="lc-note">No page shows in the switcher.</div>`:l`<div class="layers me-page-list" role="list">${t.map(o=>qs(e,o,n))}</div>`}
  </section>`}function td(e){return H(e)==="switcher"?zs(e):h}function nd(e){if(H(e)==="switcher")return[Te(e.switcherPages.length,"page","pages")];let t=$e(e);if(t===void 0)return[er(e,t)];let n=Te(O(e.document,t).length,"slot","slots");return t.list==="anywhere"?[n]:[er(e,t),n]}function id(e){return H(e)==="switcher"?ir:$e(e)===void 0?"Add an entity in the menu's settings to give it a menu of its own.":Ls}function Gs(e){let t=ke(e),n=mr(e);if(t!==void 0&&n!==void 0)return{context:`page:${t.id}`,specs:[Zs(e,n)]};let i=$e(e),o=i===void 0?void 0:bn(e,i);if(o!==void 0&&i!==void 0)return{context:`slot:${k(o)}`,specs:ha(e,i,o)};let r=H(e);return{context:`menu:${r}`,specs:ya(e,r)}}function od(e){let t=H(e),n=Vs(t),i=$e(e),o=i===void 0?void 0:bn(e,i),r=ke(e),s=mr(e),{context:a,specs:c}=Gs(e),d=c.filter(m=>m!==h&&m.body!==h).map(m=>m.key),u=d.some(m=>Rn(e.uiState,m)),p,f=h;if(r!==void 0&&s!==void 0)p=l`<div class="crumbs"><button class="root" title="The switcher's own style" @click=${()=>yn(e,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${Is}`}>Page</span><span class="nm" title=${r.name}>${r.name}</span></div>`;else if(o===void 0||i===void 0)p=l`<div class="crumbs"><span class="kchip" style=${`--k:${Os}`}>Menu</span><span class="nm" title=${Es[t]}>${n}</span></div>`,f=l`<p class="me-menu-note me-pick-note">${t==="switcher"?As:wa}</p>`;else{let m=wn(e,o),w=k(o);p=l`<div class="crumbs"><button class="root" title="Edit the menu" @click=${()=>ct(e,i,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${se(o).color}`}>Slot</span><span class="nm me-name" title=${`${m}. A slot is named by what it runs, else by its action.`}>${m}</span></div>`,f=l`<div class="me-acts">
      <button type="button" class="pe-btn pe-danger" ?disabled=${e.busy} title="Remove this slot from the menu"
        @click=${()=>e.edit(g=>Jn(g,i,w))}>${C("delete")}<span>Remove</span></button>
    </div>`}return l`<div class="insp-head me-insp-head">
      ${p}
      ${d.length<2?h:l`<button class="expand icon" title=${u?"Fold every section":"Open every section"} aria-label=${u?"Fold all":"Open all"}
        @click=${()=>{for(let m of d)e.uiState.set(m,!u);e.requestUpdate()}}>${C(u?"foldAll":"unfoldAll")}</button>`}
    </div>
    <div class="insp-body me-insp">${Wn(e.uiState,c,a,()=>e.requestUpdate(),"me-ff")}${f}</div>`}function Zs(e,t){let n=t.page;return{key:"mf:page",title:we,short:"Switcher",icon:"watch",hue:S.page,summary:xo(n),changed:bo(n),body:l`<fieldset class="ts-body me-body" ?disabled=${e.busy} aria-label=${we}>${To(t)}</fieldset>`}}var Xs={triggerMode:"Mode",confirmOnRelease:"Confirm on release",showBanner:"Show banner",bannerSeconds:"Banner seconds",openOnRelease:"Open on release",instanceSwitchBehavior:"Behavior",phraseId:"Phrase"};function Tr(e,t){return t.key==="entityId"?t.target==="httpAction"?"HTTP action":e==="runScene"?"Scene":e==="runScript"?"Script":"Entity":t.key==="pageId"?t.target==="statusPage"?"Status page":"Page":Xs[t.key]??t.key}var Qs={navigation:"Go around",quickAction:"Do something",information:"Show something",remote:"Remote control"};function ea(e,t){if(t==="entityControl"){let n=Vn(e)??"all";return n==="all"?"Any entity":re(n)}return Qs[t]??Ln(t)}function ta(e,t,n){let i=x(n),o=Kn(t),r=a=>{let c=U(a),d=c===void 0?{icon:de.unknownActionIcon,color:de.unknownActionColor}:c,u=a===i?void 0:Hn(a,e.targets);return{raw:a,label:We(a),icon:d.icon,color:d.color,...u===void 0?{}:{why:u}}};return[...o.some(a=>a.actions.includes(i))?[]:[{heading:"Now",tiles:[r(i)]}],...o.map(a=>({heading:ea(t,a.category),tiles:a.actions.map(r)}))]}function na(e){return e.needsSetup===!0?`${e.name} (needs setup)`:e.source==="iphone"?`${e.name} (on the iPhone)`:e.name}function tr(){return l`<button type="button" class="link" @click=${no}>Open HTTP actions</button>`}function ia(e,t,n){let i=t.find(o=>M(o.id,n));return i?.source==="home"&&i.needsSetup===!0?l`<div class="hint warn ts-under">Needs setup. ${tr()}</div>`:e.httpLibrary!==void 0&&t.length===0?l`<div class="hint ts-under">${Ue} ${tr()}</div>`:!e.catalogKnown&&e.httpLibrary!=="held"?l`<div class="hint ts-under">No HTTP actions to list yet.</div>`:h}function oa(e,t,n,i,o){let r=k(n),s=ue(n)[o.key],a=typeof s=="string"?s:"",c=o.target==="page"?e.targets.pages:o.target==="statusPage"?e.targets.statusPages:o.target==="ttsPhrase"?e.targets.phrases??[]:e.targets.httpActions,d=a===""||c.some(g=>M(g.id,a)),u=g=>e.edit(T=>St(T,t,r,o.key,g===""?void 0:g)),p=o.target==="statusPage"&&e.statusPagesKnown===!0,f=o.target==="httpAction"&&e.httpLibrary==="held"&&!e.catalogKnown,m=o.target==="page"?"A page that is gone":o.target==="ttsPhrase"?e.targets.phrases===void 0?"A phrase not listed here":"A phrase that is gone":p?`Not in this ${P(e.device??"watch")}'s status pages`:f?fe:Ti,w=g=>o.target==="httpAction"?na(g):g.name;return l`<label class="field"><span>${Tr(i,o)}</span>
    <select .value=${Mn(c.find(g=>M(g.id,a))?.id??a)} @change=${g=>u(g.target.value)}>
      ${o.required===!0?h:l`<option value="" ?selected=${a===""}>None</option>`}
      ${d?h:l`<option value=${a} selected>${m}</option>`}
      ${c.map(g=>l`<option value=${g.id} ?selected=${M(g.id,a)}>${w(g)}</option>`)}
    </select></label>
    ${o.target==="ttsPhrase"?e.device==="iphone"?l`<div class="hint ts-under">${ri()}</div>`:e.voice?.phrases===void 0?l`<div class="hint ts-under">No voice settings from this watch yet. Add phrases in Voice.</div>`:h:o.target==="statusPage"?p||e.catalogKnown?h:l`<div class="hint ts-under">${Tn("status pages",e.device??"watch")} Add them in Status pages.</div>`:o.target==="httpAction"?ia(e,e.targets.httpActions,a):h}`}function vr(e,t,n,i,o){let r=k(n),s=ue(n),a=(u,p)=>e.edit(f=>St(f,t,r,o.key,u),p),c=Tr(i,o),d=Tt(n,o);switch(o.type){case"entity":{let u=typeof s[o.key]=="string"?s[o.key]:"",p=i==="runScene"?"scene":i==="runScript"?"script":In();return l`<div class="ts-stack">${Ot({hass:e.hass},c,cr(e.hass,u),f=>a(f.entityId),`me:entity:${r}`,{domain:p,clearable:!1,needed:u===""})}</div>
        ${u===""?l`<div class="hint keep">Pick what it runs. A slot left without one is dropped when you save.</div>`:h}`}case"uuid":return oa(e,t,n,i,o);case"enum":{if(o.key==="triggerMode"){let f=Ae(typeof s.entityId=="string"?s.entityId:""),m=On(f),w=typeof d=="string"?d:m[0]??"",g=m.map(T=>[T,mt(T)]);return m.includes(w)||g.unshift([w,mt(w)]),I(c,w,g,T=>a(T),{snapBack:!0})}let u=G(o.enum),p=typeof d=="string"?d:String(o.default??"");return u.length<=4?$(c,p,u,f=>a(f)):I(c,p,u,f=>a(f),{snapBack:!0})}case"bool":return R(c,d===!0,u=>a(u),o.default);case"number":{if(o.key==="bannerSeconds"&&Tt(n,{key:"showBanner",type:"bool",default:!0})===!1)return h;let u=typeof s[o.key]=="number"?s[o.key]:void 0;return Si(c,u,p=>a(p,`slot:${r}:${o.key}`),{...o.min===void 0?{}:{min:o.min},...o.max===void 0?{}:{max:o.max},step:1,optional:!0,placeholder:typeof o.absentMeans=="number"?String(o.absentMeans):"",unit:"s",def:null})}}}function kr(e,t,n){if(!bt(t,n))return h;let i=k(n);return l`<div class="ts-stack">${$("Skip conditions",po(xt(n)),uo,o=>e.edit(r=>zn(r,t,i,ho(o))))}</div>
    <div class="hint ts-under">Skip runs the automation's actions without checking its conditions first. Default follows the tile, then ${Sn("automationTriggerSkipConditions",P(e.device??"watch"))}, which skips them unless it is turned off.</div>`}function ra(e){let t=Le(e);return t===void 0?"Every screen":t.length===0?"No entity under the finger":t.map(re).join(", ")}function sa(e,t){let n=k(t),i=Le(t),o=i===void 0,r=c=>e.edit(d=>ei(d,n,c)),s=Qn(),a=(i??[]).filter(c=>!vt(c));return l`<div class="mi-wrap">${$("Show on",o?"every":"some",[["every","Every screen"],["some","Only over some tiles"]],c=>r(c==="every"?void 0:s.slice(0,1)),{def:"every"})}</div>
    ${o?h:l`<div class="me-chips" role="group" aria-label="Entity types">
      ${[...s,...a].map(c=>{let d=i.includes(c),u=!vt(c);return l`<button type="button" class="pe-chip ${d?"on":""} ${u?"odd":""}" aria-pressed=${d?"true":"false"}
          title=${u?"Not reported by the watch":h}
          @click=${()=>r(d?i.filter(p=>p!==c):[...i,c])}>${re(c)}</button>`})}
    </div>
    ${a.length===0?h:l`<div class="hint warn">${a.map(re).join(", ")}: Not reported by the watch.</div>`}
    <div class="hint">The slot shows only while the finger is over an entity of these types. With none picked, it shows only where no entity is under the finger.</div>`}`}function aa(e,t){return bt(t,e)&&xt(e)!==null}function ca(e){return e.isVisible===!1}function la(e){return Le(e)!==void 0}function da(e){let t=lr(e);if(t===void 0)return!1;let n=se(e);return n.icon!==t.icon||!Ns(n.color,t.color)}function ua(e){let t=Ee(e);return t.charAt(0)+t.slice(1).toLowerCase()}function pa(e,t,n){let i=k(n),o=O(e.document,t).filter(r=>!M(k(r),i));return wt().map(r=>{let s=o.find(c=>c.position===r),a={position:r,label:ua(r),here:n.position===r};return s!==void 0&&(a.holder={name:wn(e,s),...se(s)}),a})}function rd(e,t,n){let i=x(n),o=U(i);return{fields:l`${o?.description?l`<div class="mi-desc">${o.description}</div>`:h}
    ${yt(i)?l`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:h}
    ${(o?.payload??[]).map(s=>vr(e,t,n,i,s))}
    ${kr(e,t,n)}`,voice:fn(e,t,n),known:o!==void 0}}function ha(e,t,n){let i=k(n),o=x(n),r=U(o),s=se(n),a=lr(n),c=typeof n.position=="string"?n.position:"",d=l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="What it does">
    ${r===void 0?l`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`:h}
    ${Bo(e.icons,o,ta(e,t,n),w=>e.edit(g=>Xn(g,t,i,w,e.targets)))}
    ${r?.description?l`<div class="mi-desc">${r.description}</div>`:h}
    ${yt(o)?l`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:h}
    ${(r?.payload??[]).map(w=>vr(e,t,n,o,w))}
    ${kr(e,t,n)}
  </fieldset>`,u=l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Where">
    ${Uo(e.icons,s,pa(e,t,n),w=>e.edit(g=>Yn(g,t,i,w)))}
    ${R("Shown on the watch",n.isVisible!==!1,w=>e.edit(g=>qn(g,t,i,w)),!0)}
  </fieldset>`,p=l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Icon and color">
    <div class="ts-stack">${Fe({icons:e.icons,symbols:e.symbols},typeof n.icon=="string"?n.icon:"",w=>e.edit(g=>Gn(g,t,i,w),`slot:${i}:icon`),`me:icon:${i}`,{tint:typeof n.color=="string"?n.color:a?.color})}</div>
    <div class="ts-no-alpha">${Z("Color",typeof n.color=="string"?n.color:void 0,w=>{w!==void 0&&e.edit(g=>Zn(g,t,i,w),`slot:${i}:color`)},!1,a?.color)}</div>
  </fieldset>`,f=fn(e,t,n),m=[{key:"mf:what",title:"What it does",short:"Action",icon:"content",hue:S.what,summary:We(o),changed:aa(n,t),body:d},{key:"mf:where",title:"Where",icon:"place",hue:S.where,summary:`${Ee(c)}${n.isVisible===!1?", hidden":""}`,changed:ca(n),body:u}];return f!==void 0&&m.push({key:"mf:voice",title:"Voice",icon:"mic",hue:S.voice,summary:Xo(e,n),changed:Go(n),body:l`<fieldset class="me-body me-voice" ?disabled=${e.busy} aria-label="Voice">${f}</fieldset>`}),m.push({key:"mf:icon",title:"Icon and color",short:"Icon",icon:"look",hue:S.icon,summary:l`${Pn(s.color)}<span>${s.icon}</span>`,changed:da(n),body:p}),t.list==="anywhere"&&m.push({key:"mf:shows",title:"Shows on",icon:"states",hue:S.shows,summary:ra(n),changed:la(n),body:l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Shows on">${sa(e,n)}</fieldset>`}),m}function $r(e,t){return t===void 0?"none yet":`${O(e.document,t).length} of ${wt().length} filled`}function Mr(e,t){if(t===void 0)return l`<p class="hint keep">Add an entity in Which menu first. Its slots show here.</p>`;let n=O(e.document,t),i=Un(e.document,t);return l`<div class="me-slot-list" role="list" aria-label="Slots">
    ${n.length===0?l`<p class="hint keep">No slot yet.</p>`:h}
    ${n.map(o=>{let r=k(o),s=se(o),a=wn(e,o),c=typeof o.position=="string"?Ee(o.position):"";return l`<div role="listitem"><button type="button" class="me-slot-row ${o.isVisible===!1?"off":""}" data-slot=${r}
        title=${`Edit ${a}`} @click=${()=>ct(e,t,r)}>
        ${Sr(e,s.icon,s.color)}
        <span class="me-slot-t"><b>${a}</b><small>${c}${o.isVisible===!1?", hidden":""}</small></span>
        <span class="me-slot-go" aria-hidden="true">${C("right")}</span>
      </button></div>`})}
    <button type="button" class="pe-btn me-slot-add" ?disabled=${e.busy||i.length===0}
      title=${i.length===0?"Every place around the ring is taken.":"Add a slot at the first free place"}
      @click=${()=>Fs(e,t)}>${C("plus")}<span>Add a slot</span></button>
  </div>`}function fa(e){return[{key:"mf:look",title:"Look",icon:"look",hue:S.look,summary:Ho(e.document),changed:Se(e.document,"quickAction",Co),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Ao(e,{names:!1})}</fieldset>`},{key:"mf:motion",title:"Motion",icon:"radial",hue:S.motion,summary:Io(e.document),changed:Se(e.document,"quickAction",Wo),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Motion">${Oo(e)}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:S.slots,summary:$r(e,z),body:Mr(e,z)},{key:"mf:names",title:"Names",icon:"text",hue:S.names,summary:Lo(e.document),changed:Se(e.document,"quickAction",Eo),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Names">${dn(e)}</fieldset>`}]}function ma(e){return[{key:"mf:sw-look",title:"Look",icon:"look",hue:S.look,summary:Do(e.document),changed:Se(e.document,"pageSwitcher",_o),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${No(e)}</fieldset>`}]}function ga(e){let t=gr(e),n=c=>{e.uiState.set(ur,c),e.requestUpdate()},i=$("Edit",t,[["domain","By type"],["entity","By entity"]],c=>n(c)),o,r,s=!1;if(t==="domain"){let c=wr(e),d=pe(c),u=Nn(c),p=_n().map(w=>[w.domain,w.label]),f=Vo.flatMap(w=>{let g=pe(w);return g===void 0?[]:[{domain:g.domain,label:g.label,icon:g.icon,color:gt(g.domain).color}]}),m=d?.inheritKey?Bn(e.document,c):!1;s=m,r=`By type \xB7 ${d?.label??c}`,o=l`<p class="hint keep">Each kind of thing gets its own menu. Pick one to edit it.</p>
      ${Fo(e.icons,c,f,p,w=>{e.uiState.set(pr,w),e.requestUpdate()})}
      ${u.length>0?l`<div class="hint ts-under keep">The same menu as ${u.map(w=>w.label).join(", ")}.</div>`:h}
      ${d?.inheritKey?it("Fill gaps with the All menu",m,w=>e.edit(g=>ti(g,c,w)),!1,"Its slots show in places this menu leaves free. They are dashed on the watch."):h}`}else{let c=kt(e.document),d=yr(e);r=`By entity \xB7 ${d===void 0?"none yet":oe(e.hass,d)}`;let u=p=>{let f=p.entityId.trim();f!==""&&(e.edit(m=>ni(m,f)),e.uiState.set(gn,f),e.uiState.set(mn,(Number(e.uiState.get(mn)??0)||0)+1),e.requestUpdate())};o=l`<div class="me-entities">
      ${c.length===0?l`<p class="hint keep">No entity has a menu of its own. Add one below: it starts as a copy of its type's menu.</p>`:h}
      ${c.map(p=>{let f=p===d;return l`<div class="me-entity ${f?"on":""}">
          <button type="button" class="me-entity-pick" aria-pressed=${f?"true":"false"}
            @click=${()=>{e.uiState.set(gn,p),e.requestUpdate()}}>
            <b>${oe(e.hass,p)}</b><code>${p}</code></button>
          <button type="button" class="pe-btn pe-danger" title="Remove this entity's own menu. It follows its type's menu again."
            @click=${()=>e.edit(m=>ii(m,p))}>Remove</button>
        </div>`})}
      <div class="ts-stack">
        ${Ot({hass:e.hass},"Add an entity",cr(e.hass,""),u,`me:er:add:${String(e.uiState.get(mn)??0)}`,{clearable:!1})}
      </div>
    </div>`}let a=at(e);return[{key:"mf:which",title:"Which menu",short:"Which",icon:"tap",hue:S.which,summary:r,changed:s,body:l`<fieldset class="me-body me-pick" ?disabled=${e.busy} aria-label="Which menu">${i}${o}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:S.slots,summary:$r(e,a),body:Mr(e,a)}]}var wa="Click a slot on the watch, or in Slots, to change what it does.";function ya(e,t){return t==="anywhere"?fa(e):t==="switcher"?ma(e):ga(e)}var sd=Re`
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
`;export{io as a,oo as b,Ea as c,Ze as d,Ha as e,Oa as f,Ia as g,_a as h,Na as i,Da as j,Va as k,Fa as l,Ba as m,Ua as n,Ka as o,sc as p,ac as q,lc as r,Hr as s,dc as t,uc as u,pc as v,hc as w,fc as x,mc as y,gc as z,wc as A,yc as B,bc as C,xc as D,ee as E,Sc as F,Tc as G,vc as H,Nr as I,kc as J,$c as K,Mc as L,uo as M,po as N,ho as O,_ as P,Rc as Q,Pc as R,Wc as S,Ac as T,Cc as U,co as V,Ec as W,Lc as X,Hc as Y,Oc as Z,Ic as _,_c as $,Nc as aa,Zt as ba,Xt as ca,ge as da,Dc as ea,Qt as fa,Vc as ga,Fc as ha,Bc as ia,Uc as ja,Kc as ka,jc as la,Er as ma,Sa as na,Ta as oa,va as pa,ka as qa,$a as ra,ro as sa,wo as ta,rl as ua,cl as va,ll as wa,dl as xa,ko as ya,Bo as za,gl as Aa,Yl as Ba,Ls as Ca,or as Da,ql as Ea,zl as Fa,Gl as Ga,_s as Ha,se as Ia,lr as Ja,M as Ka,wn as La,H as Ma,hr as Na,Zl as Oa,ke as Pa,Vs as Qa,$e as Ra,Xl as Sa,bn as Ta,ct as Ua,Ql as Va,Fs as Wa,Us as Xa,ed as Ya,td as Za,nd as _a,id as $a,od as ab,ta as bb,rd as cb,sd as db};
