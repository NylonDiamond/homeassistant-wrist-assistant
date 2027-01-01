import{g as rn,h as sn,j as dn,k as ln,l as pn,n as cn}from"./stacks-chunk-5F5H732V.js";import{a as Wt,e as Yt,f as Be,g as Gt}from"./stacks-chunk-LVCF3HDT.js";import{f as nn,g as on,i as an}from"./stacks-chunk-3ZIXXEOB.js";import"./stacks-chunk-7WXYN62W.js";import{a as Jt,c as Ft}from"./stacks-chunk-5QIUAZ7S.js";import{d as Nt}from"./stacks-chunk-ZN3DL4OC.js";import"./stacks-chunk-GCCHZPH2.js";import"./stacks-chunk-SZ6NZXIM.js";import"./stacks-chunk-VWFGNHH2.js";import{Ea as V,Ga as Zt,Ha as qe,Ja as Qt,Na as en,Wa as tn,i as Xt}from"./stacks-chunk-E36X4BQM.js";import"./stacks-chunk-4IJKNWBO.js";import{Z as un,Za as fn,ba as hn}from"./stacks-chunk-7QWGZ7KS.js";import"./stacks-chunk-HZC7ZDMD.js";import"./stacks-chunk-W57LMV7P.js";import"./stacks-chunk-TY2N4D4I.js";import"./stacks-chunk-L4NIO236.js";import"./stacks-chunk-ONDFAIIT.js";import"./stacks-chunk-P46YW4D5.js";import"./stacks-chunk-27MBCCQU.js";import"./stacks-chunk-ZWSDUZQN.js";import"./stacks-chunk-IFGRKBKO.js";import"./stacks-chunk-PRVQMXTK.js";import"./stacks-chunk-XLOMY245.js";import"./stacks-chunk-LWL7KQ2N.js";import"./stacks-chunk-ZWHV5ATG.js";import"./stacks-chunk-CU3UFKI7.js";import"./stacks-chunk-HGVE2LHY.js";import"./stacks-chunk-LWM3SSZU.js";import"./stacks-chunk-THRQQN6U.js";import{c as jt,d as zt,e as Kt}from"./stacks-chunk-XHH37IG5.js";import"./stacks-chunk-KMK3TL2Z.js";import"./stacks-chunk-NHICK6DS.js";import"./stacks-chunk-5OQ5VWUY.js";import{d as Mt,f as It,g as Ut,k as Vt}from"./stacks-chunk-UZX4S4OO.js";import"./stacks-chunk-HNP6GSIL.js";import"./stacks-chunk-HD53WGKN.js";import{a as B,b as C,l as Bt}from"./stacks-chunk-WVFFPHHO.js";import{g as S}from"./stacks-chunk-EEGWIMY5.js";import{Fg as Dt,mh as Ke,nh as Ct,oh as Lt}from"./stacks-chunk-BBBTHWXK.js";import"./stacks-chunk-5UV3UAKM.js";import"./stacks-chunk-KSFTQ3LM.js";import{k as qt}from"./stacks-chunk-T22MHD6C.js";import{Fa as _t,Ga as je,Ha as ze,Mc as O,Nc as Ot,Pa as Pt,Ta as Et,Vc as Rt,Wc as I,X as xe,dd as v,e as Ue,ed as oe,ga as Ve,m as ie}from"./stacks-chunk-RUVITHB3.js";import"./stacks-chunk-7JRXTRC7.js";import"./stacks-chunk-K46YVKMJ.js";import"./stacks-chunk-PWOD5TWX.js";import"./stacks-chunk-PQCPEPYY.js";import"./stacks-chunk-SOWOMBW4.js";import"./stacks-chunk-3CX3W3TQ.js";import"./stacks-chunk-WPGZBBKR.js";import"./stacks-chunk-LTWBSW3S.js";import"./stacks-chunk-K2K3R5QD.js";import"./stacks-chunk-HRIYQ7CM.js";import"./stacks-chunk-5AWWIACL.js";import"./stacks-chunk-Z5TPCWJE.js";import"./stacks-chunk-VES5P35I.js";import"./stacks-chunk-4YJZH7KX.js";import"./stacks-chunk-V327N332.js";import"./stacks-chunk-NGV2FYV3.js";import{b as we,f as p,i as f,l as St}from"./stacks-chunk-HLU4S7DW.js";import"./stacks-chunk-7W3HTWVM.js";import"./stacks-chunk-TCQI4AIZ.js";import{F as g}from"./stacks-chunk-347HX2DE.js";import{a as $}from"./stacks-chunk-U7P7X4RS.js";var _="actions",R="globalVariables",Yi=1,mn=256*1024,re=["GET","POST","PUT","PATCH","DELETE"],wn=["POST","PUT","PATCH","DELETE"],Fe=["none","json","form","text","audio"],We=["statusCode","bodyText","jsonField","header","regex"],xn=["text","number"],He=10,Ye=1,Ge=60,bn=/^[A-Za-z0-9_]+$/,Gi=/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;function Xe(){return{[_]:[],[R]:[],schemaVersion:Yi}}function yn(e){return g(e)?e:void 0}function Xi(e){return new TextEncoder().encode(JSON.stringify(e)).length}function ke(e){let n=Xi(e);return{size:n,limit:mn,near:n/mn>.8}}function E(e,n){let t=e!==void 0&&Object.hasOwn(e,n)?e[n]:void 0;return Array.isArray(t)?t:[]}function L(e){return E(e,_).filter(g)}function se(e){return E(e,R).filter(g)}function q(e,n){return L(e).find(t=>t.id===n)}function A(e){return typeof e=="string"?e:void 0}function ae(e,n){return typeof e=="string"&&n.includes(e)?e:void 0}function Hn(e){let n=g(e)?e:{};return{id:A(n.id)??"",name:A(n.name)??"",value:A(n.value)??""}}function ye(e){let n=g(e)?e:{},t=Array.isArray(n.presetValues)?n.presetValues.filter(i=>typeof i=="string"):[];return{id:A(n.id)??"",key:A(n.key)??"",prompt:A(n.prompt)??"",kind:ae(n.kind,xn)??"text",presetValues:t,presetsOnly:n.presetsOnly===!0}}function Ze(e){let n=g(e)?e:{};return{id:A(n.id)??"",key:A(n.key)??"",value:A(n.value)??""}}function Zi(e){if(!g(e))return;let n=ae(e.source,We);if(n===void 0)return;let t={source:n};for(let i of["jsonPath","headerName","pattern","unit"]){let o=A(e[i]);o!==void 0&&(t[i]=o)}return t}function M(e){let n=typeof e.timeout=="number"&&Number.isFinite(e.timeout)?e.timeout:void 0,t={id:A(e.id)??"",name:A(e.name)??"",method:A(e.method)??"POST",url:A(e.url)??"",headers:Array.isArray(e.headers)?e.headers.map(Hn):[],bodyContentType:ae(e.bodyContentType,Fe)??"none",variables:Array.isArray(e.variables)?e.variables.map(ye):[],allowsUntrustedCertificate:e.allowsUntrustedCertificate===!0,presentsClientCertificate:e.presentsClientCertificate===!0},i=A(e.body);i!==void 0&&(t.body=i),n!==void 0&&(t.timeout=n);let o=Zi(e.responseConfig);o!==void 0&&(t.reply=o);let r=A(e.icon),a=A(e.iconColor);return r!==void 0&&(t.icon=r),a!==void 0&&(t.iconColor=a),t}function X(e){return e.method.trim().toUpperCase()}function Z(e){return wn.includes(X(e))}function Qe(e){return e.bodyContentType==="audio"&&Z(e)}function de(e){return e.url.trim()===""}function Te(e){let n=e.name.trim();if(n!=="")return n;let t=e.url.trim();return t!==""?t:"Untitled action"}function Je(e){let n=e.replaceAll("_"," ").replaceAll("-"," ");return n.trim()===""?"Value":n.split(" ").filter(t=>t!=="").map(t=>t.charAt(0).toUpperCase()+t.slice(1)).join(" ")}function Qi(e){return e.replace(/[^A-Za-z0-9_]/g,"")}function et(e){let n=new Set,t=[];for(let i of e.presetValues){let o=i.trim();o===""||n.has(o)||(n.add(o),t.push(o))}return t}function kn(e){let n=new Set,t=[];for(let i of e)for(let o of i.matchAll(Gi)){let r=o[1];n.has(r)||(n.add(r),t.push(r))}return t}function z(e){let n=new Set;for(let t of se(e)){let i=Ze(t).key.trim();i!==""&&n.add(i)}return n}function Tn(e){let n=[e.url];for(let t of e.headers)n.push(t.name),ao(t)||n.push(t.value);return Z(e)&&e.bodyContentType!=="audio"&&e.body!==void 0&&n.push(e.body),n}function Q(e,n){let t=kn(Tn(e));return{global:t.filter(i=>n.has(i)),asked:t.filter(i=>!n.has(i))}}function le(e,n){let{asked:t}=Q(e,n);return t.map(i=>e.variables.find(o=>o.key===i)).filter(i=>i!==void 0)}function ee(e,n,t){return t===void 0?oe(e,n):v(e,n,t)}function Ae(e,n,t){let i=e.findIndex(s=>g(s)&&s.id===n);if(i<0)return e;let o=e[i],r=t(o);if(r===o)return e;let a=e.slice();return a[i]=r,a}function K(e,n,t){return t===e[n]?e:v(e,n,t)}function k(e,n,t){let i=E(e,_),o=Ae(i,n,t);return o===i?e:K(e,_,o)}function An(e,n,t){let i=E(e,R),o=Ae(i,n,t);return o===i?e:K(e,R,o)}function pe(){let e=globalThis.crypto;if(e!==void 0&&typeof e.randomUUID=="function")return e.randomUUID().toUpperCase();let n=t=>Array.from({length:t},()=>Math.floor(Math.random()*16).toString(16)).join("");return`${n(8)}-${n(4)}-4${n(3)}-${(8+Math.floor(Math.random()*4)).toString(16)}${n(3)}-${n(12)}`.toUpperCase()}function $n(e,n){return{bodyContentType:"none",headers:[],id:e,method:"POST",name:n,url:"",variables:[]}}function Sn(e,n="New action"){let t=new Set(L(e).map(i=>M(i).name.trim().toLowerCase()));if(!t.has(n.toLowerCase()))return n;for(let i=2;;i++)if(!t.has(`${n} ${i}`.toLowerCase()))return`${n} ${i}`}function _n(e,n){return K(e,_,[...E(e,_),n])}function Pn(e,n,t=pe){let i=E(e,_),o=i.findIndex(h=>g(h)&&h.id===n);if(o<0)return{document:e};let r=i[o],a=t(),s=v(r,"id",a);s=v(s,"name",`${Te(M(r))} Copy`);let d=h=>Array.isArray(h)?h.map(c=>g(c)?v(c,"id",t()):c):h;Array.isArray(r.headers)&&(s=v(s,"headers",d(r.headers))),Array.isArray(r.variables)&&(s=v(s,"variables",d(r.variables)));let l=i.slice();return l.splice(o+1,0,s),{document:K(e,_,l),id:a}}function En(e,n){let t=E(e,_),i=t.filter(o=>!(g(o)&&o.id===n));return i.length===t.length?e:K(e,_,i)}function tt(e,n,t){let i=E(e,_),o=i.findIndex(d=>g(d)&&d.id===n);if(o<0)return e;let r=Math.max(0,Math.min(t,i.length-1));if(o===r)return e;let a=i.slice(),[s]=a.splice(o,1);return a.splice(r,0,s),K(e,_,a)}function On(e,n,t){return k(e,n,i=>v(i,"name",t))}function Rn(e,n,t){let i=t.trim();return k(e,n,o=>ee(o,"icon",i===""?void 0:i))}function Dn(e,n,t){return t!==void 0&&!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(t)?e:k(e,n,i=>ee(i,"iconColor",t?.toUpperCase()))}function Cn(e,n,t){let i=t.trim().toUpperCase();return re.includes(i)?k(e,n,o=>{let r=v(o,"method",i);return!wn.includes(i)&&r.bodyContentType==="audio"&&(r=v(r,"bodyContentType","none")),r}):e}function Ln(e,n,t){return k(e,n,i=>v(i,"url",t))}function Nn(e,n,t){return Fe.includes(t)?k(e,n,i=>{let o=v(i,"bodyContentType",t);return t==="audio"?oe(o,"body"):o}):e}function nt(e,n,t){return k(e,n,i=>ee(i,"body",t.trim()===""?void 0:t))}function Mn(e,n,t){return t!==void 0&&(!Number.isFinite(t)||t<=0)?e:k(e,n,i=>ee(i,"timeout",t))}function In(e,n,t){return k(e,n,i=>ee(i,"allowsUntrustedCertificate",t?!0:void 0))}function W(e){return E(e,"headers")}function Un(e,n,t){return k(e,n,i=>v(i,"headers",[...W(i),{id:t,name:"",value:""}]))}function $e(e,n,t,i){return k(e,n,o=>{let r=W(o),a=Ae(r,t,s=>{let d=s;return i.name!==void 0&&(d=v(d,"name",i.name)),i.value!==void 0&&(d=v(d,"value",i.value)),d});return a===r?o:v(o,"headers",a)})}function it(e,n,t){return k(e,n,i=>{let o=W(i),r=o.filter(a=>!(g(a)&&a.id===t));return r.length===o.length?i:v(i,"headers",r)})}var ot=[["none","None"],["bearer","Bearer token"],["basic","Username and password"],["apiKey","API key header"]],eo="X-Api-Key",gn="A07A0000-0000-0000-0000-0000000A0140",to=new Set(["x-api-key","api-key","apikey","x-api-token","x-auth-token","x-access-token"]);function j(e="none"){return{kind:e,token:"",username:"",password:"",headerName:eo,apiKeyValue:""}}function no(e){let n=new TextEncoder().encode(e),t="";for(let i of n)t+=String.fromCharCode(i);return btoa(t)}function io(e){if(!(!/^[A-Za-z0-9+/]*={0,2}$/.test(e)||e.length%4!==0))try{let n=atob(e),t=Uint8Array.from(n,i=>i.charCodeAt(0));return new TextDecoder("utf-8",{fatal:!0}).decode(t)}catch{return}}function oo(e){switch(e.kind){case"bearer":{let n=e.token.trim();return n===""?void 0:{name:"Authorization",value:`Bearer ${n}`}}case"basic":return e.username===""&&e.password===""?void 0:{name:"Authorization",value:`Basic ${no(`${e.username}:${e.password}`)}`};case"apiKey":{let n=e.headerName.trim(),t=e.apiKeyValue.trim();return n===""||t===""?void 0:{name:n,value:t}}default:return}}function Se(e){let n=e.name.trim(),t=e.value.trim();if(n.toLowerCase()==="authorization"){if(t.length>7&&t.slice(0,7).toLowerCase()==="bearer ")return{...j("bearer"),token:t.slice(7).trim()};if(t.length>6&&t.slice(0,6).toLowerCase()==="basic "){let i=io(t.slice(6).trim()),o=i?.indexOf(":")??-1;return i===void 0||o<0?void 0:{...j("basic"),username:i.slice(0,o),password:i.slice(o+1)}}return}if(to.has(n.toLowerCase()))return t===""?void 0:{...j("apiKey"),headerName:n,apiKeyValue:t}}function ao(e){return Se(e)?.kind==="basic"}function Vn(e){for(let n of e){let t=Se(n);if(t!==void 0)return{auth:t,headerId:n.id}}return{auth:j()}}function jn(e,n,t,i){let o=oo(i),r=q(e,n);if(r===void 0)return{document:e};let a=W(r);if((t===void 0?-1:a.findIndex(c=>g(c)&&c.id===t))>=0)return o===void 0?{document:it(e,n,t)}:{document:$e(e,n,t,o),headerId:t};if(o===void 0)return{document:e};let l=a.some(c=>g(c)&&c.id===gn)?pe():gn,h={id:l,name:o.name,value:o.value};return{document:k(e,n,c=>v(c,"headers",[h,...W(c)])),headerId:l}}function vn(e,n){return{id:e,key:n,kind:"text",presetValues:[],presetsOnly:!1,prompt:Je(n)}}function zn(e,n,t=pe){let i=q(e,n);if(i===void 0)return e;let o=M(i),r=Q(o,z(e)).asked,a=E(i,"variables"),s=c=>ye(c).key,d=r.filter(c=>!a.some(u=>s(u)===c));if(d.length===0)return e;let l=a.map((c,u)=>[c,u]).filter(([c])=>!r.includes(s(c))),h;if(d.length===1&&l.length===1){let[c,u]=l[0],m=s(c),H=g(c)?v(c,"key",d[0]):vn(t(),d[0]),w=ye(c).prompt;g(c)&&(w===""||w===Je(m))&&(H=v(H,"prompt",Je(d[0]))),h=a.slice(),h[u]=H}else h=[...a,...d.map(c=>vn(t(),c))];return k(e,n,c=>v(c,"variables",h))}function Kn(e,n,t,i){return k(e,n,o=>{let r=E(o,"variables"),a=Ae(r,t,s=>{let d=s;return i.prompt!==void 0&&(d=v(d,"prompt",i.prompt)),i.kind!==void 0&&xn.includes(i.kind)&&(d=v(d,"kind",i.kind)),i.presetValues!==void 0&&(d=v(d,"presetValues",i.presetValues)),i.presetsOnly!==void 0&&(d=v(d,"presetsOnly",i.presetsOnly)),d});return a===r?o:v(o,"variables",a)})}function Bn(e,n,t){return k(e,n,i=>{let o=E(i,"variables"),r=o.filter(a=>!(g(a)&&a.id===t));return r.length===o.length?i:v(i,"variables",r)})}function qn(e,n){let t=new Set(Q(e,n).asked);return e.variables.filter(i=>!t.has(i.key))}function Jn(e,n){let t=z(e),i=new Map(L(n).map(r=>[r.id,r])),o=e;for(let r of L(e)){let a=A(r.id);if(a===void 0)continue;let s=i.get(a);s!==void 0&&O(s,r)||(o=k(o,a,d=>{let l=d,h=W(d),c=h.filter(w=>!g(w)||Hn(w).name.trim()!=="");c.length!==h.length&&(l=v(l,"headers",c));let u=M(l),m=E(l,"variables"),H=Q(u,t).asked.map(w=>m.find(y=>ye(y).key===w)).filter(w=>w!==void 0).map(w=>{if(!g(w)||!Array.isArray(w.presetValues))return w;let y=w.presetValues.map(D=>typeof D=="string"?D.trim():D).filter(D=>D!=="");return O(y,w.presetValues)&&y.length===w.presetValues.length?w:v(w,"presetValues",y)});return(H.length!==m.length||H.some((w,y)=>w!==m[y]))&&(l=v(l,"variables",H)),l}))}return o}var at={statusCode:void 0,bodyText:void 0,jsonField:"jsonPath",header:"headerName",regex:"pattern"};function _e(e,n,t){return k(e,n,i=>{if(t===void 0)return oe(i,"responseConfig");if(!We.includes(t))return i;let o=g(i.responseConfig)?i.responseConfig:{},r=v(o,"source",t);for(let a of["jsonPath","headerName","pattern"])at[t]!==a&&(r=oe(r,a));return v(i,"responseConfig",r)})}function J(e,n,t,i){return k(e,n,o=>{if(!g(o.responseConfig))return o;let r=t==="unit"?i:i.trim();return v(o,"responseConfig",ee(o.responseConfig,t,r===""?void 0:r))})}function Pe(e,n,t){return J(_e(e,n,"jsonField"),n,"jsonPath",t)}function Fn(e,n,t){return J(_e(e,n,"header"),n,"headerName",t)}function Wn(e,n="value"){let t=z(e);if(!t.has(n))return n;for(let i=2;;i++)if(!t.has(`${n}_${i}`))return`${n}_${i}`}function Yn(e,n,t){return K(e,R,[...E(e,R),{id:n,key:t,value:""}])}function Gn(e,n,t){return An(e,n,i=>v(i,"key",Qi(t)))}function Xn(e,n,t){return An(e,n,i=>v(i,"value",t))}function Zn(e,n){let t=E(e,R),i=t.filter(o=>!(g(o)&&o.id===n));return i.length===t.length?e:K(e,R,i)}function Qn(e,n){return n===""?[]:L(e).map(M).filter(t=>kn(Tn(t)).includes(n)).map(Te)}function ei(e){if(!g(e))return["The library is not an object."];let n=[],t=Object.hasOwn(e,_)?e[_]:void 0,i=Object.hasOwn(e,R)?e[R]:void 0;Array.isArray(t)||n.push("The action list is missing."),i!==void 0&&!Array.isArray(i)&&n.push("The globals are not a list.");let o=new Set;(Array.isArray(t)?t:[]).forEach((a,s)=>{if(!g(a)){n.push(`Action ${s+1} is not an object.`);return}let d=typeof a.name=="string"&&a.name.trim()!==""?`"${a.name.trim()}"`:`Action ${s+1}`,l=a.id;typeof l!="string"||l===""?n.push(`${d} has no id.`):o.has(l)?n.push(`${d} has the id of another action.`):o.add(l);for(let u of["name","method","url"])Object.hasOwn(a,u)&&typeof a[u]!="string"&&n.push(`${d} has a ${u} that is not text.`);for(let u of["body","icon","iconColor"])Object.hasOwn(a,u)&&a[u]!==null&&typeof a[u]!="string"&&n.push(`${d} has a ${u} that is not text.`);typeof a.method=="string"&&!re.includes(a.method.trim().toUpperCase())&&n.push(`${d} uses ${a.method}, which is not GET, POST, PUT, PATCH or DELETE.`),Object.hasOwn(a,"bodyContentType")&&ae(a.bodyContentType,Fe)===void 0&&n.push(`${d} has a body type Home Assistant does not know.`),Object.hasOwn(a,"timeout")&&a.timeout!==null&&(typeof a.timeout!="number"||!Number.isFinite(a.timeout))&&n.push(`${d} has a timeout that is not a number.`),g(a.responseConfig)&&ae(a.responseConfig.source,We)===void 0&&n.push(`${d} reads its reply value from a source Home Assistant does not know.`);let h=a.headers;Object.hasOwn(a,"headers")&&!Array.isArray(h)&&n.push(`${d} has headers that are not a list.`);for(let u of Array.isArray(h)?h:[])if(!g(u)||Object.hasOwn(u,"name")&&typeof u.name!="string"||Object.hasOwn(u,"value")&&typeof u.value!="string"){n.push(`${d} has a header that is not text.`);break}let c=a.variables;Object.hasOwn(a,"variables")&&!Array.isArray(c)&&n.push(`${d} has values to ask for that are not a list.`);for(let u of Array.isArray(c)?c:[]){let m=g(u)?u.key:void 0;if(typeof m!="string"||!bn.test(m)){n.push(`${d} asks for a value whose key is not letters, digits and underscores.`);break}}});let r=new Set;return(Array.isArray(i)?i:[]).forEach((a,s)=>{let d=g(a)&&typeof a.key=="string"?a.key.trim():"";if(!g(a)||Object.hasOwn(a,"value")&&typeof a.value!="string"){n.push(`Global ${s+1} is not text.`);return}d===""?n.push(`Global ${s+1} has no name.`):bn.test(d)?r.has(d)?n.push(`Two globals are named {{${d}}}.`):r.add(d):n.push(`The global {{${d}}} has a name that is not letters, digits and underscores.`)}),n}function rt(){return ie("Shared by every watch and iPhone.","Shared by every watch and phone.")}var Ee="No HTTP actions yet.",Oe="Add an action",Ma=st(!1);function st(e){return qt("HTTP actions",e)}var ti="Update the integration to edit HTTP actions here.",Re="Home Assistant sends the client certificate of the user whose device runs it, from the Client certificate card. A user with none cannot run it.",ni="Type {{key}} in the URL, a header or the body. A key that names a global is filled in from Globals. Any other key is asked for on the watch when the action runs. Keys are letters, digits and underscores.";function ii(e){return I(e).code==="unknown_command"}var oi={list:"action",field:_,keyOf:e=>typeof e.id=="string"&&e.id!==""?e.id:void 0,nameOf:e=>typeof e.name=="string"?e.name.trim():""},ai={list:"global",field:R,keyOf:e=>typeof e.key=="string"&&e.key.trim()!==""?e.key.trim():void 0,nameOf:e=>typeof e.key=="string"?`{{${e.key.trim()}}}`:""};function te(e,n){return e!=null&&Object.hasOwn(e,n)?e[n]:void 0}function ce(e,n){if(!Array.isArray(e))return;let t=new Set,i=[];for(let o of e){if(!g(o))return;let r=n.keyOf(o);if(r===void 0||t.has(r))return;t.add(r),i.push([r,o])}return i}function ro(e,n,t){let i=ce(e,t),o=ce(n,t);if(i===void 0||o===void 0)return e;let r=new Set(o.map(([a])=>a));return i.filter(([a])=>r.has(a)).map(([,a])=>a)}function so(e,n,t,i){let o=e===null?void 0:e,r=n===null?void 0:n,a=t===null?void 0:t,s=o===void 0?[]:ce(o,i),d=r===void 0?void 0:ce(r,i),l=a===void 0?void 0:ce(a,i);if(s===void 0||d===void 0||l===void 0)return{value:O(r,o)?a:r,clashes:[]};let h=new Map(s),c=new Map(d),u=new Map(l),m=[],H=(b,x)=>{let P=h.get(b);return P===void 0||!O(x,P)},w=(b,x,P)=>H(b,x)?(H(b,P)&&!O(x,P)&&m.push({list:i.list,key:b,name:i.nameOf(x)||i.nameOf(P)}),x):P,y=(b,x)=>h.has(b)&&!H(b,x)?void 0:x,D=d.map(([b])=>b).filter(b=>h.has(b)),At=s.map(([b])=>b).filter(b=>c.has(b)),Wi=D.length!==At.length||D.some((b,x)=>b!==At[x]),ge=[],ve=b=>{b!==void 0&&ge.push(b)};if(Wi){for(let[b,x]of d){let P=u.get(b);ve(P!==void 0?w(b,x,P):y(b,x))}for(let[b,x]of l)c.has(b)||ve(y(b,x))}else{for(let[b,x]of l){let P=c.get(b);ve(P!==void 0?w(b,P,x):y(b,x))}for(let[b,x]of d)u.has(b)||ve(y(b,x))}let $t=b=>Array.isArray(b)&&b.length===ge.length&&ge.every((x,P)=>x===b[P]);return $t(a)?{value:a,clashes:m}:$t(r)?{value:r,clashes:m}:{value:ge,clashes:m}}function lo(e,n,t,i){return e==null?ro(te(t,i.field),te(n,i.field),i):te(e,i.field)}function dt(e,n,t,i){return so(lo(e,n,t,i),te(n,i.field),te(t,i.field),i)}function ri(e,n,t){return[...dt(e,n,t,oi).clashes,...dt(e,n,t,ai).clashes]}function si(e,n,t){let i=Ot(e,n,t);for(let o of[oi,ai]){let r=dt(e,n,t,o).value,a=te(i,o.field);if(r!==a){if(r===void 0){if(!Object.hasOwn(i,o.field))continue;let{[o.field]:s,...d}=i;i=d;continue}(i===t||i===n)&&(i={...i}),i[o.field]=r}}return i}var di=100,po=3,De=class{constructor(n,t){this._undo=[];this._redo=[];this._kept=[];this._base=n,this._revision=t,this._document=n}get base(){return this._base}get revision(){return this._revision}get document(){return this._document}get canUndo(){return this._undo.length>0}get canRedo(){return this._redo.length>0}get kept(){return this._kept}get dirty(){let n=this._dirty;if(n!==void 0&&n.document===this._document&&n.base===this._base)return n.value;let t=this._document!==this._base&&!O(this._document,this._base);return this._dirty={document:this._document,base:this._base,value:t},t}apply(n,t){if(n===this._document||O(n,this._document))return(t===void 0||t!==this._coalesceKey)&&(this._coalesceKey=void 0),!1;if(t!==void 0&&t===this._coalesceKey&&this._undo.length>0){let i=this._undo[this._undo.length-1];return O(n,i)?(this._undo.pop(),this._document=i,this._coalesceKey=void 0):this._document=n,this._redo=[],!0}return this.pushUndo(this._document),this._redo=[],this._document=n,this._coalesceKey=t,!0}endCoalesce(){this._coalesceKey=void 0}undo(){this._coalesceKey=void 0;let n=this._undo.pop();return n===void 0?!1:(this._redo.push(this._document),this._document=n,!0)}redo(){this._coalesceKey=void 0;let n=this._redo.pop();return n===void 0?!1:(this.pushUndo(this._document),this._document=n,!0)}discard(){return this._coalesceKey=void 0,this.apply(this._base)}rebase(n,t){return t<this._revision?(this._kept=[],!1):this.mergeOnto(n,t)}restart(n,t){return this.mergeOnto(n,t)}mergeOnto(n,t){this._coalesceKey=void 0;let i=this._base;this._kept=this._document===i?[]:ri(i,this._document,n);let o=new Map,r=c=>{let u=o.get(c);if(u!==void 0)return u;let m=c===i?n:si(i,c,n);return m!==n&&O(m,n)&&(m=n),o.set(c,m),m},a=this._document,s=[...this._undo,this._document,...this._redo.slice().reverse()].map(r),d=this._undo.length,l=[],h=0;return s.forEach((c,u)=>{let m=l[l.length-1];m!==void 0&&(m===c||O(m,c))?u===d&&(l[l.length-1]=c):l.push(c),u===d&&(h=l.length-1)}),this._undo=l.slice(0,h),this._document=l[h],this._redo=l.slice(h+1).reverse(),this._base=n,this._revision=t,this._document!==a&&!O(this._document,a)}saved(n,t){t<this._revision||(this._coalesceKey=void 0,this._base=n,this._revision=t)}get saving(){return ue.has(this)}get saveDone(){return ue.get(this)}pushUndo(n){this._undo.push(n),this._undo.length>di&&this._undo.splice(0,this._undo.length-di)}},ue=new WeakMap;function li(e,n){if(ue.has(e))return Promise.resolve({ok:!1,revision:e.revision,merged:!1,code:"busy",message:"The HTTP actions are being saved already."});let t=uo(e,n).finally(()=>ue.delete(e));return ue.set(e,t),t}function co(e){let n=ke(e);return n.size<=n.limit?[]:[`The library is ${Math.ceil(n.size/1024)} KB, past the ${n.limit/1024} KB Home Assistant keeps.`]}async function uo(e,n){let t=!1,i=new Map,o=()=>i.size===0?{}:{kept:[...i.values()]},r=(a,s,d)=>({ok:!1,revision:e.revision,merged:t,code:a,message:s,...o(),...d===void 0?{}:{problems:d}});for(let a=1;;a++){let s=e.document,d=[...ei(s),...co(s)];if(d.length>0)return r("invalid",d.join(" "),d);let l;try{({revision:l}=await n.save(e.revision,s))}catch(h){let{code:c="unknown",message:u}=I(h);if(c!=="conflict"||a>=po)return r(c,u);let m;try{m=await n.fetch()}catch(y){let D=I(y);return r(D.code??"unknown",D.message)}let H=g(m)&&typeof m.revision=="number"?m.revision:0,w=g(m)&&g(m.document)?m.document:Xe();H<e.revision?e.restart(w,H):e.rebase(w,H);for(let y of e.kept)i.set(`${y.list}:${y.key}`,y);if(t=!0,!e.dirty)return{ok:!0,revision:e.revision,merged:t,alreadySaved:!0,...o()};continue}return e.saved(s,l),{ok:!0,revision:e.revision,merged:t,...o()}}}var F;function lt(){return F}function pi(e,n){let t=F;if(n<=0||e===void 0)return{...t===void 0?{}:{draft:t},mergedIntoEdits:!1,kept:[]};if(t===void 0||n<t.revision&&!t.dirty){let r=new De(e,n);return F=r,{draft:r,mergedIntoEdits:!1,kept:[]}}if(n===t.revision)return{draft:t,mergedIntoEdits:!1,kept:[]};let i=t.dirty,o=n<t.revision?t.restart(e,n):t.rebase(e,n);return{draft:t,mergedIntoEdits:i&&o,kept:i?t.kept:[]}}function ci(){return F??=new De(Xe(),0),F}function pt(){return F?.dirty??!1}function ui(){F=void 0}function ho(e){return e.list==="global"?e.name.trim()===""?`{{${e.key}}}`:e.name:`"${e.name.trim()===""?"an untitled action":e.name}"`}function Ce(e){if(e.length===0)return"";let n=e.map(ho);return`${n.length===1?n[0]:`${n.slice(0,-1).join(", ")} and ${n[n.length-1]}`} also changed somewhere else. ${n.length===1?"Your version was kept.":"Your versions were kept."}`}function hi(e){if(e.ok){let t=e.kept??[];if(e.alreadySaved===!0){let i=t.length>0?` ${Ce(t)}`:"";return{kind:t.length>0?"warn":"ok",text:`Nothing left to save. The same changes were saved somewhere else, as revision ${e.revision}.${i}`}}return t.length>0?{kind:"warn",text:`Saved. ${Ce(t)}`}:e.merged?{kind:"ok",text:"Saved. Changes made somewhere else were merged in."}:void 0}let n=(e.message??"").trim();switch(e.code){case"conflict":return{kind:"warn",text:"Not saved. The HTTP actions kept changing somewhere else while saving. Your edits are kept, so try Save again in a moment."};case"invalid":{let t=e.problems??[];return t.length>0?{kind:"err",text:`Not saved. ${t.join(" ")}`}:{kind:"err",text:`Not saved. Home Assistant refused the HTTP actions${n===""?".":`: ${n}`}`}}case"not_for_iphone":return{kind:"err",text:`Not saved. ${Rt()}`};case"busy":return{kind:"warn",text:"Already saving. Wait a moment for that save to finish."};case"unavailable":return{kind:"warn",text:"Not saved. Home Assistant could not store the HTTP actions just now. Your edits are kept, so try again in a moment."};case"unknown_command":return{kind:"err",text:"Not saved. Update the integration to edit HTTP actions here."};default:return{kind:"err",text:`Not saved${n===""?".":`: ${n}`}`}}}var fo=/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\],:]/g;function fi(e,n=2){let t=e.trim();if(t!==""){try{JSON.parse(t)}catch{return}return mi(t.match(fo)??[],n)}}function mi(e,n){let t=[],i=0,o=()=>t.push({kind:"ws",text:`
${" ".repeat(i*n)}`}),r=[],a=()=>r.map(d=>d.key??String(d.index??0)).join("."),s=(d,l)=>t.push(r.length===0?{kind:d,text:l}:{kind:d,text:l,path:a()});for(let d=0;d<e.length;d+=1){let l=e[d],h=e[d+1];if(l.startsWith("{{"))t.push({kind:"var",text:l});else if(l==="{"||l==="["){let c=l==="{"?"}":"]";h===c?(t.push({kind:"punct",text:l+c}),d+=1):(t.push({kind:"punct",text:l}),r.push(l==="["?{index:0}:{}),i+=1,o())}else if(l==="}"||l==="]")r.pop(),i=Math.max(0,i-1),o(),t.push({kind:"punct",text:l});else if(l===","){let c=r[r.length-1];c?.index!==void 0&&(c.index+=1),t.push({kind:"punct",text:l}),o()}else if(l===":")t.push({kind:"punct",text:": "});else if(l.startsWith('"'))if(h===":"){let c=r[r.length-1];if(c!==void 0)try{c.key=String(JSON.parse(l))}catch{c.key=l.slice(1,-1)}t.push({kind:"key",text:l})}else s("str",l);else s(l==="true"||l==="false"||l==="null"?"lit":"num",l)}return t}var mo=/\{\{[A-Za-z0-9_]+\}\}/g,bi=/\{\{[A-Za-z0-9_]+\}\}|"(?:[^"\\\n]|\\.)*"?|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\btrue\b|\bfalse\b|\bnull\b|[{}[\],:]/g;function gi(e,n=2){let t=e.trim();if(t==="")return;let i=[],o="",r=0;for(let a of t.matchAll(bi)){if(t.slice(r,a.index).trim()!=="")return;i.push(a[0]),o+=a[0].startsWith("{{")?"0":a[0],r=a.index+a[0].length}if(t.slice(r).trim()===""){try{JSON.parse(o)}catch{return}return ct(mi(i,n))}}function vi(e,n){let t=[],i=0,o=[...e.matchAll(n?bi:mo)];return o.forEach((r,a)=>{r.index>i&&t.push({kind:"ws",text:e.slice(i,r.index)});let s=r[0];i=r.index+s.length;let d;if(s.startsWith("{{"))d="var";else if(s.startsWith('"')){let l=o[a+1];d=l!==void 0&&l[0]===":"&&e.slice(i,l.index).trim()===""?"key":"str"}else s==="true"||s==="false"||s==="null"?d="lit":/^[{}[\],:]$/.test(s)?d="punct":d="num";t.push({kind:d,text:s})}),i<e.length&&t.push({kind:"ws",text:e.slice(i)}),t}function ct(e){return e.map(n=>n.text).join("")}function he(e){return e<1024?`${e} ${e===1?"byte":"bytes"}`:e<1024*1024?`${(e/1024).toFixed(1)} KB`:`${(e/(1024*1024)).toFixed(2)} MB`}var mt="ha:sel",bo="ha:tab",Ti="ha:rtab",Ai="ha:bmode",$i="ha:bwrap",ut="ha:bcopied",wi="ha:qwrap",ht="ha:qcopied",bt="ha:show:",Si="ha:auth:",_i="ha:test:",ne="ha:look",gt="network",go="#CCD8E6",vo="var(--wa-hue-green)",Pi="var(--wa-hue-purple)",wo=ie("Web requests Home Assistant sends when a watch or an iPhone runs one, from a tile, a menu, a complication or a control. A save reaches every device the next time it checks.","Web requests Home Assistant sends when a watch or a phone runs one, from a tile, a menu, a complication or a control. A save reaches every device the next time it checks."),Ei="Fixed values any action can use as {{key}}, such as a server address or a token. Change one here and every action that uses it follows.",xo="The watch records a voice clip of up to 30 seconds when the action runs and sends it as the body, as audio/mp4. Nothing to type here.",yo="This method sends no body. Pick POST, PUT, PATCH or DELETE to send one.",Ho=`Empty means ${He} seconds. Home Assistant holds it between ${Ye} and ${Ge}.`,ko="Only for a server you run whose HTTPS certificate is not publicly trusted.",Oi="With no URL the watch shows the action as needing setup.",To="Press Send to try this action. Home Assistant sends it. Nothing is saved.",Ao="For a value you choose on the watch each time, such as a brightness or a message. Type {{name}} in the URL, a header or the body, and the watch asks for it when you tap the action.",$o="This action asks for nothing. It runs as soon as you tap it.",So="filled in from Globals, so the watch does not ask",Ri=[["none","None"],["json","JSON"],["form","Form"],["text","Text"],["audio","Voice clip"]],_o={none:void 0,json:"application/json",form:"application/x-www-form-urlencoded",text:"text/plain",audio:"audio/mp4"},Po={none:"Request body",json:'{"key": "value"}',form:"key=value&other=123",text:"Plain text",audio:""},Eo=[["none","None"],["statusCode","Status code"],["bodyText","Body text"],["jsonField","JSON field"],["header","Header"],["regex","Regex"]];function Le(e,n,t){return`${e} ${e===1?n:t}`}function Oo(e){if(de(e))return`${X(e)} \xB7 no URL yet`;let n=e.url.trim().replace(/^https?:\/\//i,"");return`${X(e)} \xB7 ${n}`}function Di(e){let n=e.trim().toUpperCase();switch(n){case"GET":return{text:"GET",tone:"get"};case"POST":return{text:"POST",tone:"post"};case"PUT":return{text:"PUT",tone:"put"};case"PATCH":return{text:"PATCH",tone:"patch"};case"DELETE":return{text:"DEL",tone:"del"};default:return{text:n===""?"?":n.slice(0,5),tone:"other"}}}function Ro(e){let n=Di(e);return p`<span class="ha-mtag m-${n.tone}" title=${e.trim().toUpperCase()}>${n.text}</span>`}function xt(e){let n=e.uiState.get(mt);if(n?.kind==="action"&&q(e.document,n.id)!==void 0||n?.kind==="globals")return n;let t=L(e.document)[0];return typeof t?.id=="string"?{kind:"action",id:t.id}:void 0}function fe(e,n){n===void 0?e.uiState.delete(mt):e.uiState.set(mt,n),e.uiState.delete(ne),e.requestUpdate()}var Do=["headers","auth","body","prompts","reply","settings"];function vt(e){return`ha-sec:${e}`}var Ne="ha:reveal";function Co(e,n){e.uiState.set(bo,n),e.uiState.set(vt(n),!0),e.uiState.set(Ne,vt(n)),e.requestUpdate()}var Lo=["body","headers","paths"];function No(e){let n=e.uiState.get(Ti);return Lo.includes(n)?n:"body"}function Mo(e,n){e.uiState.set(Ti,n),e.requestUpdate()}function Ci(e){return e.uiState.get(Ai)==="raw"?"raw":"pretty"}function Io(e){return e.uiState.get($i)!==!1}function Uo(e,n){let t=n.body??n.snippet,i=fi(t),o=i!==void 0&&Ci(e)==="pretty";return{raw:t,isJson:i!==void 0,pieces:o?i:void 0,text:o?ct(i):t}}function Vo(e,n,t,i,o,r){return p`<div class="ha-tabs ${r}" role="tablist" aria-label=${e}
    @keydown=${a=>{if(a.key!=="ArrowRight"&&a.key!=="ArrowLeft"&&a.key!=="Home"&&a.key!=="End")return;let s=t.findIndex(h=>h.id===i),d=a.key==="Home"?0:a.key==="End"?t.length-1:(s+(a.key==="ArrowRight"?1:-1)+t.length)%t.length;a.preventDefault(),o(t[d].id),a.currentTarget.querySelectorAll("[role=tab]")[d]?.focus()}}>
    ${t.map(a=>p`<button type="button" role="tab" class="ha-tab ${a.id===i?"on":""}" id=${`${n}-${a.id}`}
      aria-selected=${a.id===i?"true":"false"} aria-controls=${`${n}-panel`} tabindex=${a.id===i?"0":"-1"}
      @click=${()=>o(a.id)}>${a.label}${a.extra??f}</button>`)}
  </div>`}var xi=e=>e===0?f:p`<span class="ha-tab-n">${e}</span>`;function N(e,n,t,i){return e.edit(o=>zn(t(o),n,()=>e.newId()),i)}function Me(e){let n=e.newId();return e.edit(t=>_n(t,$n(n,Sn(t)))),fe(e,{kind:"action",id:n}),n}function jo(e){let n=e.newId();return e.edit(t=>Yn(t,n,Wn(t))),fe(e,{kind:"globals"}),n}function zo(e,n){let t;e.edit(i=>{let o=Pn(i,n,()=>e.newId());return t=o.id,o.document}),t!==void 0&&fe(e,{kind:"action",id:t})}function Ie(e){return e.uiState.has(ne)?(e.uiState.delete(ne),e.requestUpdate(),!0):!1}function Li(e,n){return e.uiState.get(bt+n)===!0}function Ko(e,n){Li(e,n)?e.uiState.delete(bt+n):e.uiState.set(bt+n,!0),e.requestUpdate()}function yt(e,n,t,i,o,r=""){let a=Li(e,o);return p`<span class="ha-secret">
    <input type=${a?"text":"password"} class="mono" .value=${t} placeholder=${r} aria-label=${n}
      autocomplete="off" spellcheck="false" data-secret=${o}
      @input=${s=>i(s.target.value)} />
    <button type="button" class="ha-show" aria-pressed=${a?"true":"false"} aria-label=${`${a?"Hide":"Show"} ${n}`}
      @click=${()=>Ko(e,o)}>${a?"Hide":"Show"}</button>
  </span>`}function ft(e,n,t,i,o,r=""){return p`<div class="field ha-secret-field"><span>${n}</span>${yt(e,n,t,i,o,r)}</div>`}function Ni(e,n,t,i={}){return p`<label class="ha-switch"><input type="checkbox" .checked=${n} ?disabled=${i.disabled===!0}
    @change=${o=>t(o.target.checked)} /><span>${e}</span></label>`}function me(e,n){let t=e.uiState.get(Si+n.id);if(t!==void 0){let i=t.headerId===void 0?void 0:n.headers.find(r=>r.id===t.headerId);if(i===void 0)return{auth:t.auth.kind===t.kind?t.auth:j(t.kind)};if(t.kind==="apiKey")return{auth:{...j("apiKey"),headerName:i.name,apiKeyValue:i.value},headerId:i.id};let o=Se(i);return o!==void 0&&o.kind===t.kind?{auth:o,headerId:i.id}:{auth:j(t.kind),headerId:i.id}}return Vn(n.headers)}function Bo(e,n,t,i){let{headerId:o}=me(e,n),r=o;N(e,n.id,a=>{let s=jn(a,n.id,o,t);return r=s.headerId,s.document},i),e.uiState.set(Si+n.id,{kind:t.kind,auth:t,...r===void 0?{}:{headerId:r}}),e.requestUpdate()}function qo(e,n){let{auth:t}=me(e,n),i=(s,d)=>Bo(e,n,{...t,...s},d),o=s=>`auth:${n.id}:${s}`,r=f;t.kind==="bearer"?r=ft(e,"Token",t.token,s=>i({token:s},o("token")),o("token"),"Paste the token"):t.kind==="basic"?r=p`${V("Username",t.username,s=>i({username:s},o("user")))}
      ${ft(e,"Password",t.password,s=>i({password:s},o("password")),o("password"))}`:t.kind==="apiKey"&&(r=p`${V("Header",t.headerName,s=>i({headerName:s},o("name")),{mono:!0,placeholder:"X-Api-Key"})}
      ${ft(e,"Key",t.apiKeyValue,s=>i({apiKeyValue:s},o("key")),o("key"),"Paste the key")}`);let a=t.kind==="none"?"Add sign-in if the server asks for it. It is written as one header.":t.kind==="basic"?"Sent as an Authorization header, the username and password encoded together.":t.kind==="bearer"?"Sent as Authorization: Bearer and the token.":"Sent as a header with the key as its value.";return p`<p class="ha-line">${a}</p>
    <div class="ha-form">
      ${qe("Type",t.kind,ot,s=>i({kind:s}),{snapBack:!0})}
      ${r}
    </div>`}function Jo(e,n,t,i){return e.icons.render(n,t,i)??p`<span class="ha-glyph-dot" style=${`background:${i}`}></span>`}function Mi(e){return n=>{n.target!==n.currentTarget||n.key!=="Enter"&&n.key!==" "||(n.preventDefault(),e())}}function Fo(e,n,t,i,o){let r=Te(n),a=()=>fe(e,{kind:"action",id:n.id}),s=de(n);return p`<div class="ha-item ${o?"on":""}" role="listitem" tabindex="0" data-action=${n.id}
    aria-current=${o?"true":"false"} aria-label=${r} title=${`${r} \xB7 ${Oo(n)}`}
    @click=${d=>{d.target instanceof Element&&d.target.closest("button")||a()}}
    @keydown=${Mi(a)}>
    ${Ro(X(n))}
    <span class="ha-item-name">${r}</span>
    ${s?p`<span class="ha-need-mark" title=${Oi}>needs setup</span>`:f}
    ${Qe(n)?p`<span class="ha-mark">voice</span>`:f}
    <span class="ha-item-acts">
      <button type="button" class="icon" ?disabled=${e.busy||t===0} title="Move up" aria-label=${`Move ${r} up`}
        @click=${()=>e.edit(d=>tt(d,n.id,t-1))}>${S("up")}</button>
      <button type="button" class="icon" ?disabled=${e.busy||t===i-1} title="Move down" aria-label=${`Move ${r} down`}
        @click=${()=>e.edit(d=>tt(d,n.id,t+1))}>${S("down")}</button>
    </span>
  </div>`}function Wo(e){return e===0?"Values every action can use":`${Le(e,"value","values")} used by every action`}function Ii(e){let n=L(e.document).map(M),t=se(e.document).length,i=xt(e),o=i?.kind==="globals",r=()=>fe(e,{kind:"globals"});return p`<section class="ha-list-card" aria-label="Actions" style=${`--h:${vo}`}>
    <div class="ha-list-head">
      <span class="ha-sq" aria-hidden="true">${S("globe")}</span>
      <span class="ha-list-t" title=${wo}><b>Actions</b><small>${n.length} · all devices</small></span>
      <button type="button" class="ha-list-add ha-add" aria-label="Add an action" ?disabled=${e.busy}
        title="A new action" @click=${()=>Me(e)}>${S("plus")}<span>Add</span></button>
    </div>
    ${n.length===0?p`<div class="ha-list-note">No actions yet. Add one to send a request from the watch.</div>`:p`<div class="ha-items" role="list">${n.map((a,s)=>Fo(e,a,s,n.length,i?.kind==="action"&&i.id===a.id))}</div>`}
    <div class="ha-list-foot">
      <div class="ha-item ha-globals-item ${o?"on":""}" role="button" tabindex="0" aria-pressed=${o?"true":"false"}
        style=${`--h:${Pi}`} title=${Ei} @click=${r} @keydown=${Mi(r)}>
        <span class="ha-sq small" aria-hidden="true">${S("braces")}</span>
        <span class="ha-list-t"><b class="ha-item-name">Globals</b><small class="ha-globals-line">${Wo(t)}</small></span>
      </div>
    </div>
  </section>`}function Yo(e){let n=e.trim();if(n===""||n.startsWith("{"))return;let t=n.toLowerCase();return t.startsWith("http://")||t.startsWith("https://")?void 0:"Add http:// or https://. Without one the request will not send."}function Go(e,n){let t=n.id;return p`<div class="ha-look-pop" role="dialog" aria-label="Icon and color">
    <fieldset class="ha-set" ?disabled=${e.busy}>
      <div class="ha-stack">${tn({icons:e.icons,symbols:e.symbols},n.icon??gt,i=>e.edit(o=>Rn(o,t,i===gt?"":i),`a:${t}:icon`),`ha:icon:${t}`,{clearable:(n.icon??"")!=="",tint:n.iconColor})}</div>
      ${en("Color",n.iconColor,i=>e.edit(o=>Dn(o,t,i),`a:${t}:color`),!0,null)}
    </fieldset>
    <div class="ha-pop-foot"><span class="ha-line">The icon and color the action wears on the watch.</span>
      <button type="button" class="pe-btn ha-sm" @click=${()=>Ie(e)}>Done</button></div>
  </div>`}function Xo(e,n){let t=n.id,i=n.iconColor??go,o=e.uiState.get(ne)===t;return p`<div class="ha-titlerow">
    <span class="ha-look">
      <button type="button" class="ha-look-btn" style=${`--c:${i}`} aria-haspopup="dialog" aria-expanded=${o?"true":"false"}
        title="Icon and color" aria-label="Icon and color"
        @click=${()=>{o?e.uiState.delete(ne):e.uiState.set(ne,t),e.requestUpdate()}}>
        <span class="ha-look-glyph">${Jo(e,n.icon??gt,16,i)}</span>
      </button>
      ${o?Go(e,n):f}
    </span>
    <input type="text" class="ha-name" .value=${n.name} placeholder="My action" aria-label="Name" ?disabled=${e.busy}
      @input=${r=>e.edit(a=>On(a,t,r.target.value),`a:${t}:name`)} />
    <span class="ha-title-acts">
      <button type="button" class="pe-btn ha-sm" ?disabled=${e.busy} title="A copy with new ids, named Copy"
        @click=${()=>zo(e,t)}>${S("duplicate")}<span>Duplicate</span></button>
      <button type="button" class="pe-btn ha-sm pe-danger" ?disabled=${e.busy}
        title="Remove this action. Tiles and menu items that run it stop working."
        @click=${()=>e.edit(r=>En(r,t))}>${S("delete")}<span>Remove</span></button>
    </span>
  </div>`}function Zo(e,n){let t=n.id,i=U(e,t),o=de(n),r=X(n),a=Di(r),s=re.includes(r),d=Yo(n.url);return p`<div class="ha-reqbar">
      <div class="ha-reqbox">
        <select class="ha-method m-${a.tone}" aria-label="Method" ?disabled=${e.busy} .value=${r}
          @change=${l=>{N(e,t,h=>Cn(h,t,l.target.value)),e.requestUpdate()}}>
          ${s?f:p`<option value=${r} selected>${r}</option>`}
          ${re.map(l=>p`<option value=${l} ?selected=${l===r}>${l}</option>`)}
        </select>
        <input type="text" class="ha-url mono" .value=${n.url} placeholder="https://example.com/api" aria-label="URL"
          spellcheck="false" autocomplete="off" ?disabled=${e.busy}
          @input=${l=>N(e,t,h=>Ln(h,t,l.target.value),`a:${t}:url`)}
          @keydown=${l=>{l.key!=="Enter"||l.isComposing||(l.preventDefault(),ki(e,t))}} />
      </div>
      <button type="button" class="pe-btn pe-primary ha-send ${i.running?"busy":""}" ?disabled=${i.running||o}
        aria-busy=${i.running?"true":"false"} title=${o?"Add a URL first":"Send it now (Enter in the URL)"}
        @click=${()=>{ki(e,t)}}>${i.running?"Sending\u2026":"Send"}</button>
    </div>
    ${d===void 0&&!o?f:p`<div class="ha-barnote">
      ${d===void 0?f:p`<p class="ha-warn">${d}</p>`}
      ${o?p`<p class="ha-warn">${Oi}</p>`:f}
    </div>`}`}function Qo(e,n,t){let i=n.id,o=t===void 0?void 0:n.headers.find(a=>a.id===t),r=n.headers.filter(a=>a.id!==t);return p`<div class="ha-table ha-htable" role="table" aria-label="Headers">
    <div class="ha-tr ha-th" role="row"><span role="columnheader">Key</span><span role="columnheader">Value</span><span></span></div>
    ${o===void 0?f:p`<div class="ha-tr ha-auth-row" role="row">
      <span class="ha-td ha-ro mono" role="cell">${o.name}</span>
      <span class="ha-td ha-ro" role="cell"><span class="ha-dots" aria-label="Hidden">••••••••</span></span>
      <span class="ha-td ha-end" role="cell"><button type="button" class="ha-from-auth" title="Written by Auth. Edit it there."
        @click=${()=>Co(e,"auth")}>Auth</button></span>
    </div>`}
    ${r.map(a=>p`<div class="ha-tr" role="row">
      <span class="ha-td" role="cell"><input type="text" class="mono" .value=${a.name} placeholder="Name" aria-label="Header name" spellcheck="false"
        @input=${s=>N(e,i,d=>$e(d,i,a.id,{name:s.target.value}),`h:${a.id}:name`)} /></span>
      <span class="ha-td" role="cell">${yt(e,`${a.name.trim()||"Header"} value`,a.value,s=>N(e,i,d=>$e(d,i,a.id,{value:s}),`h:${a.id}:value`),`header:${a.id}`,"Value")}</span>
      <span class="ha-td ha-end" role="cell"><button type="button" class="icon ha-remove" title="Remove this header" aria-label=${`Remove ${a.name.trim()||"header"}`}
        @click=${()=>N(e,i,s=>it(s,i,a.id))}>${S("delete")}</button></span>
    </div>`)}
    <div class="ha-tr ha-addrow" role="row"><button type="button" class="ha-add-row" @click=${()=>N(e,i,a=>Un(a,i,e.newId()))}>${S("plus")}<span>Add header</span></button></div>
  </div>
  <p class="ha-line">Header values stay hidden until shown.</p>`}function ea(e,n){if(!Z(n))return p`<p class="ha-line keep">${yo}</p>`;let t=n.bodyContentType,i=_o[t];return p`<div class="ha-body-head">
      <label class="ha-inline"><span>Type</span>
        <select .value=${t} @change=${o=>{N(e,n.id,r=>Nn(r,n.id,o.target.value)),e.requestUpdate()}}>
          ${Ri.map(([o,r])=>p`<option value=${o} ?selected=${o===t}>${r}</option>`)}
        </select></label>
      ${i===void 0?f:p`<span class="ha-line">Sends Content-Type: ${i}, unless a header sets one.</span>`}
    </div>
    ${t==="audio"?p`<p class="ha-line keep ha-audio">${xo}</p>`:ta(e,n,t)}`}function ta(e,n,t){let i=n.body??"",o=t==="json",r=o?gi(i):void 0,a=e.uiState.get(wi)!==!1,s=e.uiState.get(ht)===!0,d=(c,u)=>{e.uiState.set(c,u),e.requestUpdate()},l=async()=>{try{await navigator.clipboard.writeText(i),d(ht,!0),setTimeout(()=>d(ht,!1),1500)}catch{}},h=o&&i.trim()!==""&&r===void 0;return p`<div class="ha-bbar ha-qbar" role="toolbar" aria-label="Body options">
      ${o?p`<button type="button" class="ha-bopt" title=${h?"The body is not JSON":"Indent the JSON"}
        ?disabled=${e.busy||r===void 0||r===i}
        @click=${()=>{r!==void 0&&N(e,n.id,c=>nt(c,n.id,r))}}>Format</button>`:f}
      <button type="button" class="ha-bopt ${a?"on":""}" aria-pressed=${a?"true":"false"} title="Wrap long lines" @click=${()=>d(wi,!a)}>Wrap</button>
      <button type="button" class="ha-bopt" title="Copy the body" ?disabled=${i===""} @click=${()=>{l()}}>${s?"Copied":"Copy"}</button>
      <span class="ha-bmeta">${h?p`<span class="ha-bad">Not JSON</span> · `:f}${he(new TextEncoder().encode(i).length)}</span>
    </div>
    <div class="ha-code ${a?"":"nowrap"}">
      <pre class="mono" aria-hidden="true">${vi(i,o).map(c=>c.kind==="ws"||c.kind==="punct"?c.text:p`<span class=${`j-${c.kind}`}>${c.text}</span>`)}${`
`}</pre>
      <textarea class="mono ha-body-text" spellcheck="false" autocapitalize="off" autocomplete="off" wrap=${a?"soft":"off"} aria-label="Body" .value=${i} placeholder=${Po[t]}
        @scroll=${c=>{let u=c.target,m=u.previousElementSibling;m!==null&&(m.scrollTop=u.scrollTop,m.scrollLeft=u.scrollLeft)}}
        @input=${c=>N(e,n.id,u=>nt(u,n.id,c.target.value),`a:${n.id}:body`)}></textarea>
    </div>`}function yi(e,n,t,i){let o=(a,s)=>e.edit(d=>Kn(d,n.id,t.id,a),s),r=et(t);return p`<div class="ha-var ${i?"unused":""}" data-key=${t.key}>
    <div class="ha-var-head"><code>{{${t.key}}}</code>
      ${i?p`<span class="ha-mark">unused, left out when saved</span>
        <button type="button" class="icon ha-remove" title="Remove" aria-label=${`Remove {{${t.key}}}`}
          @click=${()=>e.edit(a=>Bn(a,n.id,t.id))}>${S("delete")}</button>`:f}
    </div>
    ${i?f:p`<div class="ha-var-grid">
      ${V("Prompt",t.prompt,a=>o({prompt:a},`v:${t.id}:prompt`),{placeholder:"Message"})}
      ${Qt("Kind",t.kind,[["text","Text"],["number","Number"]],a=>o({kind:a}))}
      <label class="field ha-quick"><span>Quick values</span>
        <textarea rows=${Math.max(2,Math.min(6,t.presetValues.length+1))} .value=${t.presetValues.join(`
`)} placeholder="One per line"
          @input=${a=>o({presetValues:a.target.value.split(`
`)},`v:${t.id}:presets`)}></textarea></label>
      <div class="ha-only">${Ni("Only these",t.presetsOnly,a=>o({presetsOnly:a}),{disabled:r.length===0&&!t.presetsOnly})}
        <span class="ha-line keep">${r.length===0?"Add a quick value to offer only these.":t.presetsOnly?"The watch shows only the quick values, with no typing.":"The watch offers the quick values and lets you type too."}</span></div>
    </div>`}
  </div>`}function na(e,n){let t=z(e.document),i=Q(n,t),o=qn(n,t),r=i.asked.filter(a=>!n.variables.some(s=>s.key===a));return p`<p class="ha-line" title=${ni}>${Ao}</p>
    ${i.global.length===0?f:p`<p class="ha-from-globals">${i.global.map(a=>p`<code>{{${a}}}</code>`)} <span>${So}</span></p>`}
    ${i.asked.length===0&&o.length===0?p`<p class="ha-quiet">${$o}</p>`:f}
    ${le(n,t).map(a=>yi(e,n,a,!1))}
    ${r.map(a=>p`<div class="ha-var" data-key=${a}><div class="ha-var-head"><code>{{${a}}}</code><span class="ha-need-mark">not set up</span>
      <span class="ha-line keep">Sent as typed until it is set up.</span>
      <button type="button" class="pe-btn ha-sm" @click=${()=>N(e,n.id,s=>s)}>Ask for it on the watch</button></div></div>`)}
    ${o.map(a=>yi(e,n,a,!0))}`}function ia(e,n){let t=n.id,i=n.reply,o=i?.source??"none",r=U(e,t),a=i===void 0?void 0:at[i.source],s=a==="jsonPath"?V("JSON path",i?.jsonPath??"",l=>e.edit(h=>J(h,t,"jsonPath",l),`r:${t}:path`),{mono:!0,placeholder:"result.price"}):a==="headerName"?V("Header",i?.headerName??"",l=>e.edit(h=>J(h,t,"headerName",l),`r:${t}:header`),{mono:!0,placeholder:"X-RateLimit-Remaining"}):a==="pattern"?V("Pattern",i?.pattern??"",l=>e.edit(h=>J(h,t,"pattern",l),`r:${t}:pattern`),{mono:!0,placeholder:"temperature=([0-9.]+)"}):f,d=i===void 0?"Pick what to take from the reply to show on the watch, as a tile's value or in the banner after it runs.":a==="jsonPath"?"Or type the path: keys joined by dots, a number for an item of a list (data.0.temp).":a==="pattern"?"The first group in brackets, else the whole match.":"Shown on the watch, as a tile's value or in the banner after it runs.";return p`${a==="jsonPath"?p`<p class="ha-info">Press Send, then click a value in the response below to use it as the reply value.</p>`:f}
    <p class="ha-line">${d}</p>
    <div class="ha-form">
      ${qe("Read",o,Eo,l=>e.edit(h=>_e(h,t,l==="none"?void 0:l)),{snapBack:!0})}
      ${s}
      ${i===void 0?f:V("Unit",i.unit??"",l=>e.edit(h=>J(h,t,"unit",l),`r:${t}:unit`),{placeholder:"\xB0, $, kWh"})}
    </div>
    ${i===void 0?f:p`<p class="ha-reply-now" role="status">${r.reply===void 0||r.running?p`<span class="ha-muted">Press Send to see the value the watch would show.</span>`:p`On the watch, from the last answer: ${Vi(n,r)}`}</p>`}`}function oa(e,n){let t=n.id;return p`<div class="ha-form ha-settings">
      ${Zt("Timeout",n.timeout,i=>e.edit(o=>Mn(o,t,i),`a:${t}:timeout`),{optional:!0,min:Ye,max:Ge,step:1,unit:"s",placeholder:String(He),def:null})}
      <p class="ha-line ha-under">${Ho}</p>
    </div>
    <div class="ha-setting">
      ${Ni("Accept a self-signed certificate",n.allowsUntrustedCertificate,i=>e.edit(o=>In(o,t,i)))}
      <p class="ha-line">${ko}</p>
    </div>
    ${n.presentsClientCertificate?p`<p class="ha-cert">This action asks for a client certificate. ${Re}</p>`:f}`}function aa(e){return Z(e)?e.bodyContentType==="audio"||(e.body??"").trim()!=="":!1}var ra={headers:{title:"Headers",icon:"list",hue:"var(--wa-hue-blue)"},auth:{title:"Auth",icon:"lock",hue:"var(--wa-hue-orange)"},body:{title:"Body",icon:"note",hue:"var(--wa-hue-yellow)"},prompts:{title:"Ask on watch",short:"Watch",icon:"watch",hue:"var(--wa-hue-pink)"},reply:{title:"Reply value",short:"Reply",icon:"arrow",hue:"var(--wa-hue-green)"},settings:{title:"Settings",icon:"sliders",hue:"var(--wa-hue-grey)"}},sa={statusCode:"status code",bodyText:"body text",jsonField:"JSON field",header:"header",regex:"regex"},Hi=Object.fromEntries(Ri);function da(e,n,t){switch(t){case"headers":{let i=n.headers.length;return i===0?"None":Le(i,"header","headers")}case"auth":{let i=me(e,n).auth.kind;return ot.find(([o])=>o===i)?.[1]??"None"}case"body":{if(!Z(n))return"No body";let i=n.bodyContentType;if(i==="audio")return Hi.audio;let o=n.body??"";return o.trim()===""?"Empty":`${i==="none"?"Text":Hi[i]} \xB7 ${he(new TextEncoder().encode(o).length)}`}case"prompts":{let i=le(n,z(e.document)).length;return i===0?"Off":Le(i,"value","values")}case"reply":{let i=n.reply;return i===void 0?"Off":`On \xB7 ${sa[i.source]??"set"}`}case"settings":return`${n.timeout??He} s${n.allowsUntrustedCertificate?" \xB7 any certificate":""}`}}function la(e,n,t){return t==="auth"?me(e,n).auth.kind!=="none":t==="body"?aa(n):t==="reply"?n.reply!==void 0:!1}function Ui(e){let n=xt(e);if(n?.kind!=="action")return f;let t=q(e.document,n.id);if(t===void 0)return f;let i=M(t),{headerId:o}=me(e,i),r=s=>{let d=s==="headers"?Qo(e,i,o):s==="auth"?qo(e,i):s==="body"?ea(e,i):s==="prompts"?na(e,i):s==="reply"?ia(e,i):oa(e,i);return p`<div class="ha-sec-b sec-${s}"><fieldset class="ha-set" ?disabled=${e.busy}>${d}</fieldset></div>`},a=Do.map(s=>{let d=ra[s];return{key:vt(s),title:d.title,...d.short===void 0?{}:{short:d.short},icon:d.icon,hue:d.hue,summary:da(e,i,s),changed:la(e,i,s),body:r(s)}});return jt(e.uiState,a,`ha:${i.id}`,()=>e.requestUpdate(),"ha-folds")}function pa(e,n){let t=n.reply;if(t===void 0||e.reply===void 0)return{found:!1,stale:!1};if(n.sent===JSON.stringify(e.reply))return t.value===null?{found:!1,stale:!1}:{value:t.value,found:!0,stale:!1};if(e.reply.source!=="jsonField"||t.leaves===void 0)return{found:!1,stale:!0};let i=(e.reply.jsonPath??"").trim(),o=t.leaves.find(a=>a.path===i);return o!==void 0?{value:`${o.value}${e.reply.unit??""}`,found:!0,stale:!1}:{found:!1,stale:i!==""&&t.leaves.some(a=>a.path.startsWith(`${i}.`))||t.leaves_cut===!0||i===""}}function U(e,n){return e.uiState.get(_i+n)??{values:{},running:!1,run:0}}function wt(e,n,t){e.uiState.set(_i+n,t),e.requestUpdate()}function ca(e,n,t){let i={};for(let o of le(e,n)){let r=t[o.key];i[o.key]=r!==void 0?r:o.presetValues[0]??""}return i}async function ki(e,n){let t=q(e.document,n);if(t===void 0)return;let i=M(t);if(de(i))return;let o=U(e,n);if(o.running)return;let r=o.run+1,a=ca(i,z(e.document),o.values);wt(e,n,{values:o.values,running:!0,run:r});let s=se(e.document),d;try{let l=await e.test(t,s,a);d={values:U(e,n).values,running:!1,reply:l,sent:JSON.stringify(i.reply),run:r}}catch(l){d={values:U(e,n).values,running:!1,error:ua(l),run:r}}U(e,n).run===r&&wt(e,n,d)}function ua(e){let n=e,t=typeof n?.code=="string"?n.code:typeof n?.error?.code=="string"?n.error.code:void 0,i=typeof n?.message=="string"?n.message:typeof n?.error?.message=="string"?n.error.message:"";return t==="unknown_command"?"This version of the integration cannot test an action. Update it to test here.":t==="invalid"?`Home Assistant could not build the request${i===""?".":`: ${i}`}`:i===""?"No answer from Home Assistant.":i}function ha(e,n,t,i){let o=et(t),r=i.values[t.key]??o[0]??"",a=l=>wt(e,n.id,{...U(e,n.id),values:{...U(e,n.id).values,[t.key]:l}}),s=t.prompt.trim()===""?t.key:t.prompt.trim();if(t.presetsOnly&&o.length>0)return p`<label class="ha-tv"><span>${s}</span>
      <select .value=${r} @change=${l=>a(l.target.value)}>
        ${o.map(l=>p`<option value=${l} ?selected=${l===r}>${l}</option>`)}
      </select></label>`;let d=`ha-q-${t.id}`;return p`<label class="ha-tv"><span>${s}</span>
    <input type="text" inputmode=${t.kind==="number"?"decimal":f} .value=${r} list=${o.length===0?f:d}
      placeholder=${t.key} @input=${l=>a(l.target.value)} />
    ${o.length===0?f:p`<datalist id=${d}>${o.map(l=>p`<option value=${l}></option>`)}</datalist>`}</label>`}function fa(e){return e.status===null?"err":e.status>=200&&e.status<300?"ok":"warn"}function Vi(e,n){let t=pa(e,n);return p`<span class="ha-val"><b>Value</b>${t.found?p`<code>${t.value}</code>`:p`<span class="ha-muted">${t.stale?"Send to see it":"Not found"}</span>`}</span>`}function ma(e,n,t){if(t.body_binary===!0)return p`<p class="ha-quiet">The body is not text (${he(t.body_size??0)}).</p>`;let i=Uo(e,t);if(i.raw==="")return p`<p class="ha-quiet">No body.</p>`;let o=i.isJson?Ci(e):"raw",r=Io(e),a=new Set((t.leaves??[]).map(u=>u.path)),s=n.reply?.source==="jsonField"?(n.reply.jsonPath??"").trim():void 0,d=e.uiState.get(ut)===!0,l=(u,m)=>{e.uiState.set(u,m),e.requestUpdate()},h=async()=>{try{await navigator.clipboard.writeText(i.text),l(ut,!0),setTimeout(()=>l(ut,!1),1500)}catch{}},c=(u,m)=>p`<button type="button" class="ha-bopt ${o===u?"on":""}" aria-pressed=${o===u?"true":"false"}
    ?disabled=${!i.isJson} title=${i.isJson?u==="pretty"?"Indented and colored":"As the server sent it":"The body is not JSON"}
    @click=${()=>l(Ai,u)}>${m}</button>`;return p`<div class="ha-bbar" role="toolbar" aria-label="Body options">
      <span class="ha-bseg">${c("pretty","Pretty")}${c("raw","Raw")}</span>
      <button type="button" class="ha-bopt ${r?"on":""}" aria-pressed=${r?"true":"false"} title="Wrap long lines" @click=${()=>l($i,!r)}>Wrap</button>
      <button type="button" class="ha-bopt" title="Copy the body as shown" @click=${()=>{h()}}>${d?"Copied":"Copy"}</button>
      <span class="ha-bmeta">${i.isJson?"JSON":"Text"}${t.body_size===void 0?f:p` · ${he(t.body_size)}`}${t.body===void 0?p` · <span title="Update the integration to see the whole body.">first line only</span>`:f}${t.body_cut===!0?" \xB7 cut at the size limit":f}</span>
    </div>
    ${a.size===0||i.pieces===void 0?f:p`<p class="ha-info ha-pickline">Click a value to use it as the reply value.</p>`}
    <pre class="ha-snippet mono ${r?"":"nowrap"}">${i.pieces===void 0?i.text:i.pieces.map(u=>{if(u.kind==="ws"||u.kind==="punct")return u.text;if(u.path===void 0||!a.has(u.path))return p`<span class=${`j-${u.kind}`}>${u.text}</span>`;let m=u.path,H=s===m;return p`<span class=${`j-${u.kind} j-pick ${H?"on":""}`} role="button" tabindex="0" aria-pressed=${H?"true":"false"}
          title=${H?`The reply value: ${m}`:`Use ${m} as the reply value`}
          @click=${()=>{e.busy||e.edit(w=>Pe(w,n.id,m))}}
          @keydown=${w=>{w.key!=="Enter"&&w.key!==" "||(w.preventDefault(),e.busy||e.edit(y=>Pe(y,n.id,m)))}}>${u.text}</span>`})}</pre>`}function ba(e,n,t){let i=No(e),o=Object.entries(t.headers??{}),r=[{id:"body",label:"Body"},{id:"headers",label:"Headers",extra:xi(o.length)},{id:"paths",label:"Paths",extra:xi(t.paths.length)}],a;return i==="body"?a=ma(e,n,t):i==="headers"?a=o.length===0?p`<p class="ha-quiet">No headers.</p>`:p`<div class="ha-rlist" role="list" aria-label="Reply headers">
      ${o.map(([s,d])=>{let l=n.reply?.source==="header"&&n.reply.headerName===s;return p`<div class="ha-rrow ${l?"on":""}" role="listitem"><code>${s}</code><span class="mono ha-rval">${d}</span>
          <button type="button" class="ha-use" title=${`Read the ${s} header`} ?disabled=${e.busy}
            @click=${()=>e.edit(h=>Fn(h,n.id,s))}>${l?"Reply value":"Use"}</button></div>`})}</div>`:a=t.paths.length===0?p`<p class="ha-quiet">No JSON fields found.</p>`:p`<div class="ha-rlist" role="list" aria-label="JSON fields found">
      ${t.paths.map(s=>{let d=n.reply?.source==="jsonField"&&n.reply.jsonPath===s.path;return p`<button type="button" role="listitem" class="ha-rrow ha-path ${d?"on":""}" title=${`${s.path} is ${s.value}. Read this field.`} ?disabled=${e.busy}
          @click=${()=>e.edit(l=>Pe(l,n.id,s.path))}><code>${s.path}</code><span class="mono ha-rval">${s.value}</span><span class="ha-use-word">${d?"Reply value":"Use"}</span></button>`})}</div>`,p`${Vo("Response","ha-rtab",r,i,s=>Mo(e,s),"ha-resp-tabs")}
    <div class="ha-resp-body" role="tabpanel" id="ha-rtab-panel" aria-labelledby=${`ha-rtab-${i}`}>${a}</div>`}function ga(e,n){let t=U(e,n.id),i=le(n,z(e.document)),o=t.running?void 0:t.reply,r=o===void 0?void 0:fa(o),a=o===void 0;return p`<section class="ha-resp ${a?"calm":"got"}" aria-label="Reply">
    <div class="ha-resp-head" role="status">
      ${a?p`<b class="ha-resp-t">Reply</b>`:p`
        <span class="ha-status ${r}">${o.status===null?"No answer":`HTTP ${o.status}`}</span>
        <span class="ha-ms">${o.elapsed_ms} ms</span>
        ${n.reply===void 0?f:Vi(n,t)}`}
    </div>
    ${i.length===0?f:p`<div class="ha-testvals" role="group" aria-label="Test values"><span class="ha-cap2">Test values</span>
      ${i.map(s=>ha(e,n,s,t))}</div>`}
    ${t.running?p`<p class="ha-quiet ha-pad ha-resp-wait">Sending…</p>`:t.error!==void 0?p`<p class="ha-test-err ha-pad" role="status">${t.error}</p>`:o===void 0?p`<p class="ha-quiet ha-pad ha-resp-wait">${To}${Qe(n)?" A test sends no voice clip.":""}</p>`:p`${o.error?p`<p class="ha-test-err ha-pad">${o.error}</p>`:f}${ba(e,n,o)}`}
  </section>`}function va(e,n){return p`<div class="ha-main-in" data-action=${n.id}>
    ${Xo(e,n)}
    ${Zo(e,n)}
    ${ga(e,n)}
  </div>`}function wa(e){let n=se(e.document).map(Ze),t=new Map;for(let i of n)t.set(i.key.trim(),(t.get(i.key.trim())??0)+1);return p`<div class="ha-main-in ha-globals">
    <div class="ha-titlerow">
      <span class="ha-sq" style=${`--h:${Pi}`} aria-hidden="true">${S("braces")}</span>
      <h3 class="ha-h">Globals</h3><span class="ha-count">${n.length}</span>
      <span class="ha-title-acts"></span>
    </div>
    <div class="ha-scroll">
      <p class="ha-line ha-glead">${Ei}</p>
      <fieldset class="ha-set" ?disabled=${e.busy}>
      <div class="ha-table ha-gtable" role="table" aria-label="Globals">
        <div class="ha-tr ha-th" role="row"><span role="columnheader">Key</span><span role="columnheader">Value</span><span role="columnheader">Used by</span><span></span></div>
        ${n.map(i=>{let o=i.key.trim(),r=Qn(e.document,o);return p`<div class="ha-tr" role="row" data-global=${i.id}>
            <span class="ha-td" role="cell"><input type="text" class="mono" .value=${i.key} placeholder="haurl"
              aria-label="Key" spellcheck="false" @input=${a=>e.edit(s=>Gn(s,i.id,a.target.value),`g:${i.id}:key`)} /></span>
            <span class="ha-td" role="cell">${yt(e,`${o===""?"Global":o} value`,i.value,a=>e.edit(s=>Xn(s,i.id,a),`g:${i.id}:value`),`global:${i.id}`,"https://ha.local:8123")}</span>
            <span class="ha-td ha-users" role="cell" title=${r.length===0?"No action uses it yet.":`Used by ${r.join(", ")}.`}>${r.length===0?p`<span class="ha-muted">Not used yet</span>`:Le(r.length,"action","actions")}</span>
            <span class="ha-td ha-end" role="cell"><button type="button" class="icon ha-remove" aria-label=${`Remove ${o===""?"this global":`{{${o}}}`}`}
              title=${r.length===0?"Remove this global":"Remove this global. The actions that use it send the {{key}} as typed."}
              @click=${()=>e.edit(a=>Zn(a,i.id))}>${S("delete")}</button></span>
            ${o===""?p`<p class="ha-warn ha-rowwarn">A global needs a key before it can be saved.</p>`:(t.get(o)??0)>1?p`<p class="ha-warn ha-rowwarn">Another global has this key. Each key must be its own.</p>`:f}
          </div>`})}
        <div class="ha-tr ha-addrow" role="row"><button type="button" class="ha-add-row ha-add-global" @click=${()=>jo(e)}>${S("plus")}<span>Add global</span></button></div>
      </div>
      </fieldset>
      <p class="ha-line">Type {{key}} in a URL, header or body. It is filled in as typed, before the values asked for on the watch. Values stay hidden until shown.</p>
    </div>
  </div>`}function ji(e){let n=xt(e);return n?.kind==="globals"?wa(e):n?.kind==="action"?va(e,M(q(e.document,n.id))):p`<div class="ha-empty-main">
    <b>${Ee}</b>
    <span>${ie("An HTTP action is a web request a watch or an iPhone asks Home Assistant to send.","An HTTP action is a web request a watch or a phone asks Home Assistant to send.")} Add one to start, or a global for a value several actions share.</span>
    <button type="button" class="pe-btn pe-primary" ?disabled=${e.busy} @click=${()=>Me(e)}>${S("plus")}<span>${Oe}</span></button>
  </div>`}var zi=we`
  .mono, input[type].mono, textarea.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .ha-glyph-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
  .ha-muted { color: var(--wa-muted); }
  .ha-line { margin: 0; font-size: 12px; line-height: 1.45; color: var(--wa-muted); }
  .ha-quiet { margin: 0; font-size: 12.5px; color: var(--wa-muted); }
  .ha-warn { margin: 0; font-size: 12px; line-height: 1.45; color: var(--wa-amber); }
  .ha-test-err { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-need); }
  fieldset.ha-set { margin: 0; padding: 0; border: 0; min-width: 0; display: contents; }

  /* ── the collection: one grouped list, as the gaps board draws it ── */
  .ha-list-card {
    display: flex; flex-direction: column; min-height: 0; max-height: 100%; overflow: hidden;
    border-radius: 18px; border: 1px solid var(--wa-line); background: var(--wa-card);
  }
  .ha-list-head { flex: none; display: flex; align-items: center; gap: 12px; padding: 12px 12px 12px 14px; border-bottom: 1px solid var(--wa-line); }
  .ha-sq {
    flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 9px;
    background: var(--h); color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .22), 0 1px 2px rgb(0 0 0 / .18);
  }
  .ha-sq svg.ui-icon { width: 17px; height: 17px; }
  .ha-sq.small { width: 26px; height: 26px; border-radius: 8px; }
  .ha-sq.small svg.ui-icon { width: 15px; height: 15px; }
  .ha-list-t { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1 1 auto; }
  .ha-list-t > b { font-size: 14px; font-weight: 600; color: var(--wa-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ha-list-t > small { font-size: 12.5px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  button.ha-list-add {
    flex: none; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px 0 10px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
  }
  button.ha-list-add:hover:not(:disabled) { background: var(--wa-hover); }
  button.ha-list-add:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.ha-list-add:disabled { opacity: .5; cursor: default; }
  .ha-list-note { flex: none; padding: 12px 14px; font-size: 12.5px; color: var(--wa-muted); }
  .ha-items { display: flex; flex-direction: column; overflow-y: auto; min-height: 0; flex: 0 1 auto; scrollbar-width: thin; }
  .ha-item {
    position: relative; display: flex; align-items: center; gap: 10px; min-height: 41px; padding: 0 14px;
    cursor: pointer; user-select: none; font-size: 13.5px; color: var(--wa-ink); flex: none; background: var(--wa-card);
    --h: var(--wa-hue-green);
  }
  .ha-items > .ha-item + .ha-item { border-top: 1px solid var(--wa-line); }
  .ha-item:hover { background: color-mix(in srgb, var(--h) 6%, var(--wa-card)); }
  .ha-item.on { background: color-mix(in srgb, var(--h) 13%, var(--wa-card)); }
  .ha-item:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  .ha-item-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ha-item.on .ha-item-name { font-weight: 600; }
  .ha-mtag {
    flex: none; width: 40px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px; font-weight: 700; letter-spacing: .02em; color: var(--wa-muted);
  }
  .m-get { color: var(--wa-hue-green); }
  .m-post { color: var(--wa-hue-orange); }
  .m-put { color: var(--wa-hue-blue); }
  .m-patch { color: var(--wa-hue-yellow); }
  .m-del { color: var(--wa-hue-red); }
  .m-other { color: var(--wa-muted); }
  .ha-need-mark { flex: none; font-size: 10.5px; font-weight: 600; color: var(--wa-amber); white-space: nowrap; }
  .ha-mark { flex: none; font-size: 10.5px; font-weight: 500; color: var(--wa-muted); white-space: nowrap; }
  /* The move buttons sit over the row's right end, on its own ground, only
     while the row is under the pointer or holds the focus, so at rest the
     name has the whole width. */
  .ha-item-acts {
    position: absolute; right: 6px; top: 50%; transform: translateY(-50%); display: inline-flex; gap: 0;
    padding-left: 6px; border-radius: 6px; background: inherit; opacity: 0; pointer-events: none;
  }
  .ha-item:is(:hover, :focus-within) .ha-item-acts { opacity: 1; pointer-events: auto; }
  .ha-item-acts button.icon { width: 22px; height: 22px; }
  .ha-item-acts button.icon svg.ui-icon { width: 12px; height: 12px; }
  .ha-item-acts button.icon:disabled { opacity: .3; }
  @media (hover: none) { .ha-item-acts { position: static; transform: none; opacity: 1; pointer-events: auto; } }
  .ha-list-foot { flex: none; border-top: 1px solid var(--wa-line); }
  .ha-item.ha-globals-item { gap: 12px; min-height: 56px; padding: 8px 14px; }
  .ha-globals-item .ha-list-t > b { font-size: 13.5px; }
  .ha-count {
    flex: none; min-width: 20px; height: 18px; padding: 0 6px; border-radius: 12px; display: inline-grid; place-items: center;
    font-size: 11px; font-weight: 600; color: var(--wa-muted); background: var(--wa-field); font-variant-numeric: tabular-nums;
  }

  /* ── the main pane ── */
  .ha-main-in { display: flex; flex-direction: column; min-height: 0; min-width: 0; flex: 1 1 auto; container: hamain / inline-size; }
  .ha-resp, .ha-tabs, .ha-scroll { min-width: 0; }
  .ha-titlerow { flex: none; display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 0 12px; }
  .ha-title-acts { margin-left: auto; display: inline-flex; gap: 6px; flex: none; }
  .ha-h { margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -.01em; }
  .pe-btn.ha-sm { min-height: 30px; padding: 0 12px; font-size: 12.5px; font-weight: 600; }
  .pe-btn.ha-sm svg.ui-icon { width: 13px; height: 13px; }
  .ha-look { position: relative; flex: none; }
  button.ha-look-btn {
    display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border-radius: 999px; cursor: pointer;
    border: 1px solid var(--wa-line-strong); background: color-mix(in srgb, var(--c, #888) 22%, #000);
  }
  button.ha-look-btn:hover { border-color: color-mix(in srgb, var(--wa-ink) 34%, var(--wa-card)); }
  button.ha-look-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.ha-look-btn[aria-expanded="true"] { border-color: var(--wa-accent); }
  .ha-look-glyph { display: grid; place-items: center; width: 18px; height: 18px; }
  .ha-look-glyph svg { width: 16px; height: 16px; display: block; }
  .ha-look-pop {
    position: absolute; top: calc(100% + 6px); left: 0; z-index: 40; width: 360px; max-width: calc(100cqw - 24px);
    max-height: 420px; overflow: auto; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px;
    background: var(--wa-card); border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-md); box-shadow: var(--wa-shadow-pop);
    --wa-lab: 52px;
  }
  .ha-stack .field { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 2px 0; }
  .ha-pop-foot { display: flex; align-items: center; gap: 8px; padding-top: 6px; }
  .ha-pop-foot .ha-line { flex: 1; }
  input.ha-name {
    flex: 1 1 auto; min-width: 0; max-width: 520px; height: 36px; padding: 0 8px; margin-left: -4px;
    font-size: 18px; font-weight: 600; letter-spacing: -.01em; border-color: transparent; background: transparent;
  }
  input.ha-name:hover:not(:disabled) { border-color: var(--wa-line-strong); }

  .ha-reqbar { flex: none; display: flex; align-items: stretch; gap: 8px; padding: 0 0 8px; }
  /* The method and the address, each its own box, then Send. */
  .ha-reqbox { flex: 1 1 auto; min-width: 0; display: flex; align-items: stretch; gap: 8px; height: 40px; }
  .ha-reqbox select.ha-method {
    flex: none; width: 96px; height: 100%; border: 1px solid var(--wa-line-strong); border-radius: 10px;
    background-color: var(--wa-card); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; font-weight: 700;
    padding-left: 12px;
  }
  .ha-reqbox select.ha-method option { color: var(--wa-ink); }
  .ha-reqbox input.ha-url {
    flex: 1 1 auto; min-width: 0; height: 100%; border: 1px solid var(--wa-line-strong); border-radius: 10px;
    background: var(--wa-input); color: var(--wa-ink); font-size: 13px; padding: 0 12px;
  }
  .ha-reqbox :is(select.ha-method, input.ha-url):focus-visible { outline: none; border-color: var(--wa-sel-ring); box-shadow: var(--wa-ring); }
  /* Send: the mint of the panel's "you are here", the screen's one loud button. */
  .pe-btn.ha-send {
    flex: none; min-width: 92px; min-height: 40px; border-radius: 10px; border-color: transparent; font-weight: 600;
    background: color-mix(in srgb, var(--wa-pick-line) 55%, var(--wa-pick-ink)); color: var(--wa-bg);
  }
  .pe-btn.ha-send:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-pick-line) 70%, var(--wa-pick-ink)); filter: none; }
  .pe-btn.ha-send:disabled { opacity: .5; }
  .pe-btn.ha-send.busy { opacity: .75; cursor: progress; }
  .ha-barnote { flex: none; padding: 0 2px 8px; display: flex; flex-direction: column; gap: 2px; }
  @container hamain (max-width: 520px) {
    .ha-reqbar { flex-wrap: wrap; }
    .ha-reqbox { flex-basis: 100%; }
    .pe-btn.ha-send { flex: 1 1 auto; }
    .ha-titlerow { flex-wrap: wrap; }
    .ha-tabs { flex-wrap: wrap; }
    button.ha-tab { padding: 0 8px; }
    .ha-reqbox { flex-wrap: wrap; height: auto; }
    .ha-reqbox select.ha-method, .ha-reqbox input.ha-url { height: 40px; }
    .ha-reqbox input.ha-url { flex-basis: 100%; }
  }
  /* The same on a phone, where the request has no box of its own to
     measure (the columns are one). */
  @container (max-width: 520px) {
    .ha-reqbar { flex-wrap: wrap; }
    .ha-reqbox { flex-basis: 100%; flex-wrap: wrap; height: auto; }
    .ha-reqbox select.ha-method, .ha-reqbox input.ha-url { height: 40px; }
    .ha-reqbox input.ha-url { flex-basis: 100%; }
    .pe-btn.ha-send { flex: 1 1 auto; }
    .ha-titlerow { flex-wrap: wrap; }
  }

  .ha-tabs { flex: none; display: flex; align-items: stretch; gap: 2px; padding: 0 8px; border-bottom: 1px solid var(--wa-line); overflow-x: auto; scrollbar-width: none; }
  button.ha-tab {
    flex: none; display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 10px; margin-bottom: -1px;
    border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--wa-muted);
    font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; white-space: nowrap;
  }
  button.ha-tab:hover { color: var(--wa-ink); }
  button.ha-tab.on { color: var(--wa-ink); border-bottom-color: var(--wa-ink); font-weight: 600; }
  button.ha-tab:focus-visible { outline: none; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); border-radius: 6px 6px 0 0; }
  .ha-tab-n { font-size: 11px; font-weight: 600; color: var(--wa-muted); font-variant-numeric: tabular-nums; }

  /* A section's body on the right: its controls one under another. */
  .ha-sec-b { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .ha-folds .ff-b { padding: 12px 14px 16px; }
  /* Hints off: the plain help lines go. A warning, the line that says why
     a section is empty, and a status stay. */
  .ha-side-col[data-help="off"] .ha-sec-b .ha-line:not(.keep) { display: none; }

  /* A form in a tab: titles in a short column, controls at their own width. */
  .ha-form { --wa-lab: 92px; display: flex; flex-direction: column; gap: 4px; max-width: 520px; }
  .ha-form .field select { width: auto; min-width: 200px; max-width: 100%; justify-self: start; }
  .ha-form .field.num > :last-child { width: 110px; justify-self: start; }
  .ha-form .ha-under { margin-left: calc(var(--wa-lab) + 8px); }
  .ha-setting { display: flex; flex-direction: column; gap: 4px; }
  .ha-setting > .ha-line { margin-left: 40px; }
  .ha-cert { padding: 8px 10px; border: 1px solid var(--wa-amber-line); border-radius: 8px; max-width: 620px; }
  label.ha-switch { display: inline-flex; align-items: center; gap: 8px; min-height: 28px; font-size: 13px; cursor: pointer; }
  label.ha-switch:has(input:disabled) { cursor: default; color: var(--wa-muted); }

  /* A secret: a password box with its own Show. */
  .ha-secret { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .ha-secret > input { flex: 1; min-width: 0; }
  input[type=password] {
    font: inherit; font-size: 13px; font-weight: 500; color: var(--wa-ink); min-height: 28px; height: 28px;
    padding: 0 9px; border-radius: 8px; border: 1px solid var(--wa-line-strong); background: var(--wa-input);
  }
  input[type=password]:focus-visible { outline: none; border-color: var(--wa-accent); box-shadow: var(--wa-ring); }
  .ha-secret > input[type=text] { height: 28px; min-height: 28px; padding: 0 9px; font-size: 12px; }
  .ha-secret > input[type=password] { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
  button.ha-show {
    flex: none; height: 24px; padding: 0 8px; border-radius: 999px; border: 1px solid var(--wa-line);
    background: transparent; color: var(--wa-muted); font: inherit; font-size: 11.5px; cursor: pointer;
  }
  button.ha-show:hover { color: var(--wa-ink); background: var(--wa-hover); }
  button.ha-show:focus-visible { outline: none; box-shadow: var(--wa-ring); }

  /* A key and value table: hairlines between rows and cells, the boxes flat
     in their cells, as an HTTP client draws one. */
  .ha-table { --cols: minmax(0, 2fr) minmax(0, 3fr) 48px; max-width: 1100px; border: 1px solid var(--wa-line); border-radius: 10px; overflow: hidden; }
  .ha-gtable { --cols: minmax(0, 2fr) minmax(0, 3fr) 110px 48px; }
  .ha-tr { display: grid; grid-template-columns: var(--cols); align-items: stretch; border-top: 1px solid var(--wa-line); }
  .ha-tr:first-child { border-top: 0; }
  .ha-th { background: var(--wa-field); }
  .ha-th > span { padding: 6px 10px; font-size: 12px; font-weight: 600; color: var(--wa-muted); }
  .ha-td { display: flex; align-items: center; min-width: 0; min-height: 34px; border-left: 1px solid var(--wa-line); }
  .ha-td:first-child { border-left: 0; }
  .ha-td > input[type=text], .ha-td .ha-secret > input {
    width: 100%; height: 34px; min-height: 34px; border: 0; border-radius: 0; background: transparent; font-size: 12.5px; padding: 0 10px;
  }
  .ha-td > input[type=text]:focus-visible, .ha-td .ha-secret > input:focus-visible { box-shadow: inset 0 0 0 1px var(--wa-accent); }
  .ha-td .ha-secret { flex: 1; gap: 4px; padding-right: 6px; }
  .ha-td.ha-end { justify-content: center; }
  .ha-td.ha-ro { padding: 0 10px; font-size: 12.5px; color: var(--wa-muted); }
  .ha-dots { letter-spacing: .1em; }
  .ha-td.ha-users { padding: 0 10px; font-size: 12px; white-space: nowrap; }
  .ha-rowwarn { grid-column: 1 / -1; padding: 0 10px 6px; }
  button.ha-from-auth {
    height: 20px; padding: 0 7px; border-radius: 999px; border: 1px solid var(--wa-line-strong); background: transparent;
    font: inherit; font-size: 10.5px; font-weight: 600; color: var(--wa-muted); cursor: pointer;
  }
  button.ha-from-auth:hover { color: var(--wa-ink); }
  button.icon.ha-remove { width: 26px; height: 26px; }
  button.icon.ha-remove:hover:not(:disabled) { color: var(--wa-need); }
  .ha-addrow { display: block; }
  button.ha-add-row {
    display: flex; align-items: center; gap: 6px; width: 100%; height: 34px; padding: 0 10px; border: 0; background: transparent;
    font: inherit; font-size: 12.5px; color: var(--wa-muted); cursor: pointer; text-align: left;
  }
  button.ha-add-row svg.ui-icon { width: 13px; height: 13px; }
  button.ha-add-row:hover:not(:disabled) { color: var(--wa-ink); background: var(--wa-hover); }
  button.ha-add-row:focus-visible { outline: none; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); }
  @container hamain (max-width: 560px) {
    .ha-gtable { --cols: minmax(0, 1fr) minmax(0, 1.4fr) 40px; }
    .ha-gtable .ha-users, .ha-gtable .ha-th > span:nth-child(3) { display: none; }
  }

  .ha-body-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; }
  label.ha-inline { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; color: var(--wa-label, var(--wa-muted)); }
  label.ha-inline select { min-width: 130px; }
  .ha-qbar { position: static; margin: 0; padding: 0; background: none; }
  .ha-bad { color: var(--wa-amber); font-weight: 600; }
  .ha-code { position: relative; flex: 1 1 auto; min-height: 140px; border: 1px solid var(--wa-line-strong); border-radius: 10px; background: var(--wa-input); overflow: hidden; }
  .ha-code:focus-within { border-color: color-mix(in srgb, var(--wa-accent) 60%, var(--wa-line-strong)); }
  .ha-code pre, .ha-code textarea.ha-body-text {
    position: absolute; inset: 0; width: 100%; height: 100%; min-height: 0; margin: 0; box-sizing: border-box; border: 0; border-radius: 0; outline: none; box-shadow: none;
    padding: 8px 10px; font-size: 12.5px; line-height: 1.5; letter-spacing: 0; tab-size: 2;
    white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal; scrollbar-width: thin; scrollbar-gutter: stable;
  }
  .ha-code.nowrap pre, .ha-code.nowrap textarea.ha-body-text { white-space: pre; overflow-wrap: normal; }
  .ha-code pre { overflow: hidden; color: var(--wa-ink); pointer-events: none; }
  .ha-code textarea.ha-body-text { overflow: auto; resize: none; background: transparent; color: transparent; caret-color: var(--wa-ink); }
  .ha-code textarea.ha-body-text::placeholder { color: var(--wa-muted); }
  .ha-code .j-key { color: var(--wa-hue-blue); }
  .ha-code .j-str { color: var(--wa-hue-green); }
  .ha-code .j-num { color: var(--wa-hue-orange); }
  .ha-code .j-lit { color: var(--wa-hue-pink); }
  .ha-code .j-var, pre.ha-snippet .j-var { color: var(--wa-val); }

  .ha-from-globals { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0; font-size: 12px; color: var(--wa-muted); }
  .ha-var { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; max-width: 760px; border: 1px solid var(--wa-line); border-radius: 10px; }
  .ha-var.unused { opacity: .75; }
  .ha-var-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: 24px; }
  .ha-var-head code { font-size: 12.5px; font-weight: 600; }
  .ha-var-head .ha-remove, .ha-var-head .pe-btn { margin-left: auto; }
  .ha-var-grid { --wa-lab: 88px; display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 4px 20px; align-items: start; }
  .ha-var-grid .seg.wide { max-width: 200px; }
  .ha-var-grid .field.ha-quick textarea { min-height: 50px; resize: vertical; }
  .ha-only { display: flex; flex-direction: column; gap: 2px; padding-top: 1px; }

  /* ── the response ── */
  /* The reply: a calm dashed panel until there is an answer, then a card. */
  .ha-resp {
    flex: 1 1 0; min-height: 220px; display: flex; flex-direction: column; overflow: hidden;
    border-radius: 18px; border: 1px solid var(--wa-line); background: var(--wa-card);
  }
  .ha-resp.calm { border: 1px dashed var(--wa-line-strong); background: transparent; }
  .ha-resp-head { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; min-height: 44px; padding: 10px 18px 4px; }
  .ha-resp-t { font-size: 13.5px; font-weight: 600; color: var(--wa-label, var(--wa-muted)); }
  .ha-resp.calm .ha-resp-wait { margin: auto 0; padding: 18px; font-size: 13px; }
  .ha-cap2 { font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .ha-status {
    display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 8px; font-size: 12px; font-weight: 700;
    font-variant-numeric: tabular-nums; border: 1px solid var(--wa-line-strong); color: var(--wa-ink);
  }
  .ha-status.ok { color: var(--wa-green); border-color: color-mix(in srgb, var(--wa-green) 55%, transparent); }
  .ha-status.warn { color: var(--wa-amber); border-color: color-mix(in srgb, var(--wa-amber) 55%, transparent); }
  .ha-status.err { color: var(--wa-need); border-color: color-mix(in srgb, var(--wa-need) 55%, transparent); }
  .ha-ms { font-size: 12px; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  .ha-val { display: inline-flex; align-items: baseline; gap: 6px; font-size: 12.5px; min-width: 0; }
  .ha-val b { font-weight: 500; color: var(--wa-muted); font-size: 12px; }
  .ha-val code { color: var(--wa-val); overflow-wrap: anywhere; }
  .ha-testvals { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 4px 18px 8px; }
  label.ha-tv { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--wa-label, var(--wa-muted)); }
  label.ha-tv input, label.ha-tv select { width: 150px; height: 28px; min-height: 28px; font-size: 12.5px; padding-top: 0; padding-bottom: 0; }
  .ha-pad { padding: 4px 18px 12px; }
  .ha-resp-tabs { padding: 0 12px; }
  .ha-resp-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 10px 18px 14px; scrollbar-width: thin; }
  pre.ha-snippet { margin: 0; font-size: 12px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--wa-ink); }
  pre.ha-snippet.nowrap { white-space: pre; overflow-wrap: normal; }
  pre.ha-snippet .j-pick { cursor: pointer; border-radius: 3px; }
  pre.ha-snippet .j-pick:hover { background: var(--wa-hover); box-shadow: 0 0 0 1px var(--wa-line-strong); }
  pre.ha-snippet .j-pick:focus-visible { outline: none; box-shadow: 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); }
  pre.ha-snippet .j-pick.on { box-shadow: 0 0 0 1px var(--wa-green); background: color-mix(in srgb, var(--wa-green) 14%, transparent); }
  .ha-pickline { margin: 0 0 6px; }
  .ha-info { margin: 0; font-size: 12.5px; color: var(--wa-amber); }
  .ha-reply-now { margin: 4px 0 0; font-size: 12.5px; color: var(--wa-muted); display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
  pre.ha-snippet .j-key { color: var(--wa-hue-blue); }
  pre.ha-snippet .j-str { color: var(--wa-hue-green); }
  pre.ha-snippet .j-num { color: var(--wa-hue-orange); }
  pre.ha-snippet .j-lit { color: var(--wa-hue-pink); }
  .ha-bbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 8px; position: sticky; top: -10px; padding: 4px 0; background: var(--wa-card); z-index: 1; }
  .ha-bseg { display: inline-flex; }
  .ha-bseg button.ha-bopt { border-radius: 0; margin-left: -1px; }
  .ha-bseg button.ha-bopt:first-child { border-radius: 5px 0 0 5px; margin-left: 0; }
  .ha-bseg button.ha-bopt:last-child { border-radius: 0 5px 5px 0; }
  button.ha-bopt { font: inherit; font-size: 11.5px; height: 24px; padding: 0 9px; border-radius: 999px; border: 1px solid var(--wa-line); background: transparent; color: var(--wa-muted); cursor: pointer; }
  button.ha-bopt:hover:not(:disabled) { color: var(--wa-ink); border-color: var(--wa-line-strong); }
  button.ha-bopt.on { color: var(--wa-ink); border-color: var(--wa-line-strong); background: var(--wa-hover); font-weight: 600; position: relative; }
  button.ha-bopt:disabled { opacity: 0.45; cursor: default; }
  button.ha-bopt:focus-visible { outline: none; box-shadow: 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); }
  .ha-bmeta { margin-left: auto; font-size: 11.5px; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  .ha-rlist { display: flex; flex-direction: column; max-width: 1100px; }
  .ha-rrow {
    display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) 84px; align-items: center; gap: 12px;
    min-height: 30px; padding: 0 8px; border-radius: 6px; border: 0; background: transparent; color: var(--wa-ink);
    font: inherit; font-size: 12.5px; text-align: left;
  }
  .ha-rrow + .ha-rrow { border-top: 1px solid var(--wa-line); border-radius: 0; }
  button.ha-rrow { cursor: pointer; }
  button.ha-rrow:hover:not(:disabled), div.ha-rrow:hover { background: var(--wa-hover); }
  button.ha-rrow:focus-visible { outline: none; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); }
  .ha-rrow code { font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ha-rval { font-size: 12px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ha-use-word, button.ha-use { font-size: 11.5px; color: var(--wa-muted); justify-self: end; white-space: nowrap; }
  button.ha-use { font: inherit; font-size: 11.5px; height: 22px; padding: 0 8px; border-radius: 999px; border: 1px solid var(--wa-line); background: transparent; cursor: pointer; }
  button.ha-use:hover:not(:disabled) { color: var(--wa-ink); border-color: var(--wa-line-strong); }
  .ha-rrow.on .ha-use-word, .ha-rrow.on button.ha-use { color: var(--wa-green); font-weight: 600; }

  /* ── the globals ── */
  .ha-scroll { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0 0 14px; display: flex; flex-direction: column; gap: 10px; }
  .ha-glead { max-width: 760px; }

  /* ── nothing picked ── */
  .ha-empty-main {
    margin: auto; display: flex; flex-direction: column; align-items: center; gap: 10px; max-width: 420px; padding: 32px 20px; text-align: center;
    font-size: 13px; color: var(--wa-muted);
  }
  .ha-empty-main b { font-size: 15px; color: var(--wa-ink); }
  .ha-empty-main .pe-btn { margin-top: 4px; }
`;un({dirty:pt,drop:ui});typeof window<"u"&&window.addEventListener("beforeunload",e=>{pt()&&(e.preventDefault(),e.returnValue="")});var xa=15e3,ya="A save reaches every device the next time it checks.",be={min:200,max:520,middleMin:520},Ht={left:280,right:0},kt="wrist-assistant-panel.http-actions.columns.v1",Ha=8,Ki=760,ka=1120,Bi=400,qi=14;function Ta(e,n){let t=Wt(n,be);return e<=0?t:Math.max(be.min,Math.min(t,e-be.middleMin))}function Ji(e){return e<1e3?`${e} bytes`:`${Number((e/1e3).toFixed(1))} KB`}function Aa(e){let n=e?Date.parse(e):NaN;return Number.isNaN(n)?"":Nt(Math.max(0,(Date.now()-n)/1e3))}function $a(e){return e instanceof HTMLElement?on(e.tagName,e instanceof HTMLInputElement?e.type:void 0,e.isContentEditable):!1}function Sa(){let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e===null||e===document.body||e===document.documentElement}function Tt(e,n){let t=[],i=[];if(e===void 0||e.revision<=0)return{collected:t,waiting:i};for(let o of n)((e.delivered?.[o.owner_watch_id]??0)>=e.revision?t:i).push(Et(o,n));return{collected:t,waiting:i}}function _a(e,n){if(e.updated_by==="panel")return"saved here";let t=n.find(i=>i.owner_watch_id===e.updated_by);return t===void 0?"handed over by a phone":`handed over by ${t.paired_iphone_name??t.device_name??"a phone"}`}function Pa(e){return e.some(n=>!n.is_orphan&&(xe(n)==="iphone"&&Ve(Ue(n))||xe(n)==="watch"&&n.has_iphone===!0&&n.holds_old_setup!==!1&&n.owner_iphone_moves!==!0&&n.another_iphone_moves!==!0))}function Ea(e){return e.some(n=>!n.is_orphan&&xe(n)!=="library"&&Ve(Ue(n)))}var T=class extends St{constructor(){super();this.owners=[];this.narrow=!1;this.iconsTick=0;this.barHost=void 0;this.headBar=new Jt(this);this.unsupported=!1;this.loading=!1;this.topMenuOpen=!1;this.hints=dn();this.columns={...Ht};this.hostWidth=0;this.ownListAsked=!1;this.topHeight=0;this.symbols=new Xt(()=>this.requestUpdate());this.uiState=new Map;this.reloadPending=!1;this.loadSeq=0;this.askedOnce=!1;this.onReconnect=()=>{this.isConnected&&this.load(!0)};this.onKeyDown=t=>{if(t.defaultPrevented)return;let i=t.composedPath();if(!i.includes(this)&&!this.headBar.holds(i)&&!Sa()||this.renderRoot.querySelector("dialog[open]"))return;let o=t.metaKey||t.ctrlKey,r=t.key.toLowerCase();if(o&&!t.altKey&&r==="s"){t.preventDefault(),this.save();return}if(t.key==="Escape"&&this.topMenuOpen){t.preventDefault(),this.topMenuOpen=!1,this.updateComplete.then(()=>this.headBar.query(this.renderRoot,".wa-bar .tb-more")?.focus());return}if(t.key==="Escape"&&Ie(this.lookHost())){t.preventDefault();return}if(!$a(i[0])){if(o&&!t.altKey&&r==="z"){t.preventDefault(),t.shiftKey?this.redo():this.undo();return}t.ctrlKey&&!t.metaKey&&!t.altKey&&r==="y"&&(t.preventDefault(),this.redo())}};this.onWindowPointerDown=t=>{let i=t.composedPath(),o=r=>i.some(a=>a instanceof HTMLElement&&a.classList.contains(r));this.topMenuOpen&&!o("pe-top-menu")&&(this.topMenuOpen=!1),o("ha-look")||Ie(this.lookHost())};this.addEventListener("focusout",()=>this.draft?.endCoalesce())}get allOwners(){return this.owners.length>0?this.owners:this.ownList??[]}get watches(){return Pt(this.allOwners)}get draft(){if(!(this.record===void 0||this.unsupported))return lt()}get saving(){return this.draft?.saving??!1}get dirty(){return this.draft?.dirty??!1}connectedCallback(){super.connectedCallback(),this.barHost!==void 0&&this.requestUpdate(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.columns=Yt(kt,Ht,be),this.watchSize(),this.listenForReconnect(),this.askedOnce&&this.load(!0)}disconnectedCallback(){super.disconnectedCallback(),this.headBar.clear(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.observedTop=void 0,this.stopListeningForReconnect(),this.reloadPending=!1,this.stopPolling(),this.loadSeq++}willUpdate(t){this.hass&&(t.has("hass")&&this.listenForReconnect(),this.owners.length===0&&!this.ownListAsked&&(this.ownListAsked=!0,Dt(this.hass).then(i=>{this.ownList=i.owners},()=>{this.ownList=[]})),this.askedOnce||(this.askedOnce=!0,this.load())),this.followSave()}updated(){this.headBar.draw(this.barHost,()=>this.renderTopBar(this.draft)),this.observeTop(),zt(this.foldScroller(),this.uiState,()=>this.requestUpdate()),this.revealSection()}foldScroller(){return this.renderRoot.querySelector(this.wide||this.stacked?".ha-side-col":".ha-work")}revealSection(){let t=this.uiState.get(Ne);if(typeof t!="string")return;this.uiState.delete(Ne);let i=this.renderRoot.querySelector(`.ha-folds .ff[data-fit="${CSS.escape(t)}"]`),o=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;i?.scrollIntoView({block:"nearest",behavior:o?"auto":"smooth"})}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(t=>{for(let i of t){if(i.target!==this){this.measureTop(i.target);continue}let o=i.contentRect;Math.abs(o.width-this.hostWidth)>=1&&(this.hostWidth=o.width)}}),this.sizeObserver.observe(this),this.observeTop())}observeTop(){let t=this.sizeObserver;if(t===void 0)return;let i=this.renderRoot?.querySelector(".pe-top")??void 0;i!==this.observedTop&&(this.observedTop!==void 0&&t.unobserve(this.observedTop),this.observedTop=i,i!==void 0&&t.observe(i))}measureTop(t){let i=t.offsetHeight;i!==this.topHeight&&(this.topHeight=i,this.style.setProperty("--pe-top-h",`${i}px`))}listenForReconnect(){let t=this.hass?.connection;t!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof t?.addEventListener!="function")&&(t.addEventListener("ready",this.onReconnect),this.readyConnection=t))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}followSave(){let t=lt()?.saveDone;if(t===void 0||t===this.followedSave)return;this.followedSave=t;let i=()=>this.saveEnded();t.then(i,i)}saveEnded(){this.requestUpdate(),this.isConnected&&(this.reloadPending=!1,this.load(!0))}async load(t=!1){let i=this.hass;if(!i)return;if(t&&this.saving){this.reloadPending=!0;return}let o=++this.loadSeq;this.stopPolling(),t||(this.loading=this.record===void 0,this.loadError=void 0);try{let r=await Ke(i);if(o!==this.loadSeq)return;if(this.saving){this.reloadPending=!0;return}this.unsupported=!1,this.show(r),this.loadError=void 0}catch(r){if(o!==this.loadSeq)return;ii(r)?(this.unsupported=!0,this.loadError=void 0):(!t||this.record===void 0)&&(this.loadError=I(r).message)}this.loading=!1,this.unsupported||this.pollIfWaiting()}flushPending(){!this.reloadPending||this.saving||(this.reloadPending=!1,this.load(!0))}show(t){this.record=t;let i=t.revision>0?yn(t.document):void 0,o=pi(i,t.revision);o.kept.length>0?this.note={kind:"warn",text:Ce(o.kept)}:o.mergedIntoEdits&&(this.note={kind:"warn",text:"The HTTP actions changed somewhere else. Your edits are kept."}),this.requestUpdate()}pollIfWaiting(){this.stopPolling(),!(!this.isConnected||Tt(this.record,this.watches).waiting.length===0)&&(this.pollTimer=window.setTimeout(()=>{this.pollTimer=void 0,this.load(!0)},xa))}stopPolling(){this.pollTimer!==void 0&&window.clearTimeout(this.pollTimer),this.pollTimer=void 0}edit(t,i){let o=this.draft;if(!o||this.saving)return!1;let r=o.apply(t(o.document),i);return this.requestUpdate(),r}memoIcons(){let t=this.icons??nn,i=this.iconMemo;if(i!==void 0&&i.provider===t&&i.tick===this.iconsTick)return i.icons;let o=an(t);return this.iconMemo={provider:t,tick:this.iconsTick,icons:o},o}viewHost(){let t=this.draft,i=this.hass;if(t===void 0||i===void 0)return;let o=this;return{hass:i,icons:this.memoIcons(),symbols:this.symbols,uiState:this.uiState,get document(){return t.document},get busy(){return o.saving},edit:(r,a)=>this.draft===t&&this.edit(r,a),endCoalesce:()=>t.endCoalesce(),requestUpdate:()=>this.requestUpdate(),test:(r,a,s)=>Lt(i,r,a,s),newId:pe}}undo(){this.draft?.undo()&&this.requestUpdate()}redo(){this.draft?.redo()&&this.requestUpdate()}discard(){this.saving||this.draft?.discard()&&(this.note={kind:"ok",text:"Edits discarded. Undo brings them back."},this.requestUpdate())}startLibrary(){if(this.record===void 0||this.unsupported)return;ci();let t=this.viewHost();t!==void 0&&Me(t),this.requestUpdate()}async save(){let t=this.hass,i=this.draft;if(!t||!i||this.saving||!i.dirty)return;this.note=void 0,i.apply(Jn(i.document,i.base));let o=li(i,{save:(a,s)=>Ct(t,a,s).catch(d=>{throw Fi(d)}),fetch:async()=>{let a=await Ke(t).catch(s=>{throw Fi(s)});return a.document===void 0?{revision:a.revision}:{revision:a.revision,document:a.document}}});this.followedSave=i.saveDone,this.requestUpdate();let r=await o.catch(a=>{let{code:s,message:d}=I(a);return{ok:!1,revision:i.revision,merged:!1,code:s??"unknown",message:d}});this.saveEnded(),this.note=hi(r),this.flushPending()}lookHost(){return{uiState:this.uiState,requestUpdate:()=>this.requestUpdate()}}render(){let t=this.draft;return p`
      <div class="pe-top">
        ${this.barHost===void 0?this.renderTopBar(t):f}
        ${this.note?p`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:f}
      </div>
      ${this.renderBody()}
    `}get stacked(){return this.narrow||this.hostWidth>0&&this.hostWidth<=Ki}get wide(){return!this.stacked&&this.hostWidth>=ka}toggleHints(){this.hints=!this.hints,ln(this.hints)}renderBarMeta(t){if(t===void 0)return f;let i=L(t.document).length,o=ke(t.document);return p`<span class="pe-bar-meta ha-bar-meta">${i} ${i===1?"action":"actions"} · <span class=${o.near?"ha-near":""}
      title=${o.near?"Near the size Home Assistant keeps for the library":"The library's size, and the most it can hold"}>${Ji(o.size)} of ${Ji(o.limit)}</span></span>`}renderTopBar(t){let i=t!==void 0,o=this.barHost!==void 0,r=!o&&this.stacked,a=p`${i?p`${rn({canUndo:t.canUndo,canRedo:t.canRedo,onUndo:()=>this.undo(),onRedo:()=>this.redo()})}
        ${sn({dirty:this.dirty,saving:this.saving,reach:ya,onSave:()=>{this.save()}})}`:f}
      ${this.renderTopMenu(t,r)}
      ${r||!i?f:pn(this.hints,()=>this.toggleHints())}`,s=o?"in-head":`pe-bar ha-bar ${r?"pe-compact":""}`;return o?p`<div class="wa-bar ${s}" role="toolbar" aria-label="HTTP actions">
        ${this.renderBarMeta(t)}${this.renderWaitTag()}${a}
      </div>`:p`<div class="wa-bar ${s}" role="toolbar" aria-label="HTTP actions">
      <h2 class="ha-bar-name">HTTP actions</h2>
      ${this.renderBarMeta(t)}
      ${this.renderWaitTag()}
      <span class="spacer"></span>
      <div class="pe-bar-right">
        <span class="pe-bar-div" aria-hidden="true"></span>
        ${a}
      </div>
    </div>`}renderTopMenu(t,i){let o=t!==void 0&&this.dirty,r=this.record,a=this.savedText(),s=r===void 0||this.unsupported?void 0:Tt(r,this.watches),d=()=>{this.topMenuOpen=!1};return p`<span class="pe-top-menu">
      <button type="button" class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${this.topMenuOpen?"true":"false"} aria-label="More" title="More"
        @click=${()=>{this.topMenuOpen=!this.topMenuOpen}}>···</button>
      ${this.topMenuOpen?p`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More">
        <div class="pe-menu-facts">
          <b>${rt()}</b>
          ${a===""||r===void 0?p`<span>Not saved yet. The first save makes the library.</span>`:p`<span title=${`Revision ${r.revision}`}>${a}, ${_a(r,this.allOwners)}.</span>`}
          ${s===void 0||s.waiting.length===0?f:p`<span class="ha-wait-words">Waiting: ${s.waiting.join(", ")}. ${ze}</span>`}
          ${s===void 0||s.collected.length===0?f:p`<span>${je}: ${s.collected.join(", ")}.</span>`}
        </div>
        <button class="row" role="menuitem" title="How each camera's picture is cut in alerts"
          @click=${()=>{d(),fn(void 0,hn)}}>Camera framing</button>
        ${t===void 0?f:p`<button class="row" role="menuitem" ?disabled=${!o||this.saving}
          title="Go back to the copy Home Assistant holds. Undo brings the edits back."
          @click=${()=>{d(),this.discard()}}>Discard edits</button>`}
        ${i&&t!==void 0?p`<button class="row" role="menuitemcheckbox" aria-checked=${this.hints?"true":"false"}
          @click=${()=>{d(),this.toggleHints()}}>${this.hints?"Hide hints":"Show hints"}</button>`:f}
      </div>`:f}
    </span>`}savedText(){let t=this.record;if(t===void 0||t.revision<=0)return"";let i=Aa(t.updated_at);return i?`Saved ${i}`:"Saved"}renderWaitTag(){let t=this.record;if(t===void 0||t.revision<=0||this.unsupported)return f;let{collected:i,waiting:o}=Tt(t,this.watches);if(o.length===0)return f;let r=[`Waiting: ${o.join(", ")}. ${ze}`,i.length>0?`${je}: ${i.join(", ")}.`:""].filter(a=>a!=="").join(" ");return p`<span class="ha-wait-tag" role="status" title=${r}>${_t}</span>`}listWidth(){if(this.hostWidth>0&&this.hostWidth<=Ki)return this.columns.left;let t=this.wide?Bi+qi:0;return Ta(this.hostWidth-Ha-t,this.columns.left)}renderGutter(){return p`<div class="gutter left" role="separator" aria-orientation="vertical" aria-label="Resize the list"
      title="Drag to resize. Double-click to reset."
      @pointerdown=${t=>{Gt(t,{side:"left",base:this.listWidth(),limits:be,onWidth:i=>{this.columns={...this.columns,left:i}},onEnd:()=>Be(kt,this.columns)})}}
      @dblclick=${()=>{this.columns={...this.columns,left:Ht.left},Be(kt,this.columns)}}></div>`}renderBody(){if(this.unsupported)return p`<div class="ha-calm"><div class="pe-empty"><b>${ti}</b></div></div>`;if(this.loadError!==void 0)return p`<div class="ha-calm"><div class="pe-empty">
        <span>Could not read the HTTP actions: ${this.loadError}</span>
        <button class="pe-btn" @click=${()=>{this.load()}}>Try again</button>
      </div></div>`;let t=this.record;if(this.loading||t===void 0)return p`<div class="ha-calm"><div class="pe-empty">Loading…</div></div>`;let i=this.draft,o=this.viewHost();if(i===void 0||o===void 0)return p`<div class="ha-calm"><div class="pe-empty ha-empty"><b>${Ee}</b>
        <span>An HTTP action is a web request a watch asks Home Assistant to send. ${rt()}</span>
        <span class="ha-start"><button class="pe-btn pe-primary" @click=${()=>this.startLibrary()}>${S("plus")}<span>${Oe}</span></button></span>
        ${Pa(this.allOwners)?p`<span class="pe-muted">${st(Ea(this.allOwners))}</span>`:f}
      </div></div>`;let r=L(i.document).filter(d=>d.presentsClientCertificate===!0).length,a=Ui(o),s=this.stacked?"ha-w1":this.wide?"ha-w3":"ha-w2";return p`${r===0?f:p`<p class="ha-cert-line">${r===1?"An action asks":`${r} actions ask`} for a client certificate. ${Re}</p>`}
    ${t.revision<=0?p`<p class="ha-first">Not saved yet. The first save makes the library.</p>`:f}
    <div class="layout pe-layout ha-two ${this.stacked?"cols-1":""}" style=${`--wa-left:${this.listWidth()}px`}>
      <div class="column left">
        ${Ii(o)}
      </div>
      ${this.renderGutter()}
      <div class="column ha-work ${s} ${a===f?"ha-no-side":""}">
        <div class="ha-main">${ji(o)}</div>
        ${a===f?f:p`<div class="ha-side-col" data-help=${this.hints?"on":"off"}>${a}</div>`}
      </div>
    </div>`}static{this.styles=[Bt,Mt,It,Ut,Vt,cn,Kt,we`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      container-type: inline-size;
      --cf-pad: 16px;
      padding: var(--cf-pad);
      scroll-padding-top: var(--pe-top-h, 0px);
      color: var(--wa-ink);
      background: var(--wa-bg);
      font-size: 14px;
    }
    * { box-sizing: border-box; }
    svg.ui-icon { width: 14px; height: 14px; display: block; flex: none; }
    h2, h3, h4, p { margin: 0; }
    .pe-top {
      flex: none; display: flex; flex-direction: column;
      position: sticky; top: calc(-1 * var(--cf-pad, 16px)); z-index: 7;
      margin: calc(-1 * var(--cf-pad, 16px)) calc(-1 * var(--cf-pad, 16px)) 0;
      padding: 0 0 10px;
      background: var(--wa-bg);
    }
    .pe-muted { color: var(--wa-muted); font-size: 13px; }
    /* The bar: the page editor's, with the screen's name in its place. */
    .ha-bar-name { flex: 0 1 auto; min-width: 0; margin: 0; padding: 0 6px; font-size: 18px; font-weight: 600; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ha-bar-meta { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .ha-wait-tag {
      flex: none; display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 9px; border-radius: 8px;
      background: var(--wa-amber-bg, color-mix(in srgb, var(--wa-amber) 16%, var(--wa-card)));
      color: var(--wa-amber); font-size: 12px; font-weight: 600; white-space: nowrap;
    }
    .ha-wait-tag::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
    .pe-menu-facts .ha-wait-words { color: var(--wa-amber); }
    .wa-bar .pop-menu { right: 0; left: auto; }
    .wa-bar.in-head .pe-bar-meta { font-size: 12px; color: var(--wa-muted); }
    /* On a phone: the way back without its words, the name alone. */
    .pe-compact .pe-bar-div, .pe-compact .ha-bar-meta, .pe-compact .ha-wait-tag { display: none; }
    .wa-bar.pe-bar.pe-compact { flex-wrap: nowrap; gap: 2px; min-height: 52px; padding: 6px 8px 6px 4px; }
    .pe-compact button.tb-btn.pe-bar-back:has(> svg.ui-icon) { width: 32px; padding: 0; justify-content: center; flex: none; }
    .pe-compact button.tb-btn.pe-bar-back > span { display: none; }
    .pe-compact .ha-bar-name { flex: 1 1 auto; font-size: 16.5px; padding: 0 4px; }
    .pe-compact .pe-bar-right { gap: 0; margin-left: 4px; }
    .pe-compact .pe-bar-undo { gap: 0; }
    .pe-compact button.tb-btn.icon { width: 32px; }
    .pe-compact .pe-saved { padding: 0 6px; }
    .pe-compact .pe-saved > span, .pe-compact .pe-unsaved {
      position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
    }
    .wa-bar.pe-bar.pe-compact button.primary.save.pe-save { padding: 0 12px; margin: 0 2px; }
    .pe-bar button.tb-btn.tb-more { width: 32px; padding: 0; display: inline-grid; place-items: center; letter-spacing: .04em; }
    .pe-top > .pe-note { margin: 10px var(--cf-pad, 16px) 0; }
    .pe-note {
      display: flex; align-items: center; gap: 10px; margin-bottom: 12px; padding: 10px 12px;
      border-radius: var(--wa-r-md, 12px); border: 1px solid var(--wa-line); background: var(--wa-card); font-size: 13px;
    }
    .pe-note > span { flex: 1; min-width: 0; }
    .pe-note.ok { border-color: color-mix(in srgb, var(--wa-green) 40%, transparent); }
    .pe-note.warn { border-color: var(--wa-amber-line); background: var(--wa-amber-bg); }
    .pe-note.err { border-color: color-mix(in srgb, var(--wa-need) 45%, transparent); }
    .pe-link { border: 0; background: none; padding: 0; color: var(--wa-accent); font: inherit; font-size: 13px; cursor: pointer; }
    .pe-link:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 4px; }
    /* A screen with nothing to edit yet: one calm card in the middle. */
    .ha-calm { flex: 1 1 auto; min-height: 280px; display: flex; align-items: center; justify-content: center; padding: 24px 0; }
    .pe-empty {
      display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; max-width: 520px;
      padding: 28px 24px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px); background: var(--wa-card);
    }
    .pe-empty > b { font-size: 15px; }
    .ha-start { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
    .ha-cert-line {
      flex: none; margin: 0 0 10px; padding: 8px 12px; font-size: 13px;
      border: 1px solid var(--wa-amber-line); border-radius: var(--wa-r-md, 12px);
    }
    .ha-first { flex: none; margin: 0 2px 10px; font-size: 12.5px; color: var(--wa-muted); }
    /* Three columns: the list, the request over its reply, the settings.
       Together exactly as tall as the screen leaves them, each scrolling
       inside. */
    .layout.pe-layout.ha-two {
      grid-template-columns: var(--wa-left, 270px) 8px minmax(0, 1fr);
      flex: 1 1 0; min-height: 460px; overflow: hidden; padding: 0;
    }
    .ha-two > .column { min-width: 0; }
    .ha-two > .column.left { display: flex; flex-direction: column; min-height: 0; overflow: hidden; scrollbar-gutter: auto; padding-right: 6px; }
    .ha-two > .column.ha-work { display: grid; min-height: 0; padding: 0 0 0 6px; scrollbar-gutter: auto; }
    .ha-main { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
    .ha-side-col { min-width: 0; --ff-bg: var(--wa-bg); }
    /* Wide: the settings in their own column on the right. */
    .ha-work.ha-w3 { grid-template-columns: minmax(0, 1fr) ${Bi}px; column-gap: ${qi}px; overflow: hidden; }
    .ha-work.ha-w3.ha-no-side { grid-template-columns: minmax(0, 1fr); }
    .ha-work.ha-w3 > .ha-main { overflow: hidden; }
    .ha-work.ha-w3 > .ha-side-col { overflow-y: auto; min-height: 0; scrollbar-width: thin; padding-bottom: 12px; }
    /* Between: the settings under the request, the reply last, one scroll. */
    .ha-work.ha-w2 { grid-template-columns: minmax(0, 1fr); align-content: start; row-gap: 12px; overflow-y: auto; }
    .ha-work.ha-w2 > .ha-main { display: contents; }
    .ha-work.ha-w2 > .ha-main > .ha-main-in { display: contents; }
    .ha-work.ha-w2 .ha-titlerow, .ha-work.ha-w2 .ha-reqbar, .ha-work.ha-w2 .ha-barnote { order: 0; }
    .ha-work.ha-w2 > .ha-side-col { order: 1; }
    .ha-work.ha-w2 .ha-resp { order: 2; flex: none; min-height: 220px; max-height: 70vh; }
    .ha-work.ha-w2.ha-no-side > .ha-main, .ha-work.ha-w2.ha-no-side > .ha-main > .ha-main-in { display: flex; }
    .ha-work.ha-w2 .ha-reqbar, .ha-work.ha-w2 .ha-titlerow { padding-bottom: 0; }
    /* Stacked: the list first, then the request, the settings, the reply,
       and the page scrolls as one. */
    .layout.pe-layout.ha-two.cols-1 {
      grid-template-columns: minmax(0, 1fr); flex: none; min-height: auto; overflow: visible; row-gap: 12px;
    }
    .ha-two.cols-1 > .gutter { display: none; }
    .ha-two.cols-1 > .column { overflow: visible; padding: 0; }
    .layout.ha-two.cols-1 > .column.left { order: 1; }
    .layout.ha-two.cols-1 > .column.ha-work { order: 2; }
    .ha-work.ha-w1 { grid-template-columns: minmax(0, 1fr); row-gap: 12px; }
    .ha-work.ha-w1 > .ha-main, .ha-work.ha-w1 > .ha-main > .ha-main-in { display: contents; }
    .ha-work.ha-w1 > .ha-side-col { order: 1; }
    .ha-work.ha-w1 .ha-resp { order: 2; flex: none; }
    .ha-work.ha-w1.ha-no-side > .ha-main, .ha-work.ha-w1.ha-no-side > .ha-main > .ha-main-in { display: flex; }
    .ha-two.cols-1 .ha-list-card { max-height: none; }
    .ha-two.cols-1 .ha-items { overflow: visible; }
    .ha-two.cols-1 .ha-scroll { overflow: visible; }
    .ha-two.cols-1 .ha-resp-body { overflow: visible; }
    .ha-two.cols-1 pre.ha-snippet { max-height: 320px; overflow: auto; }
    .pe-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      flex: none; min-height: 32px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; cursor: pointer;
    }
    .pe-btn:hover:not(:disabled) { background: var(--wa-panel); }
    .pe-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-btn:disabled { opacity: .55; cursor: default; }
    .pe-btn.pe-primary { border-color: transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink); }
    .pe-btn.pe-primary:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.1); }
    .pe-btn.pe-danger { color: var(--wa-need); }
    .ha-near { color: var(--wa-amber); }
    :host([narrow]) { --cf-pad: 12px; }
  `,zi,Ft]}};$([B({attribute:!1})],T.prototype,"hass",2),$([B({attribute:!1})],T.prototype,"owners",2),$([B({type:Boolean,reflect:!0})],T.prototype,"narrow",2),$([B({attribute:!1})],T.prototype,"icons",2),$([B({attribute:!1})],T.prototype,"iconsTick",2),$([B({attribute:!1})],T.prototype,"barHost",2),$([C()],T.prototype,"record",2),$([C()],T.prototype,"unsupported",2),$([C()],T.prototype,"loading",2),$([C()],T.prototype,"loadError",2),$([C()],T.prototype,"note",2),$([C()],T.prototype,"ownList",2),$([C()],T.prototype,"topMenuOpen",2),$([C()],T.prototype,"hints",2),$([C()],T.prototype,"columns",2),$([C()],T.prototype,"hostWidth",2);function Fi(e){let{code:n,message:t}=I(e);return Object.assign(new Error(t),n===void 0?{}:{code:n})}customElements.get("wa-http-actions-editor")||customElements.define("wa-http-actions-editor",T);export{kt as HA_COLUMNS_KEY,T as WaHttpActionsEditor,Ta as fitHttpListWidth,Ea as homeNeedsUpdate,Pa as homeOwesHttpActions,Tt as httpActionsDelivery,_a as httpActionsSavedBy};
