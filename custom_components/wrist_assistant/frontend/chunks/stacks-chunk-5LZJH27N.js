import{a as qe,g as ze,h as Gt}from"./stacks-chunk-2OQA5HYY.js";import{C as io}from"./stacks-chunk-GURXOG6L.js";import{d as Ot}from"./stacks-chunk-CPKA4TEP.js";import{b as no,d as Ye}from"./stacks-chunk-JZ2NVAVA.js";import{Ca as Ti,Da as vi,Ea as I,Ga as $,Ha as he,Ja as R,Ka as Z,Ra as It,Ta as Fe,za as Si}from"./stacks-chunk-NOOCRCG4.js";import{Ab as Ai,Ag as Vi,Bb as Ci,Cb as Ut,Db as Kt,Mi as Ki,Nb as Ei,Oi as ji,Pi as Jt,Qi as je,Rb as X,Ri as Ji,Sb as Li,Si as Yi,Ti as Yt,Ud as Oi,Ui as qi,Vi as zi,Wi as Je,Xi as Gi,Zb as Hi,b as ki,cj as Zi,dj as qt,ej as zt,fj as Xi,g as $i,gj as Qi,hh as Fi,ih as Bi,ij as eo,j as fe,jh as Ui,l as Be,lh as jt,lj as to,m as Ue,n as Mi,q as Ri,r as _t,s as J,sg as Ii,t as Nt,ta as Wi,tg as _i,u as Pi,w as Dt,wg as Ni,x as Vt,xg as Di,yb as Ft,zb as Bt,zg as Ke}from"./stacks-chunk-B2NIV2WQ.js";import{$a as oo}from"./stacks-chunk-7ZGHBYA7.js";import{a as Bn,d as Un,e as Kn}from"./stacks-chunk-QNZJE7WQ.js";import{Gb as Yn,qb as jn,ub as Jn}from"./stacks-chunk-L767MGN3.js";import{a as Fn}from"./stacks-chunk-XEJMJQGE.js";import{Lh as E}from"./stacks-chunk-2IEAZUQO.js";import{$ as gi,A as k,C as Ie,D as Rt,E as _e,F as ni,G as ii,I as oi,J as ri,K as Pt,L as si,M as ai,N as ci,O as li,P as Wt,Q as At,R as di,S as ui,T as pi,U as hi,V as Ct,W as Et,X as fi,Y as Lt,Z as mi,_ as Ne,a as de,aa as Ht,ca as wi,da as yi,ea as De,f as kt,fa as j,ga as Ve,h as K,ha as G,i as He,ia as bi,j as qn,k as x,l as ue,ma as xi,n as zn,o as Oe,p as Gn,q as $t,r as Mt,s as Zn,t as Xn,u as pe,v as Qn,w as z,x as ei,y as ti,z as O}from"./stacks-chunk-JZOC7H3F.js";import{$f as mt,Bc as v,Bh as Vn,Ca as kn,Cc as le,Da as P,Gd as B,Ic as $n,Id as Pe,Lc as Mn,Lg as In,Ph as Tt,Uc as Rn,Vf as Pn,Vg as xt,Wf as Wn,Xg as _n,Yg as St,Zf as ht,_f as ft,ag as An,bg as Cn,cg as En,ch as Nn,dg as Ln,ea as vn,eg as We,gh as Dn,hg as Ae,ig as Ce,jg as Ee,kg as C,ki as vt,l as ae,lg as gt,mg as wt,ng as Hn,og as U,pc as ce,pg as yt,s as b,tc as ut,uc as pt,vg as bt,wg as On,xh as Le}from"./stacks-chunk-XCQE5EZR.js";import{b as Re,f as l,g as A,i as h}from"./stacks-chunk-LCNNL3CX.js";var Ge="color-mix(in srgb, var(--wa-hue-green) 55%, var(--wa-hue-blue))",ro={anywhere:"var(--wa-hue-purple)",switcher:"var(--wa-hue-blue)",entity:Ge},so={anywhere:"radial",switcher:"pages",entity:"tap"},S={look:"var(--wa-hue-pink)",motion:"var(--wa-hue-orange)",slots:"var(--wa-hue-blue)",names:Ge,which:Ge,pages:"var(--wa-hue-blue)",name:"var(--wa-hue-grey)",what:"var(--wa-hue-blue)",where:"var(--wa-hue-pink)",voice:"var(--wa-hue-purple)",icon:"var(--wa-hue-green)",shows:"var(--wa-hue-yellow)",page:Ge};function Cr(e,t){return Object.is(e,t)?!0:typeof e!="object"||typeof t!="object"||e===null||t===null?!1:JSON.stringify(e)===JSON.stringify(t)}function Er(e,t,n=Cr){if(e.length===0)return{mixed:!0};let i=t(e[0]);for(let o=1;o<e.length;o+=1)if(!n(i,t(e[o])))return{mixed:!0};return{mixed:!1,value:i}}function Lr(e,t,n,i){if(t===e)return!0;let o=new Set([...Object.keys(e),...Object.keys(t)]);for(let c of o)if(c!=="pages"&&e[c]!==t[c])return!1;let r=Array.isArray(e.pages)?e.pages:[],s=Array.isArray(t.pages)?t.pages:[];if(r.length!==s.length)return!1;let a=Pe(e,n);for(let c=0;c<r.length;c+=1){if(r[c]===s[c])continue;if(r[c]!==a)return!1;let d=r[c],u=s[c];for(let m of new Set([...Object.keys(d),...Object.keys(u)]))if(m!=="items"&&d[m]!==u[m])return!1;let p=Array.isArray(d.items)?d.items:[],f=Array.isArray(u.items)?u.items:[];if(p.length!==f.length)return!1;for(let m=0;m<p.length;m+=1){if(p[m]===f[m])continue;let w=p[m]?.id;if(!B(w,i)||!B(f[m]?.id,i))return!1}}return!0}function Hr(e,t,n,i){let o=e;for(let r of n){let s=i(o,r);if(!Lr(o,s,t,r))return e;o=s}return o}function va(e,t){let n=e.picked;return n===void 0?t:i=>Hr(i,e.pageId,n.ids,(o,r)=>n.as(r,()=>t(o)))}function ka(e,t){let n=e.picked;return n!==void 0&&Er(n.tiles,t).mixed}function $a(e,t){let n=e.picked;return n===void 0?t():n.ids.every(i=>n.as(i,t))}function Ma(e,t){let n=e.picked;return n===void 0?t():n.ids.some(i=>n.as(i,t))}function Ra(e,t){let n=e.picked;if(n===void 0)return t();for(let i of n.ids){let o=n.as(i,t);if(o!==void 0)return o}}var ao="Mixed";function Ha(e,t,n,i,o,r=[]){return typeof o?.id!="string"||o.id===""||typeof o.name!="string"?e:We(e,t,n,s=>{let a=J(v(s));if(a===void 0||a.kind!==i||B(a.id,o.id))return s;let c=s.customLabel,d=c==null||c===""||typeof c=="string"&&r.includes(c),u=Ae(s,"entityId",Yn(i,o.id));return d?Ae(u,"customLabel",o.name):u})}var co=["httpAutoRefreshOnOpen","httpAutoRefreshOnPull","httpAutoRefreshInterval","httpTileValueShowName","httpTileValueFontSize","httpTileValueColorHex","httpTileValueOffsetY","httpTileValueLineLimit","httpTileValueLineSpacing"],Oa=["entityId","customLabel","icon","httpResponseDisplay","httpToastSeconds",...co],Or=[1,2,5],Zt=[1,3,5,10,30],Ze={fontSize:{min:6,max:36,auto:14},lineLimit:{min:1,max:8,auto:2},lineSpacing:{min:0,max:12},offsetY:{min:-20,max:20}};function Xe(e){return J(v(e))?.kind==="httpAction"}function me(e){return e.httpResponseDisplay==="toast"||e.httpResponseDisplay==="tileValue"?e.httpResponseDisplay:void 0}var Q=e=>typeof e=="number"&&Number.isFinite(e)?e:void 0;function Ia(e){let t=Q(e.httpAutoRefreshInterval),n=e.httpResponseDisplay;return{reply:me(e),replyStoredUnknown:typeof n=="string"&&me(e)===void 0?n:void 0,toastSeconds:Q(e.httpToastSeconds),refresh:t!==void 0&&t>0?t:e.httpAutoRefreshOnOpen===!0?"onOpen":"off",refreshOnPull:e.httpAutoRefreshOnPull===!0,showName:e.httpTileValueShowName!==!1,fontSize:Q(e.httpTileValueFontSize),lineLimit:Q(e.httpTileValueLineLimit),lineSpacing:Q(e.httpTileValueLineSpacing)??0,offsetY:Q(e.httpTileValueOffsetY)??0,color:typeof e.httpTileValueColorHex=="string"?e.httpTileValueColorHex:void 0}}function _a(e,t,n,i){return i!==null&&i!=="toast"&&i!=="tileValue"?e:We(e,t,n,o=>{if(!Xe(o))return o;let r=me(o),s=Ee(o,"httpResponseDisplay",i??void 0);if(i==="tileValue"&&r!=="tileValue"?s=Ae(s,"icon",""):i!=="tileValue"&&r==="tileValue"&&s.icon===""&&(s=Ce(s,"icon")),i!=="toast"&&(s=Ce(s,"httpToastSeconds")),i!=="tileValue")for(let a of co)s=Ce(s,a);return s})}function Na(e,t,n,i){let o=i===null||i===3;return!o&&(typeof i!="number"||!Or.includes(i))?e:gt(e,t,n,"httpToastSeconds",r=>Xe(r)?o?C:i:void 0)}function Y(e,t,n,i,o){return o===void 0?e:gt(e,t,n,i,r=>Xe(r)&&me(r)==="tileValue"?o:void 0)}function Qe(e,t,n){if(typeof e!="number"||!Number.isFinite(e))return;let i=Math.round(e);return i<t||i>n?void 0:i}function Da(e,t,n,i){let o=typeof i=="number"?i:void 0;return i!=="off"&&i!=="onOpen"&&(o===void 0||!Zt.includes(o))?e:We(e,t,n,r=>{if(!Xe(r)||me(r)!=="tileValue")return r;let s=Ee(r,"httpAutoRefreshOnOpen",i==="onOpen"?!0:void 0);return Ee(s,"httpAutoRefreshInterval",o)})}function Va(e,t,n,i){return wt(i)?Y(e,t,n,"httpAutoRefreshOnPull",i?!0:C):e}function Fa(e,t,n,i){return wt(i)?Y(e,t,n,"httpTileValueShowName",i?C:!1):e}function Ba(e,t,n,i){let o=Ze.fontSize;return Y(e,t,n,"httpTileValueFontSize",i===null?C:Qe(i,o.min,o.max))}function Ua(e,t,n,i){let o=Ze.lineLimit;return Y(e,t,n,"httpTileValueLineLimit",i===null?C:Qe(i,o.min,o.max))}function Ka(e,t,n,i){let o=Ze.lineSpacing,r=Qe(i,o.min,o.max);return Y(e,t,n,"httpTileValueLineSpacing",r===0?C:r)}function ja(e,t,n,i){let o=Ze.offsetY,r=Qe(i,o.min,o.max);return Y(e,t,n,"httpTileValueOffsetY",r===0?C:r)}function Ja(e,t,n,i){return Y(e,t,n,"httpTileValueColorHex",i===null?C:Hn(i,"solid"))}var lc={opens:"Opens",target:"Target",request:"Request",removed:"Removed",header:"Header",special:"Special",icon:"Icon and color",state:"State",text:"Text",border:"Border",action:"Action",visibility:"Visibility",size:"Size",background:"Background",control:"Under your finger",live:"What it shows",get phone(){return ae("iPhone","Phone")},get phoneExtras(){return ae("iPhone extras","Phone extras")},get phoneTile(){return ae("iPhone","Phone")}},dc={size:{color:b.position,icon:"place"},opens:{color:b.content,icon:"content"},target:{color:b.content,icon:"content"},request:{color:b.content,icon:"content"},removed:{color:b.content,icon:"content"},header:{color:b.content,icon:"content"},special:{color:b.content,icon:"content"},icon:{color:b.look,icon:"look"},background:{color:b.look,icon:"shape"},border:{color:b.look,icon:"shape"},text:{color:b.numbers,icon:"text"},state:{color:b.states,icon:"states"},action:{color:b.tap,icon:"tap"},visibility:{color:b.visibility,icon:"show"},control:{color:b.tap,icon:"tap"},live:{color:b.content,icon:"content"},phone:{color:b.content,icon:"phone"},phoneExtras:{color:b.place,icon:"phone"},phoneTile:{color:b.content,icon:"phone"}},uc={color:b.place,icon:"text"};function pc(e){return["icon",...e?["state"]:[],"text","border","action","size","background"]}function Ir(e,t){let n=le(v(e));if(n==="spacer")return["border","background"];if(n==="divider")return["header","action","visibility"];if(Mn(n))return["removed"];if(Hi(n))return["phoneTile","icon","text","border","visibility","background"];if(n==="home_map")return["target","icon","text","border","visibility","background"];if(n==="designer")return["special","visibility"];if(Tt(e))return[...zt(e,t).length>0?["control"]:[],"live","icon","visibility"];let i=[];Le(e)!==void 0&&i.push("opens");let o=J(v(e));return o!==void 0&&(i.push("target"),o.kind==="httpAction"&&i.push("request")),Oi(e,t)!==void 0&&i.push("special"),i.push("icon"),Wi(e)&&i.push("state"),zt(e,t).length>0&&i.push("control"),i.push("text","border","action","visibility","background"),i}function hc(e,t,n){let i=Ir(e,t);if(Yi(e,t).length===0||Tt(e))return i;if(n==="watch")return[...i,"phoneExtras"];let o=[...Xi(e,t)?["control"]:[],"state","special"].map(s=>i.indexOf(s)).find(s=>s>=0),r=o!==void 0?o+1:Math.max(0,i.indexOf("icon"));return[...i.slice(0,r),"phone",...i.slice(r)]}var fc="The watch ignores these",mc={cameraTileLive:{title:"Live video",label:"Live video in the tile",help:"Off by default, so the tile shows snapshots. On, it plays live video while it is on screen. Up to 12 cameras play at once; the rest show snapshots."},cameraTileStream:{title:"Stream",label:"Stream",help:"HD starts on SD so video shows at once, then switches to HD when the tile is big enough to show more. SD starts fastest and uses the least data."},cameraFullScreenStream:{title:"Full screen",label:"Full screen",help:"The stream a tap opens. SD by default: it starts fastest. HD starts on SD for a moment, then switches. A double tap on the iPhone switches between SD and HD."},sensorChart:{title:"Chart",label:"Chart under the value",help:`Needs a tile at least ${je} rows tall.`},mediaArtwork:{title:"Artwork",label:"Artwork and controls",help:`Shows the album art, title and artist, with previous, play and next on tiles ${Ji} columns and wider.`}};function gc(e,t){let n="A longer hold still opens its controls.",i="Hold it for a moment, then slide up or down to";switch(t){case"slider":return`${i} ${{light:"set the brightness. A tap still turns the light on or off.",fan:"set the speed. A tap still turns the fan on or off.",cover:"open or close it as far as you like. A tap still does what it did.",valve:"open or close it as far as you like. A tap still does what it did.",media_player:"set the volume. The play button in the corner plays and pauses, and a tap still does what it did.",music_hub:"set the volume of every speaker that plays. The play button in the corner plays and pauses."}[e]??"set the level."} ${n}`;case"steps":return e==="cover"||e==="valve"?`Two buttons: one opens it, one closes it. While it moves, the same button stops it. A tap beside them still does what it did. ${n}`:`Two buttons: one step down, one step up. Some taps after each other are sent as one change. A tap beside them still does what it did. ${n}`;case"player":return`Shows the artwork and what plays. A low tile has play and next, a wider one previous too, and a tall one is filled with the artwork. A tap beside the buttons still does what it did. ${n}`;case"speaker":return`A tap adds this speaker to the music that plays, or takes it out. ${i} set its volume. It plays with the speakers of the Music Hub on this page, or with the page's other speaker tiles. ${n}`;case"search":return`A tap opens the Music Hub's search, for all your music services. ${n}`;case"favorites":return`Shows the Music Hub's favorites. A tap on one starts it. Save them on the hub's Favorites page. ${n}`;default:return"A tap runs the tile's own tap."}}function wc(e){let t=Jt.map(n=>({value:n.value??ee,label:n.label}));return _(t,Je(e)??ee)}function yc(e){if(Je(e)===void 0)return;let t=Number(e.rowSpan);if(!(!Number.isFinite(t)||t>=je))return`This tile is ${t} ${t===1?"row":"rows"} tall, so the ${ae("iPhone","phone")} shows no chart. Make it ${je} or taller.`}function bc(e,t){let n=Qi(e);if(n===Zi)return;let i=le(v(e)),o=t!==void 0&&t.state!=="unavailable"&&t.state!=="unknown";if(n==="slider"&&i!=="music_hub"&&o&&to(i,t.state,t.attributes)===void 0){let c={light:"This light only turns on and off",fan:"This fan has no speeds to set",cover:"This one only opens and closes",valve:"This valve only opens and closes",media_player:"This player does not let Home Assistant set its volume"};if(Object.hasOwn(c,i))return`${c[i]}, so the tile stays a button.`}let r=Number(e.colSpan),s=Number(e.rowSpan);return!Number.isFinite(r)||!Number.isFinite(s)||eo(n,r,s)?void 0:`This tile is too small, so it stays a button. Make it ${n==="steps"?"5 columns by 2 rows, or 4 by 3":n==="player"?"6 columns by 2 rows, or 4 by 5":`${qt.columns} columns by ${qt.rows} rows`}, or larger.`}function xc(e){let{min:t,max:n,absent:i}=Ii,o=Array.from({length:n-t+1},(s,a)=>{let c=t+a;return{value:String(c),label:c===i?`${c} (default)`:String(c)}}),r=_i(e);return _(o,String(r===void 0?i:r))}function lo(e){if(e<60)return`${e} min`;let t=Math.floor(e/60),n=e%60,i=t===1?"1 hour":`${t} hours`;return n===0?i:`${t} h ${n} min`}function Sc(e){let t=[{value:"off",label:"Off"},...Ni.menu.map(i=>({value:String(i),label:lo(i)}))],n=Di(e);return _(t,n===void 0?"off":String(n),i=>lo(Number(i)))}function _r(e){let t=String(e-Ke.min+1),n=Ke.names[String(e)];return n===void 0?t:`${t} (${n})`}function Tc(e){let{min:t,max:n}=Ke,i=Array.from({length:n-t+1},(s,a)=>t+a),o=[{value:"auto",label:"Auto"},...i.map(s=>({value:String(s),label:_r(s)}))],r=Vi(e);return _(o,r===void 0?"auto":String(r))}function vc(e,t){switch(t){case"cameraTileLive":return Yt(e)?"Live":"";case"cameraTileStream":return qi(e)===Ki||!Yt(e)?"":"SD";case"cameraFullScreenStream":return zi(e)===ji?"":"Full screen HD";case"mediaArtwork":return Gi(e)?"On":"";case"sensorChart":{let n=Je(e);return n===void 0?"":Jt.find(i=>i.value===n)?.label??n}}}var ee="",L="stored:",po="Not one the panel offers. Picking another action here replaces it.";function kc(e){return e.startsWith(L)}function $c(e){let t=xt(e);if(!t.picker)return;let n=xt({...e,singleTapAction:void 0}),i=[{value:ee,label:`Default (${n.resolvedLabel})`}],o=t.stored??ee,r;return t.storedNotOffered&&t.stored!==void 0&&(o=L+t.stored,i.push({value:o,label:t.storedLabel??t.stored,disabled:!0}),r=po),i.push(...t.offered),r===void 0?{options:i,selected:o}:{options:i,selected:o,note:r}}var Nr={up:"Up",down:"Down",left:"Left",right:"Right"},et="http:";function Mc(e){return e.startsWith(et)?e.slice(et.length):void 0}function Dr(e){let t=Dt("httpAction",e);return t===void 0?e.name:`${e.name} (${t.charAt(0).toLowerCase()}${t.slice(1)})`}function tt(e,t=!1){let n=Number(e);return e.trim()===""||!Number.isFinite(n)?e:t?n===1?"Every second":`Every ${n} seconds`:n===1?"1 second":`${n} seconds`}function Vr(e){let t=[1,2,3,5].map(i=>({value:String(i),label:tt(String(i))})),n=e==null?"3":String(e);return _(t,n,i=>tt(i))}function Rc(e,t,n="watch"){let i=`the ${P(n)}`,o=(t?.httpActions??[]).filter(d=>_n(d.id)),r=St(e,{httpActions:o.length>0});if(!r.picker)return;let s=St({...e,holdSlideActions:void 0,holdSlideTriggerTargets:void 0,holdSlideHTTPActionTargets:void 0}),a=En(Cn(e),"httpAction");return{rows:r.directions.map((d,u)=>{let p=s.directions[u].resolvedLabel,f=[{value:ee,label:`Default (${p})`}],m=d.offered.filter(y=>!Ln(y.value)||y.value==="httpAction"&&o.length>0),w=m.filter(y=>y.value==="none"),g=d.stored??ee,T,Tn=d.stored==="httpAction"&&m.some(y=>y.value==="httpAction"),Me=typeof d.httpTarget=="string"?d.httpTarget:"",lt=Tn?_t(t,"httpAction",Me):void 0;if(Tn)if(lt!==void 0)g=et+lt.id;else{let y=Be(t,"httpAction",n),F=y===fe;g=L+"httpAction",f.push({value:g,label:`${a} (${Me===""?"no action picked":y.charAt(0).toLowerCase()+y.slice(1)})`,disabled:!0}),T=Me===""?`No action is picked, so ${i} shows Update App. Pick one.`:F?`This action is no longer in the list. Pick another, or ${i} fails the slide.`:`The iPhone no longer lists this action. Pick another, or ${i} fails the slide.`}else d.stored!==void 0&&!m.some(y=>y.value===d.stored)&&(g=L+d.stored,f.push({value:g,label:d.storedLabel??d.stored,disabled:!0}),T=po);for(let y of m)if(y.value!=="none"){if(y.value!=="httpAction"){f.push(y);continue}f.push(...o.map(F=>({value:et+F.id,label:Dr(F),group:y.label})))}f.push(...w);let dt;if(d.stored==="triggerEntity"){let y=d.target;if(y===void 0)dt={entityId:"",friendlyName:void 0,modes:void 0};else{let F=Nn(le(y.entityId)).map(Ar=>({...Ar}));y.modeOffered||F.unshift({value:L+y.mode,label:y.mode,disabled:!0}),dt={entityId:y.entityId,friendlyName:y.friendlyName,modes:{options:F,selected:y.modeOffered?y.mode:L+y.mode,...y.modeOffered?{}:{note:"This entity does not offer the stored mode. Pick one it has."}}}}}let Wr=d.stored==="httpAction"?{targetId:Me,entry:lt,banner:d.httpBanner,seconds:Vr(d.httpBannerSeconds)}:void 0;return{direction:d.direction,title:Nr[d.direction],resolved:d.resolved,resolvedLabel:d.resolvedLabel,options:f,selected:g,...T===void 0?{}:{note:T},trigger:dt,http:Wr}}),anyStored:r.anyStored,readable:r.parses}}var Fr={fan:"Spins the icon while the fan runs.",light:"Pulses the icon while the light is on.",climate:"Pulses the icon while heating or cooling.",media_player:"Pulses the icon while media plays.",timer:"Pulses the icon while the timer runs.",vacuum:"Spins the icon while the vacuum cleans."};function Pc(e){let t=In(e).activeAnimation,n=Fr[An(v(e))]??"Animates the icon while on.",i=t.default?"on":"off";return t.stored===void 0?`${n} The default for this kind of tile: ${i}.`:`${n} Set on this tile. The default for this kind of tile is ${i}.`}function Wc(e){let t=Dn(e).askBeforeRunning,n=t.default?"on":"off";return t.stored===void 0?`The default for this kind of tile: ${n}.`:`Set on this tile. The default for this kind of tile is ${n}.`}var ho=[["default","Default"],["skip","Skip"],["dontSkip","Don't skip"]];function fo(e){return e===null?"default":e?"skip":"dontSkip"}function mo(e){return e==="default"?null:e==="skip"}function _(e,t,n){let i=e.map(r=>({value:r.value,label:r.label}));if(e.some(r=>r.value===t))return{options:i,selected:t};let o=L+t;return{options:[{value:o,label:t===""?"(empty)":n?.(t)??t,disabled:!0},...i],selected:o,note:"Not one the panel offers. Picking another replaces it."}}function Ac(e){return _(Pn,e)}function Cc(e){return _(Wn,e)}function Ec(e,t,n,i){let o=Le(t);if(o===void 0)return;let r=Pe(e,o.targetId),s=r??i?.(o.targetId),a=n.map(f=>({value:ut(f),label:pt(f)})),c=n.find(f=>B(f.id,o.targetId)),d={kind:o.kind,current:s,oldTargetName:s===void 0?void 0:Vn(s)};if(c!==void 0)return{...d,options:a,selected:ut(c)};let u=L+o.targetId,p=s===void 0;return{...d,options:[{value:u,label:p?"A page that is gone":pt(s),disabled:!0},...a],selected:u,note:p?"The page this tile opened is no longer there. Pick another.":r===void 0?"This page is not on the device shown. Pick another, or add the page to that device.":o.kind==="page"&&s.isHidden===!0?"A go to page tile cannot open a hidden page. Pick another, or show the page again.":"This tile cannot open that page. Pick another."}}function Br(e,t){let n=[Pi(e,t),Dt(e,t)].filter(i=>i!==void 0);return n.length===0?t.name:`${t.name} (${n.join(", ")})`}function Lc(e,t,n="watch"){let i=J(v(e));if(i===void 0)return;let o=Ri(t,i.kind),r=o.map(m=>({value:m.id,label:Br(i.kind,m)})),s=_t(t,i.kind,i.id),a={kind:i.kind,targetId:i.id,current:s,oldTargetName:s?.name??null};if(s!==void 0)return{...a,options:r,selected:s.id};let c=L+i.id,d=typeof e.customLabel=="string"&&e.customLabel.trim()!==""?e.customLabel:Nt(v(e),t)??Vt[i.kind].one,u=Be(t,i.kind,n),p=Mi(t,i.kind,n),f=i.kind==="httpAction"&&$i(t);return{...a,options:[{value:c,label:`${d} (${u})`,disabled:!0},...r],selected:c,note:o.length===0?f?`${u}. ${Ue}`:`${u}, and ${p==="The iPhone"?"the iPhone lists":`this ${P(n)} has`} no other ${Vt[i.kind].many}. The tile stays as it is.`:`${u}. The tile stays as it is until another is picked.`}}function Hc(e){let t=[{value:"off",label:"Off"},{value:"onOpen",label:"On open"},...Zt.map(n=>({value:String(n),label:tt(String(n),!0)}))];return _(t,String(e),n=>tt(n,!0))}var uo="off";function Oc(e,t,n,i="watch"){let o=e.httpResponseDisplay==="toast"||e.httpResponseDisplay==="tileValue"?e.httpResponseDisplay:void 0,r=t?.hasReply===!0||o==="tileValue",a={options:[{value:uo,label:"Off"},{value:"toast",label:"Banner"},{value:"tileValue",label:"Tile value",...r?{}:{disabled:!0}}],selected:o??uo},c=typeof e.httpResponseDisplay=="string"&&o===void 0?e.httpResponseDisplay:void 0,d=t===void 0?Be(n,"httpAction")===fe:t.source==="home";return c!==void 0?a.note=`Stored as "${c}", which the ${P(i)} reads as Off.`:!r&&t===void 0?a.note=d?"This action is not in the list, so Tile value cannot be offered.":"The iPhone has not listed this action here, so Tile value cannot be offered.":r?o==="tileValue"&&t!==void 0&&!t.hasReply&&(a.note=d?"This action has no Reply Value, so the tile shows a dash.":"The iPhone does not list a Reply Value for this action, so the tile shows a dash."):a.note=d?"Tile value needs a Reply Value on this action, set on the HTTP actions screen.":"Tile value needs a Reply Value, and the iPhone's list shows none for this action.",a}function Ic(e,t,n,i){let o=Nt(v(e),i);if(o!==void 0)return o;let r={...e};return delete r.customLabel,Rn(r,t,n)}function _c(e,t="watch"){if(Le(e)!==void 0)return"Leave it empty to show the name of the page it opens.";let n=J(v(e))?.kind;if(n==="httpAction")return`Leave it empty and the ${P(t)} shows "Action".`;if(n==="statusPage")return"Leave it empty to show the status page's name.";let i=le(v(e));if(i==="webhook_inbox")return'Leave it empty to show the topic, or "Inbox" for every topic.';let o=$n[i];return o!==void 0?`Leave it empty and the ${P(t)} shows "${o}".`:"Leave it empty to show the name Home Assistant has."}var Nc=[["solid","Solid"],["gradient","Gradient"]];function Dc(e){return U(e)??"none"}function Vc(e,t){let n=U(e);return n==="gradient"||n==="rainbow"||n===void 0&&t}function Fc(e,t,n,i){let o=U(e);if(o!==t){if(o==="solid"||o==="gradient")return yt(e,t,i);if(!(n===void 0||U(n)===void 0||U(n)==="rainbow"))return yt(n,t,i)}}function Qt(e){let t=U(e);if(t===void 0||t==="rainbow")return;let n=String(e).trim();if(t==="gradient"){let[,o="",r=""]=n.split("|");return{from:Xt(o),to:Xt(r)}}let i=Xt(n);return{from:i,to:i}}function Xt(e){return`#${e.trim().replace(/^#/,"").toUpperCase()}`}function en(e){return Qt(e)?.from}function ge(e,t){if(typeof e!="string"||typeof t!="string")return!1;let n=i=>i.trim().toUpperCase().replace(/^(?!GRADIENT)#?/,"#");return n(e)===n(t)}function Bc(e,t="watch"){if(e===void 0)return;let n=e.trim().replace(/^#/,"");if(/^[0-9a-fA-F]{8}$/.test(n))return`The ${P(t)} has no opacity. Use six digits, #RRGGBB.`;if(!/^[0-9a-fA-F]{6}$/.test(n))return"Use six hex digits, #RRGGBB."}function tn(e,t,n){if(!Number.isFinite(e))return`Use a number from ${t} to ${n}.`;let i=Math.round(e);if(i<t||i>n)return t===n?`This tile takes only ${t}.`:`Use a number from ${t} to ${n}.`}function Uc(e,t){if(On(e,t)!==void 0)return;let n=bt(t),i=tn(e,mt.min,n);return Number.isFinite(e)&&Math.round(e)>n?`At this tile's size an icon stops growing at ${Ur(t)}. Use 8 to ${n}, or make the tile bigger.`:i??`Use a number from ${mt.min} to ${n}.`}function Ur(e){return Number.isInteger(e)?String(e):String(Math.round(e*100)/100)}function Kc(e){let t=bt(e);return`Leave empty for Auto, or pick 8 to ${t} pt. ${t} is the biggest this tile allows.`}function jc(e){return tn(e,ht.min,ht.max)}function Jc(e){return tn(e,ft.min,ft.max)}function Yc(e){return Math.round(Math.max(0,Math.min(1,e))*100)}function qc(e,t,n){let i=n?.[e]?.attributes?.friendly_name;return typeof i=="string"&&i.trim()!==""?i.trim():t!==void 0&&t!==""?t:e}var nn="Default",Kr="Custom",jr="Form",Jr={solid:"Solid",gradient:"Gradient"},rn="#RAINBOW",on="Rainbow",Yr="linear-gradient(135deg, #FF453A, #FF9F0A, #FFD60A, #30D158, #64D2FF, #0A84FF, #BF5AF2)";function qr(e,t,n,i,o=h,r=h,s,a){let c=Zr(t,n,a),d=u=>{if(s===void 0)return;let p=u.relatedTarget;u.type==="focusout"&&typeof Node<"u"&&p instanceof Node&&u.currentTarget?.contains(p)||s.end()};return l`<div class="ts-swatches" role="group" aria-label=${e}
    @pointerleave=${s===void 0?h:d} @focusout=${s===void 0?h:d}>
    ${o}
    ${t.map((u,p)=>{let f=Qt(u);if(f===void 0)return h;let m=ge(n,u),w=f.from===f.to?f.from:`Gradient from ${f.from} to ${f.to}`,g=s===void 0?h:()=>s.swatch(u,w);return l`<button type="button" class="ts-swatch ${m?"on":""}" aria-pressed=${m?"true":"false"}
        title=${w} aria-label=${w} data-fold=${c.has(p)?"":h}
        style=${`--sw:linear-gradient(135deg, ${f.from}, ${f.to})`}
        @pointerenter=${g} @focus=${g}
        @click=${()=>{i(u),s?.end()}}></button>`})}
    ${c.size===0?h:l`<button type="button" class="ts-more-btn" aria-expanded="false" @click=${Xr}>
      <span class="more">${zr}</span><span class="less">${Gr}</span></button>`}
    ${r}
  </div>`}var zr="More colors",Gr="Fewer colors";function Zr(e,t,n){let i=new Set;return n===void 0||e.length<=n+1||e.forEach((o,r)=>{r>=n&&!ge(t,o)&&i.add(r)}),i}function Xr(e){let t=e.currentTarget,n=t.closest(".ts-swatches");if(n===null)return;let i=n.toggleAttribute("data-more");t.setAttribute("aria-expanded",i?"true":"false")}function Qr(e,t,n){let i=n===void 0?h:()=>n.swatch(rn,on);return l`<button type="button" class="ts-swatch ${e?"on":""}" aria-pressed=${e?"true":"false"}
    title=${on} aria-label=${on}
    style=${`--sw:${Yr}`}
    @pointerenter=${i} @focus=${i}
    @click=${()=>{t(),n?.end()}}></button>`}var go={capture:!0,handleEvent(e){e.currentTarget?.hidden===!0&&e.stopPropagation()}},wo="Custom color";function es(e,t,n){let i=r=>{n?.end();let s=r.currentTarget?.closest(".ts-swatch-row")?.nextElementSibling??null,a=null;for(;s!==null&&a===null;)a=s.matches(".ts-custom")?s:s.querySelector(".ts-custom"),s=s.nextElementSibling;if(a===null)return;a.hidden=!1;let c=a.querySelector("input[type=color]");try{c?.showPicker()}catch{c?.focus()}},o=e&&t!==void 0?`--sw-in:radial-gradient(circle, ${t} 0 45%, transparent 48%)`:"";return l`<button type="button" class="ts-swatch-custom ts-swatch ${e?"on":""}" aria-pressed=${e?"true":"false"}
    title=${wo} aria-label=${wo} style=${o} @click=${i}></button>`}function ts(e,t,n){let i=n?.default===void 0?h:()=>n.default();return l`<button type="button" class="pe-chip ts-color-default ${e.on?"on":""}" aria-pressed=${e.on?"true":"false"}
    aria-label=${t===void 0?nn:`${nn} ${t.toLowerCase()}`}
    @pointerenter=${i} @focus=${i}
    title=${e.title} @click=${()=>{e.pick(),n?.end()}}>${nn}</button>`}var ns="Tile color";function is(e,t){let n=t?.tile===void 0?h:()=>t.tile();return l`<button type="button" class="pe-chip ts-color-tile ${e.on?"on":""}" aria-pressed=${e.on?"true":"false"}
    @pointerenter=${n} @focus=${n}
    title=${e.title} @click=${()=>{e.pick(),t?.end()}}>${ns}</button>`}function yo(e,t=!1){if(e.forms.length<2)return h;let n=t?"none":e.shown==="rainbow"?"gradient":e.shown;return $(e.title??jr,n,e.forms.map(i=>[i,Jr[i]]),i=>{(i==="solid"||i==="gradient")&&e.pick(i)})}function bo(e){let t=e.mixed===!0,n=t?void 0:e.color,i=e.form===void 0||e.form.forms.length<2?void 0:e.form,o=i?.shown==="rainbow"?"gradient":i?.shown??"none",r=t?"none":o,s=ge(n,rn),a=e.rainbow!==void 0&&(i===void 0||!i.forms.includes("gradient")||o==="gradient")?Qr(s,()=>e.pickSwatch(rn),e.trial):h,c=s?e.rainbow?.note:void 0,d=e.swatches,u=s||d.some(T=>ge(n,T))||e.default?.on===!0||e.tile?.on===!0,p=!t&&e.custom.shown!==void 0&&e.custom.shown!==""&&!u,f=l`${a}${es(p,e.custom.shown,e.trial)}`,m=l`<em class="pc-mixed">${ao}</em>`,w=i?.inRow===!0?l`<div class="ts-color-form">${yo(i,t)}</div><i class="ts-color-rule" aria-hidden="true"></i>`:h,g=l`${w}${t&&e.label===void 0?m:h}${e.default===void 0?h:ts(t?{...e.default,on:!1}:e.default,e.label??(i?.inRow===!0?void 0:i?.title),e.trial)}${e.tile===void 0?h:is(t?{...e.tile,on:!1}:e.tile,e.trial)}`;return l`
    ${e.label===void 0?h:l`<div class="ts-sub-h"><span>${e.label}</span>${t?m:h}</div>`}
    ${i===void 0||i.inRow===!0?h:yo(i,t)}
    <div class="ts-swatch-row">${qr(e.swatchesLabel,d,n,e.pickSwatch,g,f,e.trial,e.fold)}</div>
    ${c===void 0?h:l`<div class="hint ts-under">${c}</div>`}
    ${e.wrap(l`<div class="ts-no-alpha ts-custom" ?hidden=${!p} @input=${go} @change=${go}>${Z(Kr,e.custom.shown,e.custom.pick)}</div>`)}`}var we="In the page switcher",os="Switcher label (optional)",rs="Defaults to the page name",ss=["switcherIcon","switcherColor","switcherText","switcherDisplayMode","hideFromSwitcher"],cn="switcher-settings",xo=`${cn}:resetDot`;function So(e){return Li(e,ss,t=>{let n=X(t);return[n.switcherIcon,n.switcherColor,n.switcherText,n.switcherDisplayMode??"text",n.hideFromSwitcher]})}function To(e){let t=X(e);return t.hideFromSwitcher?"Hidden":t.switcherText??(t.switcherDisplayMode==="icon"?"Icon":"Shown")}function ln(e,t){return`${cn}:typed:${e.pageId.toUpperCase()}:${t}`}function sn(e,t){let n=e.uiState.get(ln(e,t));return typeof n=="string"?n:void 0}function as(){if(typeof document>"u")return null;let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e}function vo(e){let t=as(),n=typeof HTMLElement<"u"&&t instanceof HTMLElement?t.closest("[data-sw-field]")?.dataset.swField:void 0;for(let i of[...e.uiState.keys()])i.startsWith(`${cn}:typed:`)&&(n===void 0||i!==ln(e,n))&&e.uiState.delete(i)}function N(e,t,n=!1){let i=e.uiState.delete(xo);e.busy||e.edit(t,n&&!i?{typing:!0}:void 0)}function an(e,t,n){let i=ln(e,t),o=a=>typeof HTMLInputElement<"u"&&a instanceof HTMLInputElement&&a.type==="text"&&!a.closest(".alpha");return l`<div class="ts-typing" data-sw-field=${t}
    @input=${{capture:!0,handleEvent:a=>{o(a.target)&&e.uiState.set(i,a.target.value)}}}
    @click=${{capture:!0,handleEvent:a=>{!(a.target instanceof Element)||a.target.closest(".reset-dot")===null||(e.endCoalesce(),e.uiState.set(xo,!0))}}}
    @change=${a=>{let c=a.target;typeof HTMLInputElement>"u"||!(c instanceof HTMLInputElement)||(c.type==="color"&&e.endCoalesce(),c.type==="checkbox"&&(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate()))}}
    @focusout=${a=>{!o(a.target)||a.relatedTarget instanceof Node&&a.currentTarget.contains(a.relatedTarget)||(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate())}}>${n}</div>`}function ko(e){vo(e);let t=X(e.page),n=t.switcherDisplayMode??"text",i=Ft.map(s=>[s,s==="icon"?"Icon":"Name"]),o=Ye(e),r=t.hideFromSwitcher;return l`
    ${R("Hidden",t.hideFromSwitcher,s=>N(e,a=>Kt(a,e.pageId,s)),!1)}
    ${t.hideFromSwitcher?l`<div class="hint ts-under">The page stays on the ${o}. Only the switcher leaves it out.</div>`:h}
    ${r?h:$("Show as",i.some(([s])=>s===n)?n:"text",i,s=>N(e,a=>Ut(a,e.pageId,s)))}
    ${$o(e)}`}function $o(e){let t=e.page,n=X(t),i=n.switcherDisplayMode??"text",o=typeof t.name=="string"?t.name:"",r=p=>N(e,f=>Bt(f,e.pageId,p)),s=(p,f=!1)=>N(e,m=>Ai(m,e.pageId,p),f),a=Ye(e),c=Ei(t),d=n.hideFromSwitcher,u=i==="icon";return l`
    ${an(e,"switcherText",Ti(os,sn(e,"switcherText")??n.switcherText??"",p=>N(e,f=>Ci(f,e.pageId,p),!0),{placeholder:o}))}
    <div class="hint keep ts-under">${rs}</div>
    ${d?h:l`${u?l`<div class="ts-chips" role="group" aria-label="Switcher icon">
      <button type="button" class="pe-chip ${n.switcherIcon===void 0?"on":""}" aria-pressed=${n.switcherIcon===void 0?"true":"false"}
        title=${`The ${a} picks one from the page's first tile`} @click=${()=>N(e,p=>Bt(p,e.pageId,""))}>Automatic icon</button>
    </div>
    ${an(e,"switcherIcon",Fe({icons:e.icons,symbols:e.symbols,device:no(e),platform:e.platform},sn(e,"switcherIcon")??n.switcherIcon??"",r,"sw:switcher-icon",{emptyText:`Picked by the ${a}`,tint:n.switcherColor}))}`:h}
    ${bo({label:"Color",color:n.switcherColor,swatches:Jn(c,!1),swatchesLabel:`Color: ${jn(c)} colors`,pickSwatch:p=>s(p),default:{title:`The ${a} picks a color for each page`,on:n.switcherColor===void 0,pick:()=>s(void 0)},custom:{shown:sn(e,"switcherColor")??en(n.switcherColor),pick:p=>{p!==void 0&&s(p,!0)}},wrap:p=>an(e,"switcherColor",p)})}
    <div class="hint ts-under">Left empty, the ${a} picks the ${u?"icon and color":"color"} itself.</div>`}`}function cl(e,t,n){vo(e);let i=e.page,o=X(i),r=o.switcherDisplayMode??"text",s=o.hideFromSwitcher,a=typeof i.name=="string"?i.name:"",c=en(o.switcherColor),d=Ye(e);return l`<div class="sw-line" role="group" aria-label=${we}>
    <span class="sw-line-l">In the switcher</span>
    ${s?l`<span class="sw-line-off">Left out. The page stays on the ${d}.</span>`:l`
      <div class="seg sw-line-seg" role="radiogroup" aria-label="Show as">
        ${Ft.map(u=>l`<button type="button" role="radio" class=${u===r?"on":""} aria-checked=${u===r?"true":"false"}
          ?disabled=${e.busy} @click=${()=>{u!==r&&N(e,p=>Ut(p,e.pageId,u))}}>${u==="icon"?"Icon":"Name"}</button>`)}
      </div>
      <button type="button" class="sw-line-more ${t?"on":""}" aria-expanded=${t?"true":"false"} title="Its label, icon and color" @click=${n}>
        <i class=${c===void 0?"auto":""} style=${c===void 0?"":`background:${c}`} aria-hidden="true"></i>
        <span>${o.switcherText??a}</span>
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>`}
    <label class="pe-switch sw-line-hide" title="Leave the page out of the page switcher"><span>Hidden</span>
      <input type="checkbox" role="switch" .checked=${s} ?disabled=${e.busy}
        @change=${u=>N(e,p=>Kt(p,e.pageId,u.target.checked))} /></label>
  </div>
  ${t&&!s?l`<fieldset class="ts-body pe-switcher sw-line-x" ?disabled=${e.busy} aria-label=${we}>${$o(e)}</fieldset>`:h}`}function ye(e){return typeof e=="string"&&e.trim()!==""?e:void 0}function cs(e){let t={},n=ye(e.defaultAssistAgentId);n!==void 0&&(t.defaultAssistAgentId=n);let i=Array.isArray(e.defaultSpeakers)?e.defaultSpeakers.filter(r=>ye(r)!==void 0):[];i.length>0&&(t.defaultSpeakers=i);let o=ye(e.defaultTTSEngine);return o!==void 0&&(t.defaultTTSEngine=o),t}function ul(e){return e!==void 0&&e.revision>0&&ce(e.document)?e.document:void 0}function pl(e,t){return e!==void 0?cs(e):t?.voice}function hl(e){return(e!==void 0&&Array.isArray(e.phrases)?e.phrases:[]).filter(ce).filter(n=>typeof n.id=="string"&&n.id!=="").map(n=>({id:n.id,name:ye(n.label)?.trim()??ye(n.message)?.trim()??"New phrase"}))}var Mo="Set the voice defaults in Voice";function Ao(e,t,n,i,o,r,s=""){return l`<div class="mi-look">
    <div class="mi-look-title">${Si(e,t,n,c=>r(c),c=>i.find(([d])=>d===c)?.[1]??c)}</div>
    <div class="mi-pics ${s}" role="group" aria-label=${e} style=${`--n:${i.length}`}>
      ${i.map(([c,d])=>{let u=c===t;return l`<button type="button" class="mi-pic ${u?"on":""}" aria-pressed=${u?"true":"false"} aria-label=${`${e}: ${d}`}
          @click=${()=>{c!==t&&r(c)}}>${o(c)}<span class="mi-pic-name">${d}</span></button>`})}
    </div>
  </div>`}function it(e,t,n,i,o){return l`<div class="mi-switch">${R(e,t,n,i)}<div class="hint mi-switch-hint">${o}</div></div>`}function ls(e){return l`<div class="mi-wrap">${e}</div>`}function xe(e,t){return De(e).find(n=>n.key===t)}function dn(e,t){return typeof e=="number"&&typeof t=="number"?Math.abs(e-t)<1e-9:typeof e=="string"&&typeof t=="string"?e.toUpperCase()===t.toUpperCase():e===t}function Se(e,t,n){return De(t).some(i=>n.includes(i.key)&&Ve(e,t,i)&&!dn(j(e,t,i),i.default))}function be(e,t,n){let i=xe(t,n);if(i===void 0)return;let o=`style:${t}:${n}`;return{field:i,value:j(e.document,t,i),set:(r,s=!1)=>e.edit(a=>bi(a,t,n,r),s?o:void 0)}}function un(e){return typeof e.value=="number"?e.value:Number(e.field.default)}function ot(e,t){return t===void 0?h:he(e,un(t),n=>t.set(n,!0),{min:t.field.min??0,max:t.field.max??1,step:t.field.step??.01,def:Number(t.field.default)})}function Ro(e,t,n,i){if(t===void 0)return h;let o=t.value===!0?"on":"off",r=t.field.default===!0?"on":"off";return Ao(e,o,r,[["off",n[0]],["on",n[1]]],s=>i(s==="on"),s=>t.set(s==="on"))}var ds=["showIconBubble","backgroundDim","showNeonOutline","showContextLabel","glowIntensity"],Co=["entranceStyle","beamStyle","beamColor","beamIntensity","showFingerShadow"],Po=[[.4,"Light"],[.65,"Medium"],[1,"Full"]];function us(e){return l`<span class="mi-well mi-backdrop ${e?"glass":""}" aria-hidden="true">
    <span class="mi-tiles"><i></i><i></i><i></i><i></i></span><span class="mi-veil"></span>
    <span class="mi-ring"><i></i><i></i><i></i></span>
  </span>`}function ps(e){return l`<span class="mi-well mi-buttons ${e?"neon":""}" aria-hidden="true"><i></i><i></i><i></i></span>`}function hs(e){if(e===void 0)return h;let t=un(e),n=(e.field.presets??Po.map(([o,r])=>({value:o,label:r}))).map(o=>[String(o.value),Po.find(([r])=>dn(r,o.value))?.[1]??o.label]),i=n.find(([o])=>dn(Number(o),t))?.[0]??"";return l`${$("How dark",i,n,o=>e.set(Number(o)),{def:String(e.field.default)})}
    ${ot("Exact",e)}`}function Eo(e,t={}){let n=i=>be(e,"quickAction",i);return l`
    ${Ro("Behind the ring",n("showIconBubble"),["Solid","Glass"],us)}
    ${hs(n("backgroundDim"))}
    ${Ro("Buttons",n("showNeonOutline"),["Plain","Neon"],ps)}
    ${t.names===!1?h:pn(e)}
    ${ot("Glow",n("glowIntensity"))}`}var Lo=ds.filter(e=>e!=="showContextLabel"),Ho=["showContextLabel"];function pn(e){let t=be(e,"quickAction","showContextLabel");return t===void 0?h:it("Names under the buttons",t.value===!0,n=>t.set(n),t.field.default===!0,"Each slot's name shows under its button.")}function Oo(e){let t=xe("quickAction","showContextLabel");return t===void 0?"":j(e,"quickAction",t)===!0?"Shown under buttons":"Hidden under buttons"}function Io(e){let t=n=>{let i=xe("quickAction",n);return i===void 0?void 0:j(e,"quickAction",i)};return`${t("showIconBubble")===!0?"Glass":"Solid"}, ${t("showNeonOutline")===!0?"Neon":"Plain"} buttons`}function fs(){let e=G("BeamStyle");return[...e.filter(([t])=>t==="none"),...e.filter(([t])=>t!=="none")]}function ms(e){let t=A``;switch(e){case"sectorWedge":t=A`<path class="b soft" d="M9 14 L33 5 A10 10 0 0 1 33 23 Z" />`;break;case"auroraWash":t=A`<path class="b faint" d="M9 14 C17 4 25 4 33 14 C25 24 17 24 9 14 Z" /><path class="b soft" d="M9 14 C18 9 25 9 33 14 C25 19 18 19 9 14 Z" />`;break;case"radiantBloom":t=A`<circle class="b faint" cx="33" cy="14" r="9" /><circle class="b soft" cx="33" cy="14" r="6" /><path class="l" d="M9 14 H27" />`;break;case"ripplePulse":t=A`<circle class="r" cx="33" cy="14" r="6" /><circle class="r faint" cx="33" cy="14" r="9.5" /><path class="l dash" d="M9 14 H26" />`;break;case"wakeWave":t=A`<path class="l" d="M9 14 Q13 8 17 14 T25 14 T33 14" /><path class="l faint" d="M9 17 Q13 11 17 17 T25 17 T33 17" />`;break}return l`<span class="mi-well mi-beam" aria-hidden="true"><svg viewBox="0 0 42 28" width="42" height="28">
    ${t}<circle class="dot" cx="9" cy="14" r="2.6" /><circle class="dot" cx="33" cy="14" r="3.4" />
  </svg></span>`}function gs(e,t){if(t===void 0||!Ve(e.document,"quickAction",t.field))return h;let n=typeof t.value=="string"?t.value:String(t.field.default),i=t.field.swatches;return l`<div class="ts-no-alpha">${Z("Beam color",n,o=>{o!==void 0&&t.set(o,!0)},!1,String(t.field.default))}</div>
    ${i===void 0?h:l`<div class="ts-swatch-row"><div class="ts-swatches" role="group" aria-label="Beam color">
      ${i.map(o=>{let r=o.toUpperCase()===n.toUpperCase();return l`<button type="button" class="ts-swatch ${r?"on":""}" aria-pressed=${r?"true":"false"} title=${o} aria-label=${o}
          style=${`--sw:${o}`} @click=${()=>t.set(o)}></button>`})}</div></div>`}`}function _o(e){let t=s=>be(e,"quickAction",s),n=t("entranceStyle"),i=t("beamStyle"),o=t("beamIntensity"),r=t("showFingerShadow");return l`
    ${n===void 0?h:ls($("Opening",String(n.value),G("EntranceStyle"),s=>n.set(s),{def:String(n.field.default)}))}
    ${i===void 0?h:Ao("Beam from your finger to the slot",String(i.value),String(i.field.default),fs(),ms,s=>i.set(s),"beams")}
    ${gs(e,t("beamColor"))}
    ${o===void 0||!Ve(e.document,"quickAction",o.field)?h:ot("Beam strength",o)}
    ${r===void 0?h:it("Finger shadow",r.value===!0,s=>r.set(s),r.field.default===!0,"A soft dark spot where your finger rests.")}`}function No(e){let t=s=>{let a=xe("quickAction",s);return a===void 0?"":String(j(e,"quickAction",a))},n=(s,a)=>G(s).find(([c])=>c===a)?.[1]??a,i=t("beamStyle"),o=t("entranceStyle");return`${o==="none"?"No opening motion":`Opening ${n("EntranceStyle",o).toLowerCase()}`}, ${i==="none"?"no beam":`${n("BeamStyle",i).toLowerCase()} beam`}`}var Do=["glowIntensity","selectedScale"];function te(e){return Math.round(e*1e3)/10}function Vo(e){let t=be(e,"pageSwitcher","glowIntensity"),n=be(e,"pageSwitcher","selectedScale");return l`${ot("Glow",t)}
    ${n===void 0?h:he("Picked page size",te(un(n)),i=>n.set(Math.round(i*100)/1e4,!0),{min:te(n.field.min??1),max:te(n.field.max??1.5),step:te(n.field.step??.05),def:te(Number(n.field.default)),unit:"%",format:i=>`${Math.round(i)}%`})}`}function Fo(e){let t=xe("pageSwitcher","selectedScale"),n=t===void 0?void 0:j(e,"pageSwitcher",t);return typeof n=="number"?`Picked page ${Math.round(te(n))}%`:""}function nt(e,t,n,i){return e.render(t,n,i)??l`<span class="mi-glyph-dot" style=${`background:${i}`}></span>`}var Bo=["light","switch","lock","cover","climate","media_player"],ws={media_player:"Media player"};function Uo(e,t,n,i,o){let r=n.some(a=>a.domain===t),s=r?[["","Pick another type"],...i]:[...i];return l`<div class="mi-pics mi-types" role="group" aria-label="Types">
      ${n.map(a=>{let c=a.domain===t,d=ws[a.domain]??a.label;return l`<button type="button" class="mi-pic mi-type ${c?"on":""}" aria-pressed=${c?"true":"false"} data-type=${a.domain}
          @click=${()=>{c||o(a.domain)}}><span class="mi-icon-well" aria-hidden="true">${nt(e,a.icon,16,a.color)}</span><span class="mi-pic-name">${d}</span></button>`})}
    </div>
    ${I("More types",r?"":t,s,a=>{a!==""&&a!==t&&o(a)},{snapBack:!0})}`}function Ko(e,t,n,i){return l`<div class="mi-acts">${n.map(o=>l`<div class="mi-act-group" role="group" aria-label=${o.heading}>
    <div class="mi-act-h">${o.heading}</div>
    <div class="mi-act-grid">${o.tiles.map(r=>{let s=r.raw===t,a=!s&&r.why!==void 0;return l`<button type="button" class="mi-act ${s?"on":""}" aria-pressed=${s?"true":"false"} ?disabled=${a} data-action=${r.raw}
        title=${r.why??h} @click=${()=>{s||i(r.raw)}}>
        <span class="mi-icon-well" aria-hidden="true">${nt(e,r.icon,14,r.color)}</span>
        <span class="mi-act-t"><span class="mi-act-name">${r.label}</span>
          ${r.why===void 0||s?h:l`<small class="mi-act-why">${r.why}</small>`}</span>
      </button>`})}</div>
  </div>`)}</div>`}var ys=[["topLeft","topCenter","topRight"],["leftCenter",null,"rightCenter"],["bottomLeft","bottomCenter","bottomRight"]];function Wo(e){return e.here?e.holder===void 0?`${e.label}, here now`:`${e.label}, here now, shared with ${e.holder.name}`:e.holder===void 0?`${e.label}, move here`:`${e.label}, swap with ${e.holder.name}`}function jo(e,t,n,i){let o=new Map(n.map(s=>[s.position,s])),r=s=>{if(s===null)return l`<span class="mi-where-finger" aria-hidden="true"><i></i></span>`;let a=o.get(s);if(a===void 0)return l`<span class="mi-where-cell" aria-hidden="true"></span>`;let c=a.here?"here":a.holder===void 0?"free":"held",d=a.here?nt(e,t.icon,14,t.color):a.holder===void 0?E("plus"):nt(e,a.holder.icon,13,a.holder.color);return l`<button type="button" class="mi-where-cell ${c}" data-place=${s} aria-label=${Wo(a)} title=${Wo(a)}
      aria-current=${a.here?"true":"false"} style=${a.here?`--c:${t.color}`:h}
      @click=${()=>{a.here||i(s)}}>${d}</button>`};return l`<div class="mi-where">
    <div class="mi-where-ring" role="group" aria-label="Place on the ring">${ys.map(s=>s.map(r))}</div>
    <p class="hint mi-where-note">Click a place to move it there. A place that holds another slot swaps with it.</p>
  </div>`}var bl=Re`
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
`;var D=qe.routing;function hn(e){return D.actions.find(t=>t.action===e)}function q(e){return hn(e)?.keys??[]}function W(e){return Object.hasOwn(D.keys,e)?D.keys[e]:void 0}function ie(e){return ce(e.voiceConfig)?e.voiceConfig:{}}function bs(e,t){let n=D.legacy[`${e}.${t}`];return n===void 0?t:/reads as (\w+)/.exec(n)?.[1]??t}function V(e,t){let n=W(t);if(n===void 0)return;let i=Object.hasOwn(e,t)?e[t]:void 0;switch(n.type){case"enum":{let o=D.enums[n.enum??""]??[];return typeof i=="string"&&o.includes(i)?bs(t,i):n.default}case"bool":return typeof i=="boolean"?i:n.default;case"int":{if(typeof i!="number"||!Number.isFinite(i))return n.default;let[o,r]=n.clamp??[-1/0,1/0];return Math.min(r,Math.max(o,Math.round(i)))}case"entity":return typeof i=="string"?i.trim():n.default;case"array":return Array.isArray(i)?i.filter(o=>typeof o=="string"):n.default}}function Yo(e,t){let n=W(t)?.shownWhen;if(n===void 0)return!0;let i=/^(\w+) is (not )?(.+)$/.exec(n.trim());if(i===null)return!0;let o=V(e,i[1]),r=i[3].split(/\s+or\s+/).map(a=>a.trim()),s=typeof o=="string"&&r.includes(o);return i[2]===void 0?s:!s}function rt(e,t){let n=W(t);if(n?.type!=="enum")return[];let i=D.labels[n.enum??""]??{},o=D.offered[t]??D.enums[n.enum??""]??[],r=V(e,t);return(typeof r=="string"&&!o.includes(r)?[r,...o]:o).map(a=>[a,i[a]??a])}function qo(e){return W(e)?.label??xs[e]??e}var xs={assistAutoSendOnPause:"Send When I Pause",broadcastImmediateListen:"Start Listening Immediately"};function fn(e,t,n){let i=W(t);if(i===void 0)return e;let o;switch(i.type){case"enum":if(typeof n!="string"||!rt(e,t).some(([s])=>s===n))return e;o=n;break;case"bool":if(typeof n!="boolean")return e;o=n;break;case"int":{if(typeof n!="number"||!Number.isFinite(n))return e;let[s,a]=i.clamp??[-1/0,1/0];o=Math.min(a,Math.max(s,Math.round(n)));break}case"entity":{if(n!==void 0&&typeof n!="string")return e;let s=(n??"").trim();if(s==="")return Gt(e,t);o=s;break}case"array":{if(!Array.isArray(n)||!n.every(a=>typeof a=="string"))return e;let s=[...new Set(n.map(a=>a.trim()).filter(a=>a!==""))];if(s.length===0)return Gt(e,t);o=s;break}}return(Object.hasOwn(e,t)?vt(e[t],o):vt(V(e,t),o))?e:ze(e,t,o)}function zo(e,t,n,i){let o=V(e,t),r=Array.isArray(o)?o:[];return i===r.includes(n)?e:fn(e,t,i?[...r,n]:r.filter(s=>s!==n))}function Ss(e,t){switch(e.fallsBackTo){case"defaultAssistAgentId":return t?.agent;case"defaultTTSEngine":return t?.engine;case"defaultSpeakers":return t?.speakers;default:return}}function Ts(e,t){let n=W(t);if(n?.fallsBackTo===void 0)return!1;let i=n.fallsBackWhen;if(i===void 0)return!0;let o=t.startsWith("assist")?"assistReplyOutputMode":t.startsWith("speakMessage")?"speakMessageOutputMode":"broadcastTargetMode",r=V(e,o);return typeof r=="string"&&i.includes(r)}function mn(e,t,n,i){let o=W(t);if(o===void 0)return"None";if(!Ts(e,t))return o.type==="array"?"None":"Not set";if(n===void 0)return"Default";let r=Ss(o,n);return typeof r=="string"&&r.trim()!==""?`Default (${i(r.trim())})`:Array.isArray(r)&&r.length>0?`Default (${r.map(i).join(", ")})`:o.fallsBackTo==="defaultAssistAgentId"?"Default (Home Assistant default)":"Default (Not set)"}function Jo(e){return Array.isArray(e)?e.filter(t=>typeof t=="string"):[]}function ne(e,t){let n=t.toUpperCase();return e.some(i=>i.toUpperCase()===n)}function st(e,t,n){let i=Jo(t),o=Jo(n);return e.filter(r=>!ne(i,r)&&(o.length===0||ne(o,r)))}function vs(e,t){return{hiddenPhraseIds:e.filter(n=>!ne(t,n)),knownPhraseIds:e.slice()}}function Go(e,t,n,i){if(!ne(t,n))return e;let o=st(t,e.hiddenPhraseIds,e.knownPhraseIds);if(ne(o,n)===i)return e;let r=i?t.filter(a=>ne(o,a)||a.toUpperCase()===n.toUpperCase()):o.filter(a=>a.toUpperCase()!==n.toUpperCase()),s=vs(t,r);return ze(ze(e,"hiddenPhraseIds",s.hiddenPhraseIds),"knownPhraseIds",s.knownPhraseIds)}function Zo(e){if(e!==void 0)return{agent:e.defaultAssistAgentId,engine:e.defaultTTSEngine,speakers:e.defaultSpeakers??[]}}function ks(e,t,n,i,o){return Ie(e,t,n,r=>{if(!q(x(r)).includes(i))return r;let s=ie(r),a=fn(s,i,o);return a===s?r:kt(r,"voiceConfig",a)})}function $s(e,t,n,i,o,r){return Ie(e,t,n,s=>{if(!q(x(s)).includes(i))return s;let a=ie(s),c=zo(a,i,o,r);return c===a?s:kt(s,"voiceConfig",c)})}function Ms(e,t,n,i,o,r){return Ie(e,t,n,s=>x(s)==="ttsMenu"?Go(s,i,o,r):s)}function Xo(e){return Object.keys(ie(e)).some(t=>q(x(e)).includes(t))}function Qo(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function Rs(e,t,n,i){let o=Ui(e.hass.states),r=jt(o,n),s=a=>R(a.missing?`${a.entityId} (not found)`:a.name,n.includes(a.entityId),c=>i(a.entityId,c));return l`<div class="me-sub-h">${t}</div>
    <div class="me-voice-list" role="group" aria-label=${t}>
      ${r.length===0?l`<div class="hint">No media players in Home Assistant.</div>`:r.map(s)}
    </div>`}function Ps(e,t,n,i){let o=W(n),r=Zo(e.voice?.defaults),s=o?.domain==="conversation"?Fi(e.hass.states):Bi(e.hass.states,Object.keys(e.hass.services?.tts??{}),void 0),a=jt(s,i===""?[]:[i]);return[["",mn(t,n,r,d=>a.find(u=>u.entityId===d&&!u.missing)?.name??Qo(e.hass,d))],...a.map(d=>[d.entityId,d.missing?`${d.entityId} (not found)`:d.name])]}function Ws(e,t,n,i,o){let r=W(o);if(r===void 0||!Yo(i,o))return h;let s=qo(o),a=V(i,o),c=(d,u)=>e.edit(p=>ks(p,t,n,o,d),u);switch(r.type){case"enum":return I(s,String(a),rt(i,o),d=>c(d),{snapBack:!0,def:String(r.default)});case"bool":return R(s,a===!0,d=>c(d),r.default);case"int":{let d=typeof a=="number"?a:Number(r.default),u=qe.volume,[p,f]=r.clamp??[u.min,u.max];return l`${he(s,d,m=>c(m,`slot:${n}:${o}`),{min:p,max:f,step:u.step,def:Number(r.default),format:m=>`${Math.round(m)}${u.unit}`})}
        <div class="ts-after">${u.presets.map(m=>l`<button type="button" class="pe-chip ${m.value===d?"on":""}"
          aria-pressed=${m.value===d?"true":"false"} @click=${()=>c(m.value)}>${m.label} ${m.value}%</button>`)}</div>`}case"entity":{let d=typeof a=="string"?a:"";return I(s,d,Ps(e,i,o,d),u=>c(u===""?void 0:u),{snapBack:!0})}case"array":{let d=Array.isArray(a)?a:[],u=Zo(e.voice?.defaults),p=r.whenBlank!==void 0?`None picked: ${r.whenBlank}.`:r.fallsBackTo!==void 0?`None picked: ${mn(i,o,u,f=>Qo(e.hass,f))}.`:"None picked.";return l`${Rs(e,s,d,(f,m)=>e.edit(w=>$s(w,t,n,o,f,m)))}
        <div class="hint ${d.length===0&&r.fallsBackTo===void 0&&r.whenBlank===void 0?"warn":""}">${d.length===0?p:`${d.length} picked.`}</div>`}}}function As(e,t,n){let i=typeof n.id=="string"?n.id:"",o=ie(n),r=q(x(n));return l`${e.voice?.defaults===void 0?l`<div class="hint">${Mo}.</div>`:h}
    ${r.map(s=>Ws(e,t,i,o,s))}`}function Cs(e,t,n){let i=typeof n.id=="string"?n.id:"",o=e.voice?.phrases;if(o===void 0)return l`<div class="hint">No voice settings saved for this watch yet. Save them once in Voice to pick the phrases this slot shows.</div>`;if(o.length===0)return l`<div class="hint">No phrases yet. Add them in Voice.</div>`;let r=o.map(u=>u.id),s=st(r,n.hiddenPhraseIds,n.knownPhraseIds),a=Array.isArray(n.knownPhraseIds)?n.knownPhraseIds.filter(u=>typeof u=="string"):[],c=a.length>0&&r.some(u=>!a.some(p=>p.toUpperCase()===u.toUpperCase())),d=u=>s.some(p=>p.toUpperCase()===u.toUpperCase());return l`<div class="me-sub-h">${hn("ttsMenu")?.slotLabel??"Phrase List"}</div>
    <div class="me-voice-list" role="group" aria-label="Phrases this slot shows">
      ${o.map(u=>R(u.name,d(u.id),p=>e.edit(f=>Ms(f,t,i,r,u.id,p))))}
    </div>
    <div class="hint">${s.length===0?"No phrase shows: the list on the watch is empty.":`${s.length} of ${o.length} show on the watch.`}</div>
    ${c?l`<div class="hint">A phrase added after this slot's list was set stays hidden here until it is ticked.</div>`:h}`}function gn(e,t,n){let i=x(n);if(i==="ttsMenu")return Cs(e,t,n);if(q(i).length>0)return As(e,t,n)}function er(e,t){let n=x(t);if(n==="ttsMenu"){let s=e.voice?.phrases;return s===void 0?"":`${st(s.map(c=>c.id),t.hiddenPhraseIds,t.knownPhraseIds).length} of ${s.length} phrases`}let i=ie(t),o=q(n)[0];if(o===void 0)return"";let r=V(i,o);return rt(i,o).find(([s])=>s===r)?.[1]??""}var or=[["anywhere","Anywhere menu"],["entity","Entity quick menu"],["switcher","Page switcher"]];function Gl(e){return e==="entity"?["entity"]:["anywhere","switcher"]}var rr="Each page's icon, color and name are set here: pick a page in the Pages card.",Es="Pick a page in the Pages card to set how it shows here.",Ls={anywhere:"Opens on any screen. Your shortcuts for the whole watch.",entity:"Opens over a tile. Controls for that kind of thing.",switcher:"Jumps to another page. Set how each page shows."},Hs={anywhere:"Opens on any screen. Each place around the ring holds one slot.",entity:"Opens over a tile. Each type of entity has its own menu, and an entity can have a menu of its own.",switcher:rr},Os="Click a slot or its label to edit it. Click anywhere else for the menu's look.",sr=.36,ar=44,cr=22;function Zl(e,t){let n=Math.min(e.width,e.height),i=o=>Math.round(o*1e4)/1e4;return{x:i(.5+(t.x-.5)*n/e.width),y:i(.5+(t.y-.5)*n/e.height)}}function Is(e,t,n=sr){let i=(270-e*360/Math.max(1,t))*Math.PI/180,o=r=>Math.round(r*1e4)/1e4;return{x:o(.5+n*Math.cos(i)),y:o(.5+n*Math.sin(i))}}var lr="wrist-assistant-panel.menus.zoom.v1";function Xl(e=Ot()){try{let t=e?.getItem(lr);if(t==null||t==="")return;let n=Number(t);return io.includes(n)?n:void 0}catch{return}}function Ql(e,t=Ot()){try{t?.setItem(lr,e===void 0?"":String(e))}catch{}}var _s="#26a69a",Ns=b.complication;function Te(e,t,n){return`${e} ${e===1?t:n}`}function oe(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function dr(e,t){return{entityId:t,displayName:t===""?"":oe(e,t),domain:Oe(t)}}function Ds(e,t,n,i){return e.icons.render(t,n,i)??l`<span class="me-glyph-dot" style=${`background:${i}`}></span>`}function se(e){return K(x(e))===void 0?{icon:de.unknownActionIcon,color:de.unknownActionColor}:{icon:typeof e.icon=="string"&&e.icon!==""?e.icon:"circle",color:typeof e.color=="string"?e.color:"#FFFFFF"}}function ur(e){let t=x(e);if(t==="triggerEntity"){let i=ue(e).entityId;return Mt(Oe(typeof i=="string"?i:""))}let n=K(t);return n===void 0?void 0:{icon:n.icon,color:n.color}}function M(e,t){return e.toUpperCase()===t.toUpperCase()}function Vs(e,t){return e.toUpperCase()===t.toUpperCase()}function Fs(e,t){let n=x(t),i=ue(t),o=K(n);for(let r of o?.payload??[]){let s=i[r.key];if(!(typeof s!="string"||s==="")){if(r.type==="entity")return oe(e.hass,s);if(r.target==="page")return e.targets.pages.find(a=>M(a.id,s))?.name??"A page not in the pages";if(r.target==="statusPage")return e.targets.statusPages.find(a=>M(a.id,s))?.name??"A status page";if(r.target==="httpAction")return e.targets.httpActions.find(a=>M(a.id,s))?.name??"An HTTP action";if(r.target==="ttsPhrase"){let a=e.targets.phrases;return a?.find(c=>M(c.id,s))?.name??(a===void 0?"A phrase":"A phrase that is gone")}}}}function bn(e,t){return Fs(e,t)??He(x(t))}function re(e){return pe(e)?.label??e}var pr="me:menu",hr="me:er:mode",fr="me:er:domain",yn="me:er:entity",wn="me:er:add";function H(e){let t=e.uiState.get(pr);return t==="entity"||t==="switcher"?t:"anywhere"}function mr(e,t){t!==H(e)&&e.uiState.delete(ve),e.uiState.set(pr,t),e.requestUpdate()}function ed(e,t){for(let n of[...e.uiState.keys()])n.startsWith(Sr)&&e.uiState.delete(n);e.uiState.delete(ve),mr(e,t)}var ve="me:sw:page";function gr(e){return e.switcherRows??e.switcherPages.map(t=>({...t,hidden:!1}))}function ke(e){if(H(e)!=="switcher")return;let t=e.uiState.get(ve);if(typeof t=="string")return gr(e).find(n=>M(n.id,t))}function xn(e,t){t===void 0?e.uiState.delete(ve):e.uiState.set(ve,t),e.requestUpdate()}function wr(e){let t=ke(e);return t===void 0?void 0:e.switcherSettings?.(t.id)}function Bs(e){return or.find(([t])=>t===e)?.[1]??e}function yr(e){return e.uiState.get(hr)==="entity"?"entity":"domain"}function br(e){let t=e.uiState.get(fr);return typeof t=="string"&&pe(t)!==void 0?t:"light"}function xr(e){let t=Ht(e.document),n=e.uiState.get(yn);return typeof n=="string"&&t.includes(n)?n:t[0]}function $e(e){switch(H(e)){case"anywhere":return z;case"entity":return at(e);case"switcher":return}}function at(e){if(yr(e)==="domain")return{list:"domain",domain:br(e)};let t=xr(e);return t===void 0?void 0:{list:"entity",entityId:t}}function td(e,t){return t.list==="anywhere"?"Anywhere menu":t.list==="domain"?`${re(t.domain)} menu`:`${oe(e.hass,t.entityId)} menu`}var Sr="me:sel:";function Tr(e){return`${Sr}${ei(e)}`}function Sn(e,t){let n=e.uiState.get(Tr(t));if(typeof n=="string")return O(e.document,t).find(i=>M(k(i),n))}function ct(e,t,n){e.uiState.set(Tr(t),n),e.requestUpdate()}function nd(e){if(ke(e)!==void 0)return xn(e,void 0),!0;let t=$e(e);return t===void 0||Sn(e,t)===void 0?!1:(ct(e,t,void 0),!0)}function Us(e,t,n){let i;e.edit(o=>{let r=si(o,t,{...n===void 0?{}:{position:n},targets:e.targets});return i=r.id,r.document}),i!==void 0&&ct(e,t,i)}function tr(e){let n=(i,o)=>Math.round((o+(i-.5)/sr*8)*100)/100;return l`<span class="thumb me-ring-thumb" aria-hidden="true"><svg viewBox=${`0 0 ${ar} ${cr}`}>
    <circle cx="22" cy="11" r=${8} class="me-thumb-track"></circle>
    ${e.map(i=>A`<circle cx=${n(i.x,22)} cy=${n(i.y,11)} r="2.2" fill=${i.color}></circle>`)}
  </svg></span>`}function Ks(e,t){return t===void 0?[]:O(e.document,t).flatMap(n=>{if(n.isVisible===!1)return[];let i=ni(typeof n.position=="string"?n.position:"");return i===void 0?[]:[{...i,color:se(n).color}]})}function js(e,t){if(t==="switcher")return Te(e.switcherPages.length,"page","pages");let n=t==="anywhere"?z:at(e);return n===void 0?"none yet":Te(O(e.document,n).length,"slot","slots")}function Js(e,t){if(t==="switcher"){let n=e.switcherPages;return tr(n.map((i,o)=>({...Is(o,n.length),color:i.color})))}return tr(Ks(e,t==="anywhere"?z:at(e)))}var Ys="Round shortcut menus on your watch. Each opens with its own gesture. Pick one to see how it opens, then click its slots to choose what they do.",qs="Each kind is its own menu. A device keeps one of each.";function id(e){let t=H(e);return l`<nav class="me-rail me-menus-card" aria-label="Menus" title=${Ys}>
    <div class="me-rail-list me-menu-list" role="list">
      ${or.filter(([n])=>e.sections===void 0||e.sections.includes(n)).map(([n,i])=>{let o=n===t,r=()=>{o||mr(e,n)};return l`<div class="me-rail-row me-menu-row ${o?"on":""}" data-menu=${n} role="listitem" tabindex="0"
          aria-current=${o?"true":"false"} aria-label=${i} title=${Ls[n]} style=${`--h:${ro[n]}`}
          @click=${r}
          @keydown=${s=>{s.target!==s.currentTarget||s.key!=="Enter"&&s.key!==" "||(s.preventDefault(),r())}}>
          <span class="me-rail-ic" aria-hidden="true">${E(so[n])}</span>
          <span class="me-rail-t"><b>${i}</b><small class="me-menu-count">${js(e,n)}</small></span>
          ${Js(e,n)}
        </div>`})}
    </div>
    <p class="me-rail-note">${qs}</p>
  </nav>`}function vr(e,t,n){return l`<span class="thumb me-thumb" style=${`--c:${n}`} aria-hidden="true"><span class="me-thumb-glyph">${Ds(e,t,14,n)}</span></span>`}function nr(e,t){return t===void 0||t.list==="anywhere"?"By entity: none has a menu of its own yet":t.list==="domain"?`${re(t.domain)} menu, by type`:`${oe(e.hass,t.entityId)}'s own menu`}function zs(e){return e.hidden?"Not in the switcher":e.text===void 0?"Shown as its icon":e.text===e.name?"Shown by name":`Shown as ${e.text}`}function Gs(e,t,n){let i=n!==void 0&&M(n.id,t.id),o=zs(t),r=()=>xn(e,t.id);return l`<div class="layer me-page-row ${i?"hl":""} ${t.hidden?"dim":""}" data-page=${t.id} style=${`--k:${t.color}`}
    role="listitem" tabindex="0" aria-current=${i?"true":"false"} aria-label=${t.name}
    title=${`${t.name} \xB7 ${o}`}
    @click=${s=>{s.target instanceof Element&&s.target.closest("button")||r()}}
    @keydown=${s=>{s.target!==s.currentTarget||s.key!=="Enter"&&s.key!==" "||(s.preventDefault(),r())}}>
    <span class="grip" aria-hidden="true"></span>
    ${vr(e,t.icon,t.color)}
    <span class="name"><b><span class="nm-t">${t.name}</span></b><small>${o}</small></span>
    <span class="right"><span class="badges">${t.hidden?l`<span class="badge">hidden</span>`:h}</span></span>
  </div>`}function Zs(e){let t=gr(e),n=ke(e),i=t.filter(o=>o.hidden).length;return l`<section class="card lc me-slots-card" aria-label="Pages"
    style=${`--c: var(--wa-lc-layers, #4a7fe8); --thumb-w: ${ar}px; --thumb-h: ${cr}px`}>
    <div class="lc-head">
      <span class="swatch">${E("pages")}</span><span class="lc-title">Pages</span>
      <span class="lc-sub">${Te(t.length,"page","pages")}${i===0?"":`, ${i} hidden`}</span>
    </div>
    ${t.length===0?l`<div class="lc-note">No page shows in the switcher.</div>`:l`<div class="layers me-page-list" role="list">${t.map(o=>Gs(e,o,n))}</div>`}
  </section>`}function od(e){return H(e)==="switcher"?Zs(e):h}function rd(e){if(H(e)==="switcher")return[Te(e.switcherPages.length,"page","pages")];let t=$e(e);if(t===void 0)return[nr(e,t)];let n=Te(O(e.document,t).length,"slot","slots");return t.list==="anywhere"?[n]:[nr(e,t),n]}function sd(e){return H(e)==="switcher"?rr:$e(e)===void 0?"Add an entity in the menu's settings to give it a menu of its own.":Os}function Xs(e){let t=ke(e),n=wr(e);if(t!==void 0&&n!==void 0)return{context:`page:${t.id}`,specs:[Qs(e,n)]};let i=$e(e),o=i===void 0?void 0:Sn(e,i);if(o!==void 0&&i!==void 0)return{context:`slot:${k(o)}`,specs:ma(e,i,o)};let r=H(e);return{context:`menu:${r}`,specs:xa(e,r)}}function ad(e){let t=H(e),n=Bs(t),i=$e(e),o=i===void 0?void 0:Sn(e,i),r=ke(e),s=wr(e),{context:a,specs:c}=Xs(e),d=c.filter(m=>m!==h&&m.body!==h).map(m=>m.key),u=d.some(m=>Bn(e.uiState,m)),p,f=h;if(r!==void 0&&s!==void 0)p=l`<div class="crumbs"><button class="root" title="The switcher's own style" @click=${()=>xn(e,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${Ns}`}>Page</span><span class="nm" title=${r.name}>${r.name}</span></div>`;else if(o===void 0||i===void 0)p=l`<div class="crumbs"><span class="kchip" style=${`--k:${_s}`}>Menu</span><span class="nm" title=${Hs[t]}>${n}</span></div>`,f=l`<p class="me-menu-note me-pick-note">${t==="switcher"?Es:ba}</p>`;else{let m=bn(e,o),w=k(o);p=l`<div class="crumbs"><button class="root" title="Edit the menu" @click=${()=>ct(e,i,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${se(o).color}`}>Slot</span><span class="nm me-name" title=${`${m}. A slot is named by what it runs, else by its action.`}>${m}</span></div>`,f=l`<div class="me-acts">
      <button type="button" class="pe-btn pe-danger" ?disabled=${e.busy} title="Remove this slot from the menu"
        @click=${()=>e.edit(g=>ai(g,i,w))}>${E("delete")}<span>Remove</span></button>
    </div>`}return l`<div class="insp-head me-insp-head">
      ${p}
      ${d.length<2?h:l`<button class="expand icon" title=${u?"Fold every section":"Open every section"} aria-label=${u?"Fold all":"Open all"}
        @click=${()=>{for(let m of d)e.uiState.set(m,!u);e.requestUpdate()}}>${E(u?"foldAll":"unfoldAll")}</button>`}
    </div>
    <div class="insp-body me-insp">${Kn(e.uiState,c,a,()=>e.requestUpdate(),"me-ff")}${f}</div>`}function Qs(e,t){let n=t.page;return{key:"mf:page",title:we,short:"Switcher",icon:"watch",hue:S.page,summary:To(n),changed:So(n),body:l`<fieldset class="ts-body me-body" ?disabled=${e.busy} aria-label=${we}>${ko(t)}</fieldset>`}}var ea={triggerMode:"Mode",confirmOnRelease:"Confirm on release",showBanner:"Show banner",bannerSeconds:"Banner seconds",openOnRelease:"Open on release",instanceSwitchBehavior:"Behavior",phraseId:"Phrase"};function kr(e,t){return t.key==="entityId"?t.target==="httpAction"?"HTTP action":e==="runScene"?"Scene":e==="runScript"?"Script":"Entity":t.key==="pageId"?t.target==="statusPage"?"Status page":"Page":ea[t.key]??t.key}var ta={navigation:"Go around",quickAction:"Do something",information:"Show something",remote:"Remote control"};function na(e,t){if(t==="entityControl"){let n=ti(e)??"all";return n==="all"?"Any entity":re(n)}return ta[t]??qn(t)}function ia(e,t,n){let i=x(n),o=ri(t),r=a=>{let c=K(a),d=c===void 0?{icon:de.unknownActionIcon,color:de.unknownActionColor}:c,u=a===i?void 0:zn(a,e.targets);return{raw:a,label:He(a),icon:d.icon,color:d.color,...u===void 0?{}:{why:u}}};return[...o.some(a=>a.actions.includes(i))?[]:[{heading:"Now",tiles:[r(i)]}],...o.map(a=>({heading:na(t,a.category),tiles:a.actions.map(r)}))]}function oa(e){return e.needsSetup===!0?`${e.name} (needs setup)`:e.source==="iphone"?`${e.name} (on the iPhone)`:e.name}function ir(){return l`<button type="button" class="link" @click=${oo}>Open HTTP actions</button>`}function ra(e,t,n){let i=t.find(o=>M(o.id,n));return i?.source==="home"&&i.needsSetup===!0?l`<div class="hint warn ts-under">Needs setup. ${ir()}</div>`:e.httpLibrary!==void 0&&t.length===0?l`<div class="hint ts-under">${Ue} ${ir()}</div>`:!e.catalogKnown&&e.httpLibrary!=="held"?l`<div class="hint ts-under">No HTTP actions to list yet.</div>`:h}function sa(e,t,n,i,o){let r=k(n),s=ue(n)[o.key],a=typeof s=="string"?s:"",c=o.target==="page"?e.targets.pages:o.target==="statusPage"?e.targets.statusPages:o.target==="ttsPhrase"?e.targets.phrases??[]:e.targets.httpActions,d=a===""||c.some(g=>M(g.id,a)),u=g=>e.edit(T=>Ct(T,t,r,o.key,g===""?void 0:g)),p=o.target==="statusPage"&&e.statusPagesKnown===!0,f=o.target==="httpAction"&&e.httpLibrary==="held"&&!e.catalogKnown,m=o.target==="page"?"A page that is gone":o.target==="ttsPhrase"?e.targets.phrases===void 0?"A phrase not listed here":"A phrase that is gone":p?`Not in this ${P(e.device??"watch")}'s status pages`:f?fe:ki,w=g=>o.target==="httpAction"?oa(g):g.name;return l`<label class="field"><span>${kr(i,o)}</span>
    <select .value=${Fn(c.find(g=>M(g.id,a))?.id??a)} @change=${g=>u(g.target.value)}>
      ${o.required===!0?h:l`<option value="" ?selected=${a===""}>None</option>`}
      ${d?h:l`<option value=${a} selected>${m}</option>`}
      ${c.map(g=>l`<option value=${g.id} ?selected=${M(g.id,a)}>${w(g)}</option>`)}
    </select></label>
    ${o.target==="ttsPhrase"?e.device==="iphone"?l`<div class="hint ts-under">${xi()}</div>`:e.voice?.phrases===void 0?l`<div class="hint ts-under">No voice settings from this watch yet. Add phrases in Voice.</div>`:h:o.target==="statusPage"?p||e.catalogKnown?h:l`<div class="hint ts-under">${kn("status pages",e.device??"watch")} Add them in Status pages.</div>`:o.target==="httpAction"?ra(e,e.targets.httpActions,a):h}`}function $r(e,t,n,i,o){let r=k(n),s=ue(n),a=(u,p)=>e.edit(f=>Ct(f,t,r,o.key,u),p),c=kr(i,o),d=Et(n,o);switch(o.type){case"entity":{let u=typeof s[o.key]=="string"?s[o.key]:"",p=i==="runScene"?"scene":i==="runScript"?"script":Zn();return l`<div class="ts-stack">${It({hass:e.hass},c,dr(e.hass,u),f=>a(f.entityId),`me:entity:${r}`,{domain:p,clearable:!1,needed:u===""})}</div>
        ${u===""?l`<div class="hint keep">Pick what it runs. A slot left without one is dropped when you save.</div>`:h}`}case"uuid":return sa(e,t,n,i,o);case"enum":{if(o.key==="triggerMode"){let f=Oe(typeof s.entityId=="string"?s.entityId:""),m=Gn(f),w=typeof d=="string"?d:m[0]??"",g=m.map(T=>[T,$t(T)]);return m.includes(w)||g.unshift([w,$t(w)]),I(c,w,g,T=>a(T),{snapBack:!0})}let u=G(o.enum),p=typeof d=="string"?d:String(o.default??"");return u.length<=4?$(c,p,u,f=>a(f)):I(c,p,u,f=>a(f),{snapBack:!0})}case"bool":return R(c,d===!0,u=>a(u),o.default);case"number":{if(o.key==="bannerSeconds"&&Et(n,{key:"showBanner",type:"bool",default:!0})===!1)return h;let u=typeof s[o.key]=="number"?s[o.key]:void 0;return vi(c,u,p=>a(p,`slot:${r}:${o.key}`),{...o.min===void 0?{}:{min:o.min},...o.max===void 0?{}:{max:o.max},step:1,optional:!0,placeholder:typeof o.absentMeans=="number"?String(o.absentMeans):"",unit:"s",def:null})}}}function Mr(e,t,n){if(!Wt(t,n))return h;let i=k(n);return l`<div class="ts-stack">${$("Skip conditions",fo(At(n)),ho,o=>e.edit(r=>di(r,t,i,mo(o))))}</div>
    <div class="hint ts-under">Skip runs the automation's actions without checking its conditions first. Default follows the tile, then ${vn("automationTriggerSkipConditions",P(e.device??"watch"))}, which skips them unless it is turned off.</div>`}function aa(e){let t=Ne(e);return t===void 0?"Every screen":t.length===0?"No entity under the finger":t.map(re).join(", ")}function ca(e,t){let n=k(t),i=Ne(t),o=i===void 0,r=c=>e.edit(d=>mi(d,n,c)),s=fi(),a=(i??[]).filter(c=>!Lt(c));return l`<div class="mi-wrap">${$("Show on",o?"every":"some",[["every","Every screen"],["some","Only over some tiles"]],c=>r(c==="every"?void 0:s.slice(0,1)),{def:"every"})}</div>
    ${o?h:l`<div class="me-chips" role="group" aria-label="Entity types">
      ${[...s,...a].map(c=>{let d=i.includes(c),u=!Lt(c);return l`<button type="button" class="pe-chip ${d?"on":""} ${u?"odd":""}" aria-pressed=${d?"true":"false"}
          title=${u?"Not reported by the watch":h}
          @click=${()=>r(d?i.filter(p=>p!==c):[...i,c])}>${re(c)}</button>`})}
    </div>
    ${a.length===0?h:l`<div class="hint warn">${a.map(re).join(", ")}: Not reported by the watch.</div>`}
    <div class="hint">The slot shows only while the finger is over an entity of these types. With none picked, it shows only where no entity is under the finger.</div>`}`}function la(e,t){return Wt(t,e)&&At(e)!==null}function da(e){return e.isVisible===!1}function ua(e){return Ne(e)!==void 0}function pa(e){let t=ur(e);if(t===void 0)return!1;let n=se(e);return n.icon!==t.icon||!Vs(n.color,t.color)}function ha(e){let t=_e(e);return t.charAt(0)+t.slice(1).toLowerCase()}function fa(e,t,n){let i=k(n),o=O(e.document,t).filter(r=>!M(k(r),i));return Rt().map(r=>{let s=o.find(c=>c.position===r),a={position:r,label:ha(r),here:n.position===r};return s!==void 0&&(a.holder={name:bn(e,s),...se(s)}),a})}function cd(e,t,n){let i=x(n),o=K(i);return{fields:l`${o?.description?l`<div class="mi-desc">${o.description}</div>`:h}
    ${Pt(i)?l`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:h}
    ${(o?.payload??[]).map(s=>$r(e,t,n,i,s))}
    ${Mr(e,t,n)}`,voice:gn(e,t,n),known:o!==void 0}}function ma(e,t,n){let i=k(n),o=x(n),r=K(o),s=se(n),a=ur(n),c=typeof n.position=="string"?n.position:"",d=l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="What it does">
    ${r===void 0?l`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`:h}
    ${Ko(e.icons,o,ia(e,t,n),w=>e.edit(g=>hi(g,t,i,w,e.targets)))}
    ${r?.description?l`<div class="mi-desc">${r.description}</div>`:h}
    ${Pt(o)?l`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:h}
    ${(r?.payload??[]).map(w=>$r(e,t,n,o,w))}
    ${Mr(e,t,n)}
  </fieldset>`,u=l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Where">
    ${jo(e.icons,s,fa(e,t,n),w=>e.edit(g=>ci(g,t,i,w)))}
    ${R("Shown on the watch",n.isVisible!==!1,w=>e.edit(g=>li(g,t,i,w)),!0)}
  </fieldset>`,p=l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Icon and color">
    <div class="ts-stack">${Fe({icons:e.icons,symbols:e.symbols},typeof n.icon=="string"?n.icon:"",w=>e.edit(g=>ui(g,t,i,w),`slot:${i}:icon`),`me:icon:${i}`,{tint:typeof n.color=="string"?n.color:a?.color})}</div>
    <div class="ts-no-alpha">${Z("Color",typeof n.color=="string"?n.color:void 0,w=>{w!==void 0&&e.edit(g=>pi(g,t,i,w),`slot:${i}:color`)},!1,a?.color)}</div>
  </fieldset>`,f=gn(e,t,n),m=[{key:"mf:what",title:"What it does",short:"Action",icon:"content",hue:S.what,summary:He(o),changed:la(n,t),body:d},{key:"mf:where",title:"Where",icon:"place",hue:S.where,summary:`${_e(c)}${n.isVisible===!1?", hidden":""}`,changed:da(n),body:u}];return f!==void 0&&m.push({key:"mf:voice",title:"Voice",icon:"mic",hue:S.voice,summary:er(e,n),changed:Xo(n),body:l`<fieldset class="me-body me-voice" ?disabled=${e.busy} aria-label="Voice">${f}</fieldset>`}),m.push({key:"mf:icon",title:"Icon and color",short:"Icon",icon:"look",hue:S.icon,summary:l`${Un(s.color)}<span>${s.icon}</span>`,changed:pa(n),body:p}),t.list==="anywhere"&&m.push({key:"mf:shows",title:"Shows on",icon:"states",hue:S.shows,summary:aa(n),changed:ua(n),body:l`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Shows on">${ca(e,n)}</fieldset>`}),m}function Rr(e,t){return t===void 0?"none yet":`${O(e.document,t).length} of ${Rt().length} filled`}function Pr(e,t){if(t===void 0)return l`<p class="hint keep">Add an entity in Which menu first. Its slots show here.</p>`;let n=O(e.document,t),i=oi(e.document,t);return l`<div class="me-slot-list" role="list" aria-label="Slots">
    ${n.length===0?l`<p class="hint keep">No slot yet.</p>`:h}
    ${n.map(o=>{let r=k(o),s=se(o),a=bn(e,o),c=typeof o.position=="string"?_e(o.position):"";return l`<div role="listitem"><button type="button" class="me-slot-row ${o.isVisible===!1?"off":""}" data-slot=${r}
        title=${`Edit ${a}`} @click=${()=>ct(e,t,r)}>
        ${vr(e,s.icon,s.color)}
        <span class="me-slot-t"><b>${a}</b><small>${c}${o.isVisible===!1?", hidden":""}</small></span>
        <span class="me-slot-go" aria-hidden="true">${E("right")}</span>
      </button></div>`})}
    <button type="button" class="pe-btn me-slot-add" ?disabled=${e.busy||i.length===0}
      title=${i.length===0?"Every place around the ring is taken.":"Add a slot at the first free place"}
      @click=${()=>Us(e,t)}>${E("plus")}<span>Add a slot</span></button>
  </div>`}function ga(e){return[{key:"mf:look",title:"Look",icon:"look",hue:S.look,summary:Io(e.document),changed:Se(e.document,"quickAction",Lo),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Eo(e,{names:!1})}</fieldset>`},{key:"mf:motion",title:"Motion",icon:"radial",hue:S.motion,summary:No(e.document),changed:Se(e.document,"quickAction",Co),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Motion">${_o(e)}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:S.slots,summary:Rr(e,z),body:Pr(e,z)},{key:"mf:names",title:"Names",icon:"text",hue:S.names,summary:Oo(e.document),changed:Se(e.document,"quickAction",Ho),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Names">${pn(e)}</fieldset>`}]}function wa(e){return[{key:"mf:sw-look",title:"Look",icon:"look",hue:S.look,summary:Fo(e.document),changed:Se(e.document,"pageSwitcher",Do),body:l`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Vo(e)}</fieldset>`}]}function ya(e){let t=yr(e),n=c=>{e.uiState.set(hr,c),e.requestUpdate()},i=$("Edit",t,[["domain","By type"],["entity","By entity"]],c=>n(c)),o,r,s=!1;if(t==="domain"){let c=br(e),d=pe(c),u=Qn(c),p=Xn().map(w=>[w.domain,w.label]),f=Bo.flatMap(w=>{let g=pe(w);return g===void 0?[]:[{domain:g.domain,label:g.label,icon:g.icon,color:Mt(g.domain).color}]}),m=d?.inheritKey?ii(e.document,c):!1;s=m,r=`By type \xB7 ${d?.label??c}`,o=l`<p class="hint keep">Each kind of thing gets its own menu. Pick one to edit it.</p>
      ${Uo(e.icons,c,f,p,w=>{e.uiState.set(fr,w),e.requestUpdate()})}
      ${u.length>0?l`<div class="hint ts-under keep">The same menu as ${u.map(w=>w.label).join(", ")}.</div>`:h}
      ${d?.inheritKey?it("Fill gaps with the All menu",m,w=>e.edit(g=>gi(g,c,w)),!1,"Its slots show in places this menu leaves free. They are dashed on the watch."):h}`}else{let c=Ht(e.document),d=xr(e);r=`By entity \xB7 ${d===void 0?"none yet":oe(e.hass,d)}`;let u=p=>{let f=p.entityId.trim();f!==""&&(e.edit(m=>wi(m,f)),e.uiState.set(yn,f),e.uiState.set(wn,(Number(e.uiState.get(wn)??0)||0)+1),e.requestUpdate())};o=l`<div class="me-entities">
      ${c.length===0?l`<p class="hint keep">No entity has a menu of its own. Add one below: it starts as a copy of its type's menu.</p>`:h}
      ${c.map(p=>{let f=p===d;return l`<div class="me-entity ${f?"on":""}">
          <button type="button" class="me-entity-pick" aria-pressed=${f?"true":"false"}
            @click=${()=>{e.uiState.set(yn,p),e.requestUpdate()}}>
            <b>${oe(e.hass,p)}</b><code>${p}</code></button>
          <button type="button" class="pe-btn pe-danger" title="Remove this entity's own menu. It follows its type's menu again."
            @click=${()=>e.edit(m=>yi(m,p))}>Remove</button>
        </div>`})}
      <div class="ts-stack">
        ${It({hass:e.hass},"Add an entity",dr(e.hass,""),u,`me:er:add:${String(e.uiState.get(wn)??0)}`,{clearable:!1})}
      </div>
    </div>`}let a=at(e);return[{key:"mf:which",title:"Which menu",short:"Which",icon:"tap",hue:S.which,summary:r,changed:s,body:l`<fieldset class="me-body me-pick" ?disabled=${e.busy} aria-label="Which menu">${i}${o}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:S.slots,summary:Rr(e,a),body:Pr(e,a)}]}var ba="Click a slot on the watch, or in Slots, to change what it does.";function xa(e,t){return t==="anywhere"?ga(e):t==="switcher"?wa(e):ya(e)}var ld=Re`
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
`;export{ro as a,so as b,Ha as c,Ze as d,Ia as e,_a as f,Na as g,Da as h,Va as i,Fa as j,Ba as k,Ua as l,Ka as m,ja as n,Ja as o,lc as p,dc as q,pc as r,Ir as s,hc as t,fc as u,mc as v,gc as w,wc as x,yc as y,bc as z,xc as A,Sc as B,Tc as C,vc as D,ee as E,kc as F,$c as G,Mc as H,Vr as I,Rc as J,Pc as K,Wc as L,ho as M,fo as N,mo as O,_ as P,Ac as Q,Cc as R,Ec as S,Lc as T,Hc as U,uo as V,Oc as W,Ic as X,_c as Y,Nc as Z,Dc as _,Vc as $,Fc as aa,Qt as ba,en as ca,ge as da,Bc as ea,tn as fa,Uc as ga,Kc as ha,jc as ia,Jc as ja,Yc as ka,qc as la,Hr as ma,va as na,ka as oa,$a as pa,Ma as qa,Ra as ra,ao as sa,bo as ta,cl as ua,ul as va,pl as wa,hl as xa,Mo as ya,Ko as za,bl as Aa,Gl as Ba,Os as Ca,sr as Da,Zl as Ea,Xl as Fa,Ql as Ga,Ds as Ha,se as Ia,ur as Ja,M as Ka,bn as La,H as Ma,mr as Na,ed as Oa,ke as Pa,Bs as Qa,$e as Ra,td as Sa,Sn as Ta,ct as Ua,nd as Va,Us as Wa,js as Xa,id as Ya,od as Za,rd as _a,sd as $a,ad as ab,ia as bb,cd as cb,ld as db};
