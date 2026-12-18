import{j as En,q as Ke}from"./stacks-chunk-GFPXFCFC.js";import{a as je,b as T,f as Q,g as x,i as se}from"./stacks-chunk-LCNNL3CX.js";var wt=/^(#{1,3})\s+/,_e=/^\s*\d{1,3}[.)]\s+/,Le=/^\s*[-*•]\s+/,ta="\\*_[]()#`";function vt(e){if(typeof e!="string")return;let t=e.replace(/\r\n?/g,`
`).trim();return t===""?void 0:t.slice(0,2e3)}var md=`What it shows.

# Set up
1. Point [Kitchen light] at your own light.
2. \u2026

Tap it to \u2026`;function Fn(e){let t=e.trim();return/^https?:\/\/[^\s<>"']+$/i.test(t)?t:void 0}function me(e,t){let n=[],i=a=>{if(a==="")return;let r=n.at(-1);r?.kind==="text"?r.text+=a:n.push({kind:"text",text:a})},o=0;for(;o<e.length;){let a=e[o];if(a==="\\"&&o+1<e.length&&ta.includes(e[o+1])){i(e[o+1]),o+=2;continue}if(a==="*"&&e[o+1]==="*"){let r=e.indexOf("**",o+2);for(;r>0&&e[r+2]==="*";)r+=1;let d=r<0?"":e.slice(o+2,r);if(d.trim()!==""&&d===d.trim()){n.push({kind:"strong",spans:me(d,t)}),o=r+2;continue}}if((a==="*"||a==="_")&&e[o+1]!==a){let r=a==="*"||o===0||!/[\p{L}\p{N}]/u.test(e[o-1]),d=e.indexOf(a,o+1);for(;d>0&&a==="*"&&e[d+1]==="*";)d=e.indexOf(a,d+2);let s=d<0?"":e.slice(o+1,d),h=e[d+1],p=a==="*"||h===void 0||!/[\p{L}\p{N}]/u.test(h);if(r&&p&&s.trim()!==""&&s===s.trim()){n.push({kind:"em",spans:me(s,t)}),o=d+1;continue}}if(a==="["){let r=e.indexOf("]",o+1),d=r<0?"":e.slice(o+1,r);if(r>0&&d.length<=80&&!d.includes("["))if(e[r+1]==="("){let s=e.indexOf(")",r+2),h=s<0?void 0:Fn(e.slice(r+2,s));if(h&&d.trim()!==""){n.push({kind:"url",text:d.trim(),href:h}),o=s+1;continue}}else{let s=d.trim()===""?void 0:t(d.trim());if(s){n.push({kind:"link",text:d.trim(),target:s}),o=r+1;continue}}}i(a),o+=1}return n}function kt(e){return e.map(t=>t.kind==="strong"||t.kind==="em"?kt(t.spans):t.text).join("")}function na(e,t){let n=[],i=[],o,a=()=>{i.length!==0&&(n.push({kind:"para",spans:me(i.join(`
`),t)}),i=[])},r=()=>{o&&(n.push({kind:"list",ordered:o.ordered,items:o.items.map(d=>me(d,t))}),o=void 0)};for(let d of e.replace(/\r\n?/g,`
`).split(`
`)){let s=d.trim();if(s===""){a(),r();continue}let h=wt.exec(s);if(h){a(),r();let l=h[1].length;n.push({kind:"heading",level:l,spans:me(s.slice(h[0].length).replace(/\s+#+$/,""),t)});continue}let p=_e.test(s),c=!p&&Le.test(s);if(p||c){a(),o&&o.ordered!==p&&r(),o??={ordered:p,items:[]},o.items.push(s.replace(p?_e:Le,""));continue}if(o){o.items[o.items.length-1]+=` ${s}`;continue}i.push(s)}return a(),r(),n}function ia(e){let n=(e.split(`
`).map(i=>i.trim()).find(i=>i!=="")??"").replace(wt,"").replace(_e,"").replace(Le,"");return kt(me(n,()=>{})).replace(/\[([^\[\]\n]{1,80})\]/g,"$1")}function gd(e,t){let n=na(e,()=>{}).find(r=>r.kind==="para"),i=n?.kind==="para"?kt(n.spans).replace(/\[([^\[\]\n]{1,80})\]/g,"$1").replace(/\s*\n\s*/g," ").trim():ia(e);if(i.length<=t)return i;let o=i.slice(0,t-1),a=o.lastIndexOf(" ");return`${(a>t/2?o.slice(0,a):o).trimEnd()}\u2026`}function yd(e){return e.kind==="value"?"Open this shared value":e.kind==="group"?"Select this group":"Select this layer"}function Hn(e,t,n){let i=e.lastIndexOf(`
`,t-1)+1,o=n>t&&e[n-1]===`
`?n-1:n,a=e.indexOf(`
`,o);return[i,a<0?e.length:a]}function Je(e){return e.replace(wt,"").replace(_e,"").replace(Le,"").trimStart()}function xd(e,t,n,i){let[o,a]=Hn(e,t,n),r=e.slice(o,a).split(`
`),d=i?_e:Le,s=r.filter(m=>m.trim()!==""),h=s.length>0&&s.every(m=>d.test(m)),p=e.slice(0,Math.max(0,o-1)).split(`
`).at(-1)??"",c=i?Number(/^\s*(\d{1,3})[.)]\s+/.exec(p)?.[1]??0):0,u=r.map(m=>m.trim()===""&&s.length>0?m:h?Je(m):(c+=1,`${i?`${c}. `:"- "}${Je(m)}`)).join(`
`),f=e.slice(0,o)+u+e.slice(a);return t===n&&r.length===1?{text:f,start:o+u.length,end:o+u.length}:{text:f,start:o,end:o+u.length}}function bd(e,t){let[n,i]=Hn(e,t,t),o=e.slice(n,i),a=/^#\s+/.test(o.trimStart())?Je(o):`# ${Je(o)}`;return{text:e.slice(0,n)+a+e.slice(i),start:n+a.length,end:n+a.length}}function wd(e,t,n,i){let o=e.slice(0,t),a=e.slice(n),r=e.slice(t,n);if(o.endsWith(i)&&a.startsWith(i)&&(i==="**"||!(o.endsWith("**")&&a.startsWith("**"))||o.endsWith("***")))return{text:o.slice(0,-i.length)+r+a.slice(i.length),start:t-i.length,end:n-i.length};let s=r.length-r.trimStart().length,h=r.length-r.trimEnd().length,p=r.trim(),c=`${o}${r.slice(0,s)}${i}${p}${i}${r.slice(r.length-h)}${a}`,l=t+s+i.length;return{text:c,start:l,end:l+p.length}}function _n(e,t,n,i){let o=e.slice(0,t),a=e.slice(n),r=o===""||/\s$/.test(o)?"":" ",d=a===""||/^[\s.,;:!?)]/.test(a)?"":" ",s=`${r}${i}${d}`,h=t+s.length;return{text:o+s+a,start:h,end:h}}function vd(e,t,n,i){return _n(e,t,n,`[${i}]`)}function kd(e,t,n,i){let o=e.slice(t,n).replace(/[[\]\n]/g," ").trim()||i.replace(/^https?:\/\//i,"");return _n(e,t,n,`[${o}](${i})`)}function Cd(e){let t=e.trim();if(t==="")return;let n=/^[a-z][a-z0-9+.-]*:/i.test(t)?t:/^[^\s/]+\.[^\s/]+/.test(t)?`https://${t}`:t;return Fn(n)}var oi=["rectangular","circular","corner"],Dt=["small","medium","large","xlarge"],H=[...oi,...Dt];function $e(e){return H.includes(e)}var L={rectangular:{width:181,height:65.5},circular:{width:51,height:51},corner:{width:34,height:34},small:{width:162.67,height:162.67},medium:{width:344.67,height:162.67},large:{width:344.67,height:360},xlarge:{width:344.67,height:557.33}},Ie=["rectangular","circular","corner","inline",...Dt];var oa=64;function Ad(e,t){let n=new Set(e);for(let i of t)n.add(i.slot);for(let i=0;i<oa;i++)if(!n.has(i))return i;return-1}function Ed(e,t){let n=new Set(e);return t.filter(i=>i.kind!=="preset"||!n.has(i.slot))}function zt(e){return ra(e)?10:zi(e)?9:aa(e)?8:Dt.some(n=>e.supportedFamilies.includes(n))?7:oi.some(n=>!e.supportedFamilies.includes(n))||e.supportedFamilies.includes("inline")||e.inline!==void 0?6:e.slotIndex>7?5:4}function aa(e){if(e.elements.some(n=>n.kind==="list"))return!0;let t=!1;return ae(e,n=>{(n.kind.kind==="item"||n.kind.kind==="listStat")&&(t=!0)}),t}function ra(e){let t=!1;return ae(e,n=>{n.kind.kind==="imageTime"&&(t=!0)}),t}function ot(e){return e==="standard"||e==="condensed"||e==="compressed"||e==="expanded"?e:void 0}var sa=4,Oe=.5;function la(e){return Number.isFinite(e)?Math.min(1,Math.max(Oe,e)):Oe}var da=["none","dot","triangle"],ca=["straight","smooth","step"],ua=["light","medium","strong"],pa={light:.05,medium:.1,strong:.2};function Ln(e){return typeof e=="string"&&ca.includes(e)?e:"straight"}var ha=["flat","fade"],fa=["none","all","auto"],ai=4,at="#FFFFFF33";function Tt(e){return typeof e=="string"&&ha.includes(e)?e:"flat"}function At(e){return typeof e=="string"&&fa.includes(e)?e:"none"}function Et(e){return typeof e!="number"||!Number.isFinite(e)?0:Math.max(0,Math.min(ai,Math.round(e)))}function Ce(e,t){return e.replace(/^#/,"").toUpperCase()===t.replace(/^#/,"").toUpperCase()}function ye(e){return typeof e=="string"&&e!==""?e:at}var ma=1,ga=12;function Pe(e){if(!(typeof e!="number"||!Number.isFinite(e)))return Math.max(ma,Math.min(ga,e))}function ri(e){return e==="all"?"all":"auto"}var $t=1,Ot=3,ya=.25,xa=4;function si(e){return typeof e!="number"||!Number.isFinite(e)?Ot:Math.max(1,Math.min(ai,Math.round(e)))}function li(e){return typeof e!="number"||!Number.isFinite(e)?$t:Math.max(ya,Math.min(xa,e))}var ba=["all","top"],Vt=1.2;function Ft(e){return typeof e!="number"||!Number.isFinite(e)?Vt:Math.max(0,e)}function Ht(e){return typeof e=="string"&&ba.includes(e)?e:"all"}function _t(e){if(typeof e=="string")return ua.includes(e)?e:void 0;if(e===3||e===5)return"light";if(e===7)return"medium";if(e===9)return"strong"}function Fd(e,t){if(t===void 0||e<2)return 0;let n=Math.max(3,Math.floor(e*pa[t]+.5));return n%2===0?n+1:n}var wa=[["history","Recorded history"],["statistics","Long-term statistics"]],va=[["5minute","5 min"],["hour","Hour"],["day","Day"],["week","Week"],["month","Month"]],ka=[["mean","Mean"],["min","Min"],["max","Max"],["change","Change"],["sum","Total"]],Bt="history",Gt="hour",Wt="mean",Ca=[["latest","Newest reading"],["first","First reading"],["highest","Highest reading"],["lowest","Lowest reading"],["average","Average reading"],["delta","Change"],["sum","Total"],["trend","Trend arrow"],["top","Top of the scale"],["bottom","Bottom of the scale"]],Sa=[["clock","Time"],["date","Date"],["weekday","Weekday"],["dateTime","Weekday and time"]];function Hd(e){return e==="clock"||e==="dateTime"}var _d=[["count","Items shown"],["total","Items in total"]],di={x:.25,y:.25,width:.5,height:.5,rotationDegrees:0},Ta=[["highest","Highest reading"],["lowest","Lowest reading"],["now","Now"],["first","First reading"],["latest","Newest reading"],["threshold","Threshold"],["zero","Zero"]];function Ld(e){return e!=="threshold"&&e!=="zero"}var Aa=[["above","Above"],["on","On"],["below","Inside"],["bottom","At the bottom"],["through","Through"]];function Ea(e){return Ta.some(([t])=>t===e)}function Fa(e){return Aa.some(([t])=>t===e)}function Ha(e){if(!g(e)||typeof e.layer!="string"||e.layer==="")return;let t={layer:e.layer.toUpperCase(),at:Ea(e.at)?e.at:"highest",place:Fa(e.place)?e.place:"above"},n=v(e.dx,0),i=v(e.dy,0);return n!==0&&(t.dx=n),i!==0&&(t.dy=i),t}function qe(e,t){let n=Ha(e.chartAnchor);n!==void 0&&(t.chartAnchor=n)}function Xe(e,t){e.chartAnchor!==void 0&&(t.chartAnchor=_a(e.chartAnchor))}function _a(e){let t={layer:e.layer,at:e.at,place:e.place};return e.dx!==void 0&&e.dx!==0&&(t.dx=b(e.dx)),e.dy!==void 0&&e.dy!==0&&(t.dy=b(e.dy)),t}var Md=[["linear","Linear"],["radial","Radial"]],La=2,Ma=4;function Re(e){if(!g(e)||!Array.isArray(e.stops))return;let t=[];for(let o of e.stops){if(t.length===Ma)break;if(!g(o))continue;let a=A(o.colorHex);a===void 0||a===""||t.push({at:W(v(o.at,0)),colorHex:a})}if(t.length<La)return;let n={kind:e.kind==="radial"?"radial":"linear",stops:t},i=v(e.angle,0);return n.kind==="linear"&&i!==0&&(n.angle=i),n}function Ye(e){let t={kind:e.kind,stops:e.stops.map(n=>({at:b(n.at),colorHex:n.colorHex}))};return e.kind==="linear"&&e.angle!==void 0&&e.angle!==0&&(t.angle=b(e.angle)),t}function Id(e,t){let n=[...e.stops].sort((a,r)=>a.at-r.at),i=n[0],o=n[n.length-1];if(t<=i.at)return i.colorHex;if(t>=o.at)return o.colorHex;for(let a=1;a<n.length;a++){let r=n[a],d=n[a-1];if(t>r.at)continue;let s=r.at-d.at;return Ia(d.colorHex,r.colorHex,s<=0?0:(t-d.at)/s)}return o.colorHex}function Ia(e,t,n){let i=s=>{let h=s.replace(/^#/,""),p=h.length===6?`${h}FF`:h.padEnd(8,"F");return[0,2,4,6].map(c=>parseInt(p.slice(c,c+2),16)||0)},o=i(e),a=i(t),r=o.map((s,h)=>Math.round(s+(a[h]-s)*n)),d=r.map(s=>Math.max(0,Math.min(255,s)).toString(16).padStart(2,"0").toUpperCase());return r[3]===255?`#${d[0]}${d[1]}${d[2]}`:`#${d.join("")}`}function Rd(e,t){let n=e.replace(/^#/,""),i=n.length>=6?n.slice(0,6).toUpperCase():"FFFFFF",o=n.length>=8?parseInt(n.slice(6,8),16):255,a=Math.min(255,Math.max(0,Math.round(o*t)));return a===255?`#${i}`:`#${i}${a.toString(16).padStart(2,"0").toUpperCase()}`}var Ra=[["up","Up"],["down","Down"],["left","Left"],["right","Right"]],Ut="up",jt=0,Kt=100,Pd=.25;function Nd(e){return{value:e,minValue:jt,maxValue:Kt,direction:Ut}}function Pa(e){if(!g(e))return;let t={value:g(e.value)?F(e.value):S("50"),minValue:v(e.minValue,jt),maxValue:v(e.maxValue,Kt),direction:le(e.direction,Ra.map(([i])=>i),Ut)};g(e.minSource)&&(t.minSource=F(e.minSource)),g(e.maxSource)&&(t.maxSource=F(e.maxSource));let n=A(e.trackColorHex);return n!==void 0&&n!==""&&(t.trackColorHex=n),t}function Na(e){let t={value:E(e.value)};return e.minValue!==jt&&(t.minValue=b(e.minValue)),e.maxValue!==Kt&&(t.maxValue=b(e.maxValue)),e.minSource!==void 0&&(t.minSource=E(e.minSource)),e.maxSource!==void 0&&(t.maxSource=E(e.maxSource)),e.direction!==Ut&&(t.direction=e.direction),e.trackColorHex!==void 0&&(t.trackColorHex=e.trackColorHex),t}function Mn(e,t){let n=Pa(e.level);n!==void 0&&(t.level=n)}function In(e,t){e.level!==void 0&&(t.level=Na(e.level))}var Da=["circular","rectangular","corner","small","medium","large","xlarge"];function Dd(e){return Da.includes(e)}var za=.1,$a=3,zd=.5,Oa=10,Va=360,Ze=120,Ba=-2,Ga=20;function Wa(e){if(!g(e))return;let t=v(e.radius,NaN);if(!Number.isFinite(t))return;let n={radius:Math.min($a,Math.max(za,t))},i=v(e.angle,0);i!==0&&(n.angle=i);let o=Ua(v(e.sweep,Ze));o!==Ze&&(n.sweep=o);let a=ja(v(e.spacing,0));return a!==0&&(n.spacing=a),e.flip===!0&&(n.flip=!0),n}function Ua(e){if(!Number.isFinite(e)||e===0)return Ze;let t=Math.min(Va,Math.max(Oa,Math.abs(e)));return e<0?-t:t}function ja(e){return Number.isFinite(e)?Math.min(Ga,Math.max(Ba,e)):0}function Ka(e){let t={radius:b(e.radius)};return e.angle!==void 0&&e.angle!==0&&(t.angle=b(e.angle)),e.sweep!==void 0&&e.sweep!==Ze&&(t.sweep=b(e.sweep)),e.spacing!==void 0&&e.spacing!==0&&(t.spacing=b(e.spacing)),e.flip===!0&&(t.flip=!0),t}var ci={setColor:"color",setOpacity:"opacity",setText:"text",setIcon:"icon",setFontSize:"fontSize",setFontWeight:"fontWeight",setFontDesign:"fontDesign",setFontWidth:"fontWidth",setItalic:"italic",setRotation:"rotation",hide:"visibility",show:"visibility",setGaugeValue:"gaugeValue",setGaugeMin:"gaugeMin",setGaugeMax:"gaugeMax",setBorderColor:"borderColor",setBorderWidth:"borderWidth",setBackgroundColor:"backgroundColor"},Ja=12,Rn=12,ui="#000000",$d={colorHex:ui,radius:3,dx:0,dy:1};function qa(e){return Number.isFinite(e)?Math.min(Ja,Math.max(0,e)):0}function Pn(e){return Number.isFinite(e)?Math.min(Rn,Math.max(-Rn,e)):0}function Xa(e){return Number.isFinite(e)?Math.min(1,Math.max(0,e)):1}function Od(e){return e.countdown===!0?!1:e.coloring==="bands"&&(e.bands?.length??0)>0||e.highlight!==void 0&&e.highlight!=="none"}function pi(e){return e.countdown!==!0&&(e.parts?.length??0)>0}function hi(e){if(e.kind.kind==="literal")return(e.format?.prefix??"")+e.kind.value+(e.format?.suffix??"")}function fi(e){let t=p=>p.icon===void 0&&p.value.kind.kind!=="literal",n=(p,c)=>e.slice(p,c).map(l=>l.icon===void 0?hi(l.value)??"":"").join(""),i=e.findIndex(t);if(i<0)return S(n(0,e.length));let o=e.findIndex((p,c)=>c>i&&t(p)),a=e[i].value,r={...a.format},d=n(0,i)+(r.prefix??""),s=(r.suffix??"")+n(i+1,o<0?e.length:o);delete r.prefix,delete r.suffix,d!==""&&(r.prefix=d),s!==""&&(r.suffix=s);let h={kind:structuredClone(a.kind)};return ve(r)||(h.format=r),h}function Vd(e){pi(e)&&(e.value=fi(e.parts))}var Ya="svg:custom",Za="0 0 24 24",Nn=8*1024;function Bd(e){return e.symbol.kind.kind==="literal"&&e.symbol.kind.value===Ya}function Jt(e){if(e===void 0)return;let t=e.trim();if(!(t===""||t===Za))return t}function Gd(e){let t={minX:0,minY:0,width:24,height:24};if(e===void 0)return t;let n=e.trim().split(/[\s,]+/).filter(s=>s!=="");if(n.length!==4)return t;let i=n.map(s=>Number(s));if(!i.every(s=>Number.isFinite(s)))return t;let[o,a,r,d]=i;return!(r>0)||!(d>0)?t:{minX:o,minY:a,width:r,height:d}}var Qa=/^[MmLlHhVvCcSsQqTtAaZz0-9eE+\-.,\s]+$/;function Wd(e){let t=e.trim();if(t==="")return{ok:!1,error:"Paste an SVG path or the whole <svg> markup."};let n=t.startsWith("<"),i=n?er(t):t.replace(/\s+/g," ").trim();if(n&&i==="")return{ok:!1,error:"That markup has no <path> in it. Only paths can be drawn on a watch face."};if(!Qa.test(i))return{ok:!1,error:"That is not an SVG path: it holds characters no path command uses."};if(!/[Mm]/.test(i))return{ok:!1,error:"An SVG path starts with a move command (M)."};let o=new TextEncoder().encode(i).length;if(o>Nn)return{ok:!1,error:`That drawing is ${Math.ceil(o/1024)} KB of path and the limit is ${Nn/1024} KB. Simplify it in a vector editor first.`};let a=n?Jt(tr(t)):void 0;return a===void 0?{ok:!0,path:i}:{ok:!0,path:i,viewBox:a}}function er(e){let t=[];for(let n of e.matchAll(/<path\b[^>]*>/gi)){let i=/\sd\s*=\s*("([^"]*)"|'([^']*)')/i.exec(n[0]),o=(i?.[2]??i?.[3]??"").replace(/\s+/g," ").trim();o!==""&&t.push(o)}return t.join(" ")}function tr(e){let t=/<svg\b[^>]*>/i.exec(e);if(!t)return;let n=/\sviewBox\s*=\s*("([^"]*)"|'([^']*)')/i.exec(t[0]),i=(n?.[2]??n?.[3]??"").replace(/\s+/g," ").trim();return i===""?void 0:i}var qt="#FFFFFF",rt="#FFFFFF80",st=3,nr=60,ir=8,lt="#FFFFFF",dt=8,or=4,ar=20;function Ud(e){if(!Number.isFinite(e))return"";let t=e.toFixed(2);return t.includes(".")&&(t=t.replace(/0+$/,"").replace(/\.$/,"")),t==="-0"?"0":t}function jd(){return{count:0,length:st,colorHex:rt,majorEvery:0}}function Kd(){return{show:!1,size:dt,colorHex:lt}}function mi(e){return e.count===0&&e.length===st&&Ce(e.colorHex,rt)&&e.majorEvery===0}function gi(e){return!e.show&&e.size===dt&&Ce(e.colorHex,lt)}function rr(e){if(!g(e))return;let t={count:Math.max(0,Math.min(nr,Math.round(v(e.count,0)))),length:Math.max(1,Math.min(ir,v(e.length,st))),colorHex:w(e.colorHex,rt),majorEvery:Math.max(0,Math.round(v(e.majorEvery,0)))};return mi(t)?void 0:t}function sr(e){let t={};return e.count!==0&&(t.count=Math.round(e.count)),e.length!==st&&(t.length=b(e.length)),Ce(e.colorHex,rt)||(t.colorHex=e.colorHex),e.majorEvery!==0&&(t.majorEvery=Math.round(e.majorEvery)),t}function lr(e){if(!g(e))return;let t={show:e.show===!0,size:Math.max(or,Math.min(ar,v(e.size,dt))),colorHex:w(e.colorHex,lt)};return gi(t)?void 0:t}function dr(e){let t={};return e.show&&(t.show=!0),e.size!==dt&&(t.size=b(e.size)),Ce(e.colorHex,lt)||(t.colorHex=e.colorHex),t}function Dn(e){return typeof e=="string"&&da.includes(e)}function cr(e){return e==="none"?{high:"none",low:"none"}:e==="pointer"?{high:"triangle",low:"dot"}:{high:"dot",low:"dot"}}function Lt(e){let t=cr(e.marker);return{high:e.highMarker??t.high,low:e.lowMarker??t.low}}function yi(e){return e.high==="triangle"?"pointer":e.high!=="none"||e.low!=="none"?"dot":"none"}function xi(e){return e.high==="none"&&e.low==="none"||e.high==="dot"&&e.low==="dot"||e.high==="triangle"&&e.low==="dot"}function ur(e,t){e.marker=yi(t),xi(t)?(delete e.highMarker,delete e.lowMarker):(e.highMarker=t.high,e.lowMarker=t.low)}var Jd=24,pr=6,zn="#FFFFFF";function qd(e){if(e.style!=="bars")return 0;let t=e.barBorderWidth;return typeof t!="number"||!Number.isFinite(t)?0:Math.min(Math.max(t,0),pr)}function Xd(e,t,n,i,o){if(o!==void 0)return{fill:o,border:o};if(!fr(e))return{fill:e.fillColorHex??i,border:e.barBorderColorHex??zn};let a=n.find(d=>t<=d.upTo),r=a?{color:a.colorHex,fill:a.fillColorHex,border:a.borderColorHex}:{color:e.bandAboveColorHex,fill:e.bandAboveFillColorHex,border:e.bandAboveBorderColorHex};return{fill:r.fill??e.fillColorHex??r.color,border:r.border??e.barBorderColorHex??zn}}var xe="#FF6B35",be="#32D74B",hr="#32D74B",G="#FF453A",Xt="#FF453A",Yt="#FFFFFF99";function Yd(e){return[...e.bands].sort((t,n)=>t.upTo-n.upTo)}function fr(e){return e.coloring==="bands"&&e.bands.length>0}function Zd(e,t,n){for(let i of t)if(e<=i.upTo)return i.colorHex;return n}function Qd(e,t){let n=Math.abs(t),i=n>=10?0:n>=1?1:2;return e.toFixed(i)}function ec(e){return e>0?"\u2191":e<0?"\u2193":"\u2192"}var mr=[{minutes:60,label:"Last hour"},{minutes:180,label:"Last 3 hours"},{minutes:360,label:"Last 6 hours"},{minutes:720,label:"Last 12 hours"},{minutes:1440,label:"Last 24 hours"},{minutes:4320,label:"Last 3 days"},{minutes:10080,label:"Last 7 days"}],gr=360,yr=10080,tc=[...mr,{minutes:43200,label:"Last 30 days"},{minutes:129600,label:"Last 90 days"},{minutes:527040,label:"Last year"}],nc=366*24*60,xr=2,br=120,wr=0;function Zt(e){let t=Math.round(e.historyPoints);return Number.isFinite(t)?t<1?wr:Math.max(xr,Math.min(br,t)):24}function vr(e){return en(e)!==void 0?!0:Qt(e)!==void 0&&Zt(e)>0}function Qt(e){if(e.source==="history")return bi(e)}function en(e){if(e.source==="statistics")return bi(e)}function bi(e){if(!(e.historyMinutes<=0))return e.value.kind.kind==="entityState"?e.value.kind.entityId:void 0}function kr(e){let t=Qt(e);if(t!==void 0)return`${t}|${Math.round(e.historyMinutes)}|${Zt(e)}${e.gaps===!0?"|gaps":""}`}function Cr(e){let t=en(e);if(t!==void 0)return`${t}|${Math.round(e.historyMinutes)}|${e.statPeriod}|${e.statType}${e.gaps===!0?"|gaps":""}`}function ic(e){return[...tn(e).map(n=>n.key),...nn(e).map(n=>n.key)].sort().join(";")}function tn(e){let t=new Map,n=i=>{t.has(i.key)||t.set(i.key,i)};for(let i of e.elements)if(i.kind==="chart"){let o=kr(i.payload),a=Qt(i.payload);if(o===void 0||a===void 0)continue;n({key:o,entityId:a,minutes:Math.round(i.payload.historyMinutes),points:Zt(i.payload),mode:"numeric",gaps:i.payload.gaps===!0})}else if(i.kind==="timeline"){let o=Nr(i.payload),a=Ti(i.payload);if(o===void 0||a===void 0||Pr(i.payload))continue;let r=pt(i.payload);n({key:o,entityId:a,minutes:Si(i.payload),points:Ci,mode:"states",gaps:!1,...r.length>0?{entities:r,combine:i.payload.aggregate?.combine??ct}:{}})}return[...t.values()]}function nn(e){let t=new Map;for(let n of e.elements){if(n.kind!=="chart")continue;let i=Cr(n.payload),o=en(n.payload);i===void 0||o===void 0||t.has(i)||t.set(i,{key:i,entityId:o,minutes:Math.round(n.payload.historyMinutes),period:n.payload.statPeriod,type:n.payload.statType,gaps:n.payload.gaps===!0})}return[...t.values()]}var Sr=2,Tr=20,ct="any",Ar="binary_sensor",oc=[["any","Any"],["all","All"]];function ac(e){return e==="all"?"On when all of them are active":"On when any of them is active"}var rc=[["auto","Auto"],["h12","12 hour"],["h24","24 hour"]],sc=[["auto","Auto"],["always","Always"],["never","Never"]];function Ct(e){return e==="h12"||e==="h24"?e:ue}function St(e){return e==="always"||e==="never"?e:pe}function Er(e){let t={},n=e.fontWeight;(n==="medium"||n==="semibold"||n==="bold")&&(t.fontWeight=n);let i=e.fontDesign;(i==="default"||i==="monospaced"||i==="serif")&&(t.fontDesign=i);let o=ot(e.fontWidth);return o!==void 0&&o!=="standard"&&(t.fontWidth=o),e.italic===!0&&(t.italic=!0),e.monospacedDigits===!0&&(t.monospacedDigits=!0),t}function Fr(e){return e.timeLabelCount!==void 0?we(e.timeLabelCount):e.timeLabels==="ends"?2:e.timeLabels==="four"?4:ce}function we(e){let t=Number(e);return Number.isFinite(t)?Math.max(0,Math.min(ki,Math.round(t))):ce}function lc(e){return e<=0?[]:e===1?[1]:Array.from({length:e},(t,n)=>n/(e-1))}var ut="#8E8E93",wi=1,Hr="#000000",_r=2,Lr=1440,on=60,ce=0,X=9,Y="#8E8E93",ue="auto",pe="auto",vi=4,ki=12,Mr=1,Ir=20,Rr=4,Ci=120;function dc(e,t,n){let i=e.trim().toLowerCase();for(let o of t)if(o.match.trim().toLowerCase()===i)return o.colorHex;return n}function Si(e){let t=Math.round(e.historyMinutes);return Number.isFinite(t)?Math.max(1,Math.min(yr,t)):on}function Ti(e){return e.value.kind.kind==="entityState"?e.value.kind.entityId:void 0}function pt(e){let t=e.aggregate?.entities??[],n=[];for(let i of t){let o=typeof i=="string"?i.trim():"";o!==""&&!n.includes(o)&&n.push(o)}return n}function cc(e){let t=[...e.aggregate?.entities??[]];for(;t.length<Sr;)t.push("");return t}function Pr(e){return pt(e).length>Tr}function Nr(e){let t=Ti(e);if(t===void 0)return;let n=`${t}|${Si(e)}|${Ci}|states`,i=pt(e);return i.length===0?n:`${n}|${e.aggregate?.combine??ct}:${i.join(",")}`}var Dr={on:"#FF9F0A",off:"#0A84FF",open:"#FF453A",closed:"#32D74B",opening:"#FFD60A",closing:"#FFD60A",home:"#32D74B",not_home:"#0A84FF",locked:"#32D74B",unlocked:"#FF453A",jammed:"#BF5AF2",playing:"#32D74B",paused:"#FF9F0A",idle:"#0A84FF",standby:"#5E5CE6",heat:"#FF9F0A",cool:"#64D2FF",heat_cool:"#BF5AF2",dry:"#FFD60A",fan_only:"#5E5CE6",auto:"#BF5AF2",cleaning:"#32D74B",docked:"#0A84FF",returning:"#64D2FF",error:"#FF453A",disarmed:"#32D74B",armed_home:"#0A84FF",armed_away:"#FF9F0A",armed_night:"#5E5CE6",arming:"#FFD60A",pending:"#FFD60A",triggered:"#FF453A",unavailable:"#48484A",unknown:"#48484A"},zr={binary_sensor:["on","off"],switch:["on","off"],light:["on","off"],input_boolean:["on","off"],fan:["on","off"],humidifier:["on","off"],siren:["on","off"],cover:["open","closed","opening","closing"],lock:["locked","unlocked","jammed"],person:["home","not_home"],device_tracker:["home","not_home"],media_player:["playing","paused","idle","off"],climate:["heat","cool","heat_cool","dry","fan_only","auto","off"],vacuum:["cleaning","docked","returning","idle","error"],alarm_control_panel:["disarmed","armed_home","armed_away","armed_night","arming","pending","triggered"]};function $n(e){return Dr[e.trim().toLowerCase()]??ut}var $r=["door","garage_door","window","opening"];function On(e,t){let n=(t??"").trim().toLowerCase(),i=e==="binary_sensor"&&$r.includes(n),o=r=>$n(i&&r==="on"?"open":r);return[...zr[e]??[],"unavailable","unknown"].map(r=>({id:M(),match:r,colorHex:o(r)}))}var uc=48*1024,Ai=6,Or=0,ht=9,Vr=["topLeading","topTrailing","bottomLeading","bottomTrailing"];function Br(e){let t=e.trim();if(t==="")return 0;let n=t.endsWith("==")?2:t.endsWith("=")?1:0;return Math.max(0,Math.floor(t.length*3/4)-n)}function pc(e){return e.source==="inline"&&e.data!==void 0?Br(e.data):0}function hc(e){if(e.source!=="inline")return;let t=e.data;if(!(t===void 0||t===""))return`data:${e.format==="jpeg"?"image/jpeg":"image/png"};base64,${t}`}function Ei(e){return Number.isFinite(e.timestampX)&&Number.isFinite(e.timestampY)}function Gr(e,t){let n=t<=.5,i=e<=.5;return n?i?"topLeading":"topTrailing":i?"bottomLeading":"bottomTrailing"}function fc(e){switch(e.type){case"refresh":case"refreshAll":case"toggleEntity":case"runScene":case"runScript":case"callService":case"runHTTPAction":case"timerStartPause":return!0;default:return!1}}function mc(e,t){t?e.confirm=!0:delete e.confirm}var Wr={top:0,left:0,bottom:0,right:0};function Fi(e){return e===void 0||e.top===0&&e.left===0&&e.bottom===0&&e.right===0}function gc(e){return e.fontDesign??"rounded"}var yc=[["down","Down"],["across","Across"]],Ur=[["name","Name"],["state","State"],["lastChanged","Last changed"]],jr=[["open","To do"],["done","Done"],["all","Everything"]],Kr=[["list","List order"],["due","Due"]],Jr=[["hourly","Hourly"],["daily","Daily"],["twiceDaily","Twice daily"]],xc=[["entities","Entities"],["attribute","Attribute"],["template","Template"],["calendar","Calendar"],["todo","To-do list"],["forecast","Forecast"]],qr=1,Xr=12,an=4,Yr=1,Zr=4,rn=1,sn=2,Qr=12,es=8,bc=5,ts=1,Hi=8784,_i=24,Li=["list","chart","timeline","chartTimes","chartDots","chartGrid","imageTime"],wc=["rectangular","small","medium","large","xlarge"];function vc(e){let t=Se(e.rows);if(e.direction==="across")return{lines:1,columns:t};let n=Math.min(ln(e.columns),t);return{lines:Math.ceil(t/n),columns:n}}function Se(e){let t=typeof e=="number"&&Number.isFinite(e)?Math.round(e):an;return Math.min(Xr,Math.max(qr,t))}function ln(e){let t=typeof e=="number"&&Number.isFinite(e)?Math.round(e):rn;return Math.min(Zr,Math.max(Yr,t))}function Mi(e){let t=typeof e=="number"&&Number.isFinite(e)?e:sn;return Math.min(Qr,Math.max(0,t))}function Te(e){let t=typeof e=="number"&&Number.isFinite(e)?Math.round(e):_i;return Math.min(Hi,Math.max(ts,t))}var kc=["hours","days","weeks","months"],K={hours:1,days:24,weeks:168,months:720};function Cc(e){let t=Te(e);return t%K.months===0?{value:t/K.months,unit:"months"}:t%K.weeks===0?{value:t/K.weeks,unit:"weeks"}:t%K.days===0?{value:t/K.days,unit:"days"}:{value:t,unit:"hours"}}function Sc(e,t){let n=Number.isFinite(e)?e:1;return Te(Math.round(n*K[t]))}function ns(e){return Math.floor(Hi/K[e])}function Tc(e,t){let n=Math.ceil(Te(e)/K[t]);return Math.min(ns(t),Math.max(1,n))}function Ac(e,t){return Math.round(Te(e)/K[t]*100)/100}var is=["toggleEntity","runScene","runScript","addTodo","runHTTPAction","openEntity"];function Ec(e){return is.includes(e)}function Fc(e){let t=(e??"").trim();if(t==="")return!0;try{let n=JSON.parse(t);return typeof n=="object"&&n!==null&&!Array.isArray(n)}catch{return!1}}var os=[["refresh","Refresh this complication"],["refreshAll","Refresh multiple complications"],["nextPage","Show next page"],["previousPage","Show previous page"],["showPage","Show one page"],["playTour","Play all pages"],["toggleEntity","Toggle an entity"],["runScene","Run a scene"],["runScript","Run a script"],["callService","Call a service"],["runHTTPAction","Run an HTTP action"],["addTodo","Add a to-do"],["openApp","Open the app"],["openPage","Open a page"],["openEntity","Open an entity"],["openRoomPage","Open the room I'm in"],["timerStartPause","Start or pause a timer"],["timerCancel","Cancel a timer"],["none","Nothing"]],as={refresh:"Refresh this tile",refreshAll:"Refresh this tile and its charts and lists"},rs={refresh:"Asks Home Assistant again for this tile's values and redraws it.",refreshAll:"Asks Home Assistant again for this tile's values, and fetches its charts and lists again.",nextPage:"Shows the next page of this tile. Needs two or more pages.",previousPage:"Shows the page before this one. Needs two or more pages.",showPage:"Shows the page you pick, such as page 1. Needs two or more pages.",addTodo:"Opens the screen to add an item to a to-do list.",openPage:"Opens one page of your HouseLit pages. You pick the page.",openEntity:"Opens the controls of the entity you pick.",openRoomPage:"Opens the page for the room it finds you in."},Hc=[["Refresh",["refresh","refreshAll"]],["Pages",["nextPage","previousPage","showPage","playTour"]],["Home Assistant",["toggleEntity","runScene","runScript","callService","runHTTPAction","addTodo"]],["Open the app",["openApp","openPage","openEntity","openRoomPage"]],["Timer",["timerStartPause","timerCancel"]]],ss=["openPage","openEntity","openRoomPage","addTodo"],ls=["openRoomPage"];function _c(e,t=!1,n=!1){let i=n?rs[e]:void 0;if(i!==void 0)return i;let a={refresh:"Fetches new data and redraws this complication.",refreshAll:"Fetches new data for this complication and the others you pick. The other tiles redraw only when watchOS allows it.",nextPage:"Shows the next page of this complication. Needs two or more pages.",previousPage:"Shows the page before this one. Needs two or more pages.",showPage:"Shows the page you pick, such as page 1. Needs two or more pages.",playTour:"Shows every page once, then goes back to page 1. Needs two or more pages.",toggleEntity:"Turns an entity on or off, such as a light or a switch.",runScene:"Turns on a Home Assistant scene.",runScript:"Runs a Home Assistant script.",callService:"Calls any Home Assistant service, with your own data.",runHTTPAction:"Runs an HTTP action kept in Home Assistant or the HouseLit app.",addTodo:"Opens the app to add an item to a to-do list.",openApp:"Opens HouseLit.",openPage:"Opens one page of your HouseLit pages. You pick the page.",openEntity:"Opens the app on the controls of the entity you pick.",openRoomPage:"Opens the app on the page for the room it finds you in.",timerStartPause:"Starts or pauses the first timer this complication shows. Three quick taps cancel it.",timerCancel:"Works the same as Start or pause a timer: three quick taps cancel it.",none:"Does nothing. On the whole complication the watch still opens the app."}[e];return n?a:t==="android"?ls.includes(e)?`${a} On a phone this only opens the app.`:a:t==="ios-old"&&ss.includes(e)?`${a} On iPhone, HouseLit before 3.2 only opens the app.`:a}var Lc="3.2.0";function ds(e,t=!1){return(t?as[e.type]:void 0)??os.find(([i])=>i===e.type)?.[1]??e.type}function Mc(e,t=!1){let n=ds(e,t);if(t&&(e.type==="refresh"||e.type==="refreshAll"))return n;if(e.type==="callService"){let o=[e.serviceDomain,e.serviceName].filter(a=>a!=="").join(".");return o===""?n:`${n}: ${o}`}if(e.type==="refreshAll"){if(e.allPlaced===!0)return`${n}: all placed`;let o=e.targets?.length??0,a=Object.keys(e.targetLayers??{}).length,r=o>0?`${n}: ${o} picked`:`${n}: none picked`;return a>0?`${r}, ${a} narrowed`:r}if(e.type==="showPage")return`${n}: ${e.page}`;if(e.type==="refresh"&&e.layerIds!==void 0){let o=e.layerIds.length;return o>0?`${n}: ${o} picked`:`${n}: none picked`}if(!("entityId"in e))return n;let i=e.displayName||e.entityId;return i?`${n}: ${i}`:n}function Ic(e,t,n){if(e.allPlaced===!0)return{type:"refreshAll",allPlaced:!0};let i=t.trim().toUpperCase(),o=e.targets??[],a=n?i===""||o.includes(i)?[...o]:[...o,i]:o.filter(s=>s!==i),r={type:"refreshAll"};a.length>0&&(r.targets=a);let d=n?e.targetLayers:Ii(e.targetLayers,i);return d!==void 0&&(r.targetLayers={...d}),r}function Ii(e,t){if(e===void 0||!(t in e))return e;let n={...e};return delete n[t],Object.keys(n).length>0?n:void 0}function Rc(e,t,n){if(e.allPlaced===!0)return{type:"refreshAll",allPlaced:!0};let i=t.trim().toUpperCase();if(i==="")return e;let o={type:"refreshAll"};e.targets!==void 0&&e.targets.length>0&&(o.targets=[...e.targets]);let a=n?Ii(e.targetLayers,i):{...e.targetLayers??{},[i]:[]};return a!==void 0&&(o.targetLayers={...a}),o}function Pc(e,t,n,i){if(e.allPlaced===!0)return{type:"refreshAll",allPlaced:!0};let o=t.trim().toUpperCase(),a=n.trim();if(o==="")return e;let r=e.targetLayers?.[o]??[],d=i?a===""||r.includes(a)?[...r]:[...r,a]:r.filter(h=>h!==a),s={type:"refreshAll"};return e.targets!==void 0&&e.targets.length>0&&(s.targets=[...e.targets]),s.targetLayers={...e.targetLayers??{},[o]:d},s}function Nc(e,t,n){let i=t.trim(),o=e.layerIds??[];return{type:"refresh",layerIds:n?i===""||o.includes(i)?[...o]:[...o,i]:o.filter(r=>r!==i)}}function Dc(e,t=!1,n=!1){if(Mt(e.type))return t?e.type==="nextPage"?"Each tap shows the next page. The page stays where it was left.":e.type==="previousPage"?"Each tap shows the page before. The page stays where it was left.":e.type==="showPage"?`Each tap shows page ${e.page}. A ${n?"tile":"complication"} with fewer pages shows its last page.`:"Plays every page once from one tap, then returns to page 1.":`This ${n?"tile":"complication"} has one page, so this does nothing yet. Add a page in the Pages card, on the left.`;if(e.type==="timerStartPause")return"Uses the first timer entity this complication shows. One tap starts or pauses it, three quick taps cancel it. With no timer entity, a tap only refreshes.";if(e.type==="timerCancel")return"This works the same as Start or pause a timer: one tap starts or pauses, three quick taps cancel. Pick Start or pause a timer to say so.";if(n&&e.type==="refresh")return"Asks Home Assistant again for every value of this tile, on every page, not just the layer the tap sits on.";if(n&&e.type==="refreshAll")return"Asks Home Assistant again for every value of this tile, and fetches its charts and lists again.";if(e.type==="openEntity")return"The watch opens the page that has this entity's tile, then opens its controls. With no tile for it, the watch says Not on a page.";if(e.type==="none")return"The watch cannot do nothing on a tap: a complication with no action still opens the app. Pick Open the app to say so, or Refresh this complication to make the tap worth something.";if(e.type==="refresh"){if(e.layerIds===void 0)return"Refreshes every layer and every page of this complication, not just the layer the tap sits on.";let d=" On a watch running an older app this tap refreshes everything instead.";return e.layerIds.length===0?"Nothing is ticked, so this tap still refreshes the whole complication. Tick the layers you want it to fetch."+d:`Fetches only the ${e.layerIds.length} ticked below. Everything else keeps what it last read, and the whole tile is redrawn.`+d}if(e.type!=="refreshAll")return;let i=" On a watch running an older app this tap does nothing.";if(e.allPlaced===!0)return"Refreshes every HouseLit complication placed on the watch, not just this one."+i;let o=e.targets?.length??0,a=Object.keys(e.targetLayers??{}).length,r=a===0?"":a===1?" One complication is narrowed to the layers ticked under its own box.":` ${a} complications are narrowed to the layers ticked under their own boxes.`;return o>0?`Refreshes this complication and the ${o} picked below.`+r+i:"Nothing is picked, so this tap only refreshes this complication. Pick all placed complications or some below."+r+i}var Ri="\uE000",Pi="\uE001";function zc(e){return`${Ri}${e}${Pi}`}function $c(e){let t=[],n="",i=e;for(;;){let o=i.indexOf(Ri);if(o<0)break;let a=i.indexOf(Pi,o+1);if(n+=i.slice(0,o),a<0||a===o+1){n+=i.slice(o),i="";break}n!==""&&t.push({text:n}),n="",t.push({symbol:i.slice(o+1,a)}),i=i.slice(a+1)}return n+=i,n!==""&&t.push({text:n}),t}function Oc(e){return(e.parts?.length??0)>0}var cs=["toggleEntity","runScene","runScript","callService","runHTTPAction","openApp"],us=["toggleEntity","callService"],ps=new Set(["on","open","unlocked","home","playing","heat","cool"]),Ni="switch.2";function hs(e){return cs.includes(e)}function Vc(e){return e.kind==="toggle"&&us.includes(e.action.type)?"toggle":"button"}function Bc(e){return e!==void 0&&ps.has(e.trim().toLowerCase())}var Di=4,ft=2,Vn={min:1,max:10};function he(e){return Number.isFinite(e)?Math.min(Math.max(Math.trunc(e),1),Di):1}function te(e){return Number.isFinite(e)?Math.min(Math.max(e,Vn.min),Vn.max):ft}function fs(e=2,t="tap"){return{count:he(e),mode:t,dwell:[]}}function Ae(e){return e!==void 0&&e.count>1}function mt(e){return Array.from({length:he(e.count)},(t,n)=>n+1)}function ms(e){if(!g(e))return;let t=he(v(e.count,1));if(t<=1)return;let n=(Array.isArray(e.dwell)?e.dwell:[]).slice(0,t).map(i=>te(v(i,ft)));return{count:t,mode:e.mode==="tour"?"tour":"tap",dwell:n}}function gs(e){if(!Ae(e))return;let t={count:he(e.count),mode:e.mode};return e.dwell.length>0&&(t.dwell=e.dwell.map(te)),t}function ys(e){if(typeof e!="number"||!Number.isFinite(e))return;let t=Math.trunc(e);return t>=1?t:void 0}function zi(e){return Ae(e.pages)?!0:e.elements.some(t=>t.payload.page!==void 0)}function $i(e){let t=dn(e);if(Ae(e.pages))return{...e.pages,mode:t,dwell:[...e.pages.dwell]};let n=e.elements.map(r=>r.payload.page).filter(r=>r!==void 0),i=n.length>0?Math.max(...n):1,o=e.pages??fs(1),a={...o,mode:t,dwell:[...o.dwell]};return i<=1?a:{...a,count:he(i)}}function Oi(e,t){return t<1||t>e.dwell.length?ft:te(e.dwell[t-1])}function Gc(e){return mt(e).reduce((t,n)=>t+Oi(e,n),0)}function Wc(e,t){if(!Ae(e))return[];let n=[],i=0;for(let o of mt(e))n.push({atMs:t+i*1e3,page:o}),i+=Oi(e,o);return n.push({atMs:t+i*1e3,page:1}),n}function xs(e,t){let n=e.payload.page;return n===void 0||n===t}function Uc(e,t,n){return zi(e)?t.filter(i=>xs(i,n)):[...t]}function jc(e){return Mt(e.tapAction.type)?!0:e.elements.some(t=>t.kind==="tap"&&Mt(t.payload.action.type))}function Mt(e){return e==="nextPage"||e==="previousPage"||e==="showPage"||e==="playTour"}function Kc(e,t,n){let i=N("tap"),o=i.payload,a=t==="nextPage";return o.name=a?"Next page tap area":"Prev page tap area",o.frame={x:a?.5:0,y:0,width:.5,height:1,rotationDegrees:0},o.action={type:t},n!==void 0&&(o.page=n),e.elements.unshift(i),o.id}function dn(e){return e.tapAction.type==="playTour"||e.elements.some(t=>t.kind==="tap"&&t.payload.action.type==="playTour")?"tour":"tap"}function cn(e,t){let n=he(t);if(n<=1){delete e.pages;for(let o of e.elements)delete o.payload.page;return}for(let o of e.elements)o.payload.page!==void 0&&o.payload.page>n&&(o.payload.page=n);let i=e.pages;e.pages={count:n,mode:dn(e),dwell:(i?.dwell??[]).slice(0,n).map(te)}}function Jc(e){let t=$i(e).count;if(!(t>=Di))return cn(e,t+1),t+1}function qc(e){for(let t of e.elements)t.payload.page=1;return cn(e,2),2}function Xc(e,t){let n=$i(e);if(t<1||t>n.count)return;for(let o of e.elements.filter(a=>a.payload.page===t).map(a=>a.payload.id))q(e,o);for(let o of e.elements){let a=o.payload.page;a!==void 0&&a>t&&(o.payload.page=a-1)}let i=[...n.dwell];t<=i.length&&i.splice(t-1,1),e.pages={count:n.count,mode:n.mode,dwell:i},cn(e,n.count-1)}function Yc(e,t,n){let i=e.pages;if(!Ae(i))return;let o=he(i.count),a=[];for(let r=0;r<o;r++)a.push(r<i.dwell.length?te(i.dwell[r]):void 0);for(t>=1&&t<=o&&(a[t-1]=n===void 0?void 0:te(n));a.length>0&&a[a.length-1]===void 0;)a.pop();i.dwell=a.map(r=>r??ft)}function bs(e,t){if(!(t<1||t>e.dwell.length))return te(e.dwell[t-1])}function Zc(e,t){let n=e.pages;Ae(n)&&(n.dwell=t===void 0?[]:mt(n).map(()=>te(t)))}function Qc(e){let t=mt(e).map(i=>bs(e,i)),n=t[0];return n!==void 0&&t.every(i=>i===n)?n:void 0}function eu(e){return(e.tapAction.type==="playTour"?1:0)+e.elements.filter(n=>n.kind==="tap"&&n.payload.action.type==="playTour").length}function tu(e,t,n,i){for(let o of e.elements)t.has(o.payload.id)&&(n?o.payload.page===void 0&&(o.payload.page=i):delete o.payload.page)}var nu="#30D158";function g(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function w(e,t=""){return typeof e=="string"?e:t}function v(e,t){return typeof e=="number"?e:e==="+inf"?1/0:e==="-inf"?-1/0:e==="nan"?NaN:t}function W(e){return Number.isFinite(e)?Math.min(1,Math.max(0,e)):0}function Ne(e){return e==null?void 0:v(e,0)}function A(e){return typeof e=="string"?e:void 0}function le(e,t,n){return typeof e=="string"&&t.includes(e)?e:n}function de(e,t,n){return t.some(([i])=>i===e)?e:n}var J=class extends Error{};function ee(e){if(typeof e.entityId!="string")throw new J("entityId is required");let t={entityId:e.entityId,displayName:w(e.displayName),domain:w(e.domain)};return typeof e.iconName=="string"&&(t.iconName=e.iconName),t}function Bn(e){if(!g(e))return;let t={};return e.decimals!==void 0&&e.decimals!==null&&(t.decimals=v(e.decimals,0)),e.multiply!==void 0&&e.multiply!==null&&(t.multiply=v(e.multiply,1)),e.offset!==void 0&&e.offset!==null&&(t.offset=v(e.offset,0)),typeof e.prefix=="string"&&(t.prefix=e.prefix),typeof e.suffix=="string"&&(t.suffix=e.suffix),e.useEntityUnit===!0&&(t.useEntityUnit=!0),e.relativeTime===!0&&(t.relativeTime=!0),e.duration===!0&&(t.duration=!0),Sa.some(([n])=>n===e.timestamp)&&(t.timestamp=e.timestamp),e.hideMinutes===!0&&(t.hideMinutes=!0),e.hideDayPeriod===!0&&(t.hideDayPeriod=!0),e.showSeconds===!0&&(t.showSeconds=!0),(e.textCase==="upper"||e.textCase==="lower"||e.textCase==="capitalized")&&(t.textCase=e.textCase),ve(t)?void 0:t}function ve(e){return e?e.decimals===void 0&&e.multiply===void 0&&e.offset===void 0&&!e.prefix&&!e.suffix&&!e.useEntityUnit&&!e.relativeTime&&!e.duration&&e.timestamp===void 0&&!e.hideMinutes&&!e.hideDayPeriod&&!e.showSeconds&&e.textCase===void 0:!0}function Vi(e){let t=w(e.function,"count"),n=g(e.scope)?e.scope:{},i;if(n.kind==="entities")i={kind:"entities",entities:(Array.isArray(n.entities)?n.entities:[]).filter(g).map(ee)};else{let a=r=>Array.isArray(r)?r.filter(d=>typeof d=="string"):[];i={kind:"filter",domains:a(n.domains),areaIds:a(n.areaIds),labelIds:a(n.labelIds),floorIds:a(n.floorIds)}}let o={function:t,scope:i};if(g(e.stateFilter)){let a=e.stateFilter.kind;a==="isOn"||a==="isOff"?o.stateFilter={kind:a}:(a==="equals"||a==="notEquals")&&(o.stateFilter={kind:a,value:w(e.stateFilter.value)})}return typeof e.attribute=="string"&&(o.attribute=e.attribute),o}function Gn(e){switch(e.kind){case"literal":return{kind:"literal",value:w(e.value)};case"entityState":return{kind:"entityState",...ee(e)};case"entityAttribute":return{kind:"entityAttribute",...ee(e),attribute:w(e.attribute)};case"entityAge":return{kind:"entityAge",...ee(e)};case"aggregate":return{kind:"aggregate",aggregate:Vi(g(e.aggregate)?e.aggregate:{})};case"time":return{kind:"time",timeField:A(e.timeField)??"now"};case"dataAge":return{kind:"dataAge"};case"jinja":return{kind:"jinja",value:w(e.value)};case"named":return{kind:"named",id:w(e.id).toUpperCase()};case"chartStat":return{kind:"chartStat",layer:w(e.layer).toUpperCase(),stat:Ca.some(([t])=>t===e.stat)?e.stat:"latest"};case"item":return{kind:"item",field:w(e.field)};case"listStat":return{kind:"listStat",layer:w(e.layer).toUpperCase(),stat:e.stat==="total"?"total":"count"};case"imageTime":return{kind:"imageTime",layer:w(e.layer).toUpperCase()};default:throw new J(`unknown value kind ${String(e.kind)}`)}}function F(e){if(!g(e))throw new J("value must be an object");if(g(e.kind)){let i={kind:Gn(e.kind)},o=Bn(e.format);return o&&(i.format=o),i}let t={kind:Gn(e)},n=Bn(e.format);return n&&(t.format=n),t}function Bi(e){return g(e)?{x:v(e.x,.25),y:v(e.y,.25),width:v(e.width,.5),height:v(e.height,.5),rotationDegrees:v(e.rotationDegrees,0)}:{...di}}function ws(e){if(!g(e))return{kind:"isOn"};let t=w(e.kind,"isOn"),n={kind:t};switch(t){case"equals":case"notEquals":case"greaterThan":case"greaterOrEqual":case"lessThan":case"lessOrEqual":case"contains":case"startsWith":case"endsWith":n.value=g(e.value)?F(e.value):S("");break;case"between":case"timeBetween":n.value=g(e.value)?F(e.value):S(""),n.upper=g(e.upper)?F(e.upper):S("");break;case"matchesRegex":n.pattern=w(e.pattern);break;case"isOneOf":n.options=Array.isArray(e.options)?e.options.filter(i=>typeof i=="string"):[];break;default:break}return n}function Wn(e){if(!g(e))return{kind:"show"};let t=w(e.kind,"show"),n={kind:t};switch(t){case"setColor":case"setText":case"setIcon":case"setGaugeValue":case"setBorderColor":case"setBackgroundColor":n.value=g(e.value)?F(e.value):S(""),t==="setIcon"&&A(e.path)&&(n.path=A(e.path));break;case"setOpacity":case"setFontSize":case"setRotation":case"setGaugeMin":case"setGaugeMax":case"setBorderWidth":n.number=v(e.number,0);break;case"setFontWeight":n.weight=A(e.weight)??"regular";break;case"setFontDesign":n.design=A(e.design)??"default";break;case"setFontWidth":n.width=ot(A(e.width))??"standard";break;case"setItalic":n.italic=e.italic!==!1;break;default:break}return n}function Gi(e){return Array.isArray(e)?e.filter(g).map(t=>{let n={id:w(t.id).toUpperCase(),cases:(Array.isArray(t.cases)?t.cases:[]).filter(g).map(i=>{let o=g(i.when)?i.when:{};return{id:w(i.id).toUpperCase(),when:{join:o.join==="any"?"any":"all",tests:(Array.isArray(o.tests)?o.tests:[]).filter(g).map(a=>({id:w(a.id).toUpperCase(),value:g(a.value)?F(a.value):S(""),comparison:ws(a.comparison)}))},then:(Array.isArray(i.then)?i.then:[]).map(Wn)}})};return Array.isArray(t.otherwise)&&(n.otherwise=t.otherwise.map(Wn)),typeof t.partId=="string"&&t.partId!==""&&(n.partId=t.partId.toUpperCase()),n}):[]}function vs(e,t){return{baseColorHex:g(e)?w(e.baseColorHex,t):t}}var Un=.5;function ks(e){if(!(typeof e!="number"||!Number.isFinite(e)))return Math.min(Un,Math.max(-Un,e))}function Ve(e){return Array.isArray(e)?e.filter(g).map(t=>{let n={id:w(t.id,M()),upTo:v(t.upTo,0),colorHex:w(t.colorHex,"#FFFFFF")};return typeof t.fillColorHex=="string"&&(n.fillColorHex=t.fillColorHex),typeof t.borderColorHex=="string"&&(n.borderColorHex=t.borderColorHex),n}):[]}function De(e){let t={id:e.id,upTo:b(e.upTo),colorHex:e.colorHex};return e.fillColorHex!==void 0&&(t.fillColorHex=e.fillColorHex),e.borderColorHex!==void 0&&(t.borderColorHex=e.borderColorHex),t}function Cs(e){return Array.isArray(e)?e.filter(g).map(t=>{let n={id:w(t.id,M()).toUpperCase(),value:g(t.value)?F(t.value):S("")};if(g(t.icon)&&(n.icon=F(t.icon)),g(t.iconPaths)){let h=Object.entries(t.iconPaths).filter(p=>typeof p[1]=="string"&&p[1]!=="");h.length>0&&(n.iconPaths=Object.fromEntries(h))}typeof t.colorHex=="string"&&(n.colorHex=t.colorHex);let i=A(t.fontWeight);(i==="regular"||i==="medium"||i==="semibold"||i==="bold")&&(n.fontWeight=i),typeof t.fontSize=="number"&&(n.fontSize=t.fontSize);let o=A(t.fontDesign);(o==="default"||o==="rounded"||o==="monospaced"||o==="serif")&&(n.fontDesign=o);let a=ot(A(t.fontWidth));a!==void 0&&(n.fontWidth=a),typeof t.italic=="boolean"&&(n.italic=t.italic);let r=ks(t.tracking);r!==void 0&&r!==0&&(n.tracking=r),A(t.coloring)==="bands"&&(n.coloring="bands");let d=Ve(t.bands);d.length>0&&(n.bands=d);let s=w(t.bandAboveColorHex,G);return s!==G&&(n.bandAboveColorHex=s),n}):[]}function Ss(e){if(Array.isArray(e.bands))return Ve(e.bands);if(typeof e.bandLowerBound!="number")return[];let t=g(e.colorSlot)?w(e.colorSlot.baseColorHex,"#FFFFFF"):"#FFFFFF";return[{id:M(),upTo:e.bandLowerBound,colorHex:w(e.bandLowColorHex,hr)},{id:M(),upTo:v(e.bandUpperBound,100),colorHex:t}]}function Ts(e){return Array.isArray(e)?e.filter(g).map(t=>({id:w(t.id,M()).toUpperCase(),match:w(t.match,""),colorHex:w(t.colorHex,ut)})):[]}function As(e){if(!g(e))return;let t=[];for(let n of Array.isArray(e.entities)?e.entities:[]){let i=typeof n=="string"?n.trim():"";i!==""&&!t.includes(i)&&t.push(i)}if(t.length!==0)return{entities:t,combine:e.combine==="all"?"all":ct}}function It(e){let t=g(e)?e:{},n={entityId:w(t.entityId),displayName:w(t.displayName),domain:w(t.domain)};return typeof t.iconName=="string"&&(n.iconName=t.iconName),n}function jn(e){return Array.isArray(e)?e.map(It).filter(t=>t.entityId!==""):[]}function Es(e){let t=g(e)?e:{},n=i=>Array.isArray(i)?i.filter(o=>typeof o=="string"):[];switch(t.kind){case"attribute":return{kind:"attribute",...It(t),attribute:w(t.attribute)};case"template":return{kind:"template",value:w(t.value)};case"calendar":return{kind:"calendar",entities:jn(t.entities),hours:Te(t.hours)};case"todo":return{kind:"todo",entities:jn(t.entities),status:de(A(t.status),jr,"open"),sort:de(A(t.sort),Kr,"list")};case"forecast":return{kind:"forecast",...It(t),type:de(A(t.type),Jr,"hourly")};default:{let i=Vi({scope:t.scope,stateFilter:t.stateFilter}),o={kind:"entities",scope:i.scope,sort:de(A(t.sort),Ur,"name"),descending:t.descending===!0,attributes:n(t.attributes)},a=w(t.deviceClass).trim();return a!==""&&(o.deviceClass=a),i.stateFilter&&(o.stateFilter=i.stateFilter),o}}}function Fs(e){if(g(e))return{colorHex:w(e.colorHex,ui),radius:qa(v(e.radius,0)),dx:Pn(v(e.dx,0)),dy:Pn(v(e.dy,0))}}function $(e,t){if(typeof e.id!="string")throw new J("element id is required");let n={id:e.id.toUpperCase(),colorSlot:vs(e.colorSlot,t),rules:Gi(e.rules),frame:Bi(e.frame),isHidden:e.isHidden===!0},i=Xa(v(e.opacity,1));i!==1&&(n.opacity=i);let o=Fs(e.shadow);return o!==void 0&&(n.shadow=o),n}function Hs(e){let t=Wi(e),n=ys(e.payload.page);return n!==void 0&&(t.payload.page=n),t}function Wi(e){let t=_s(e),n=e.payload;return typeof n.groupId=="string"&&n.groupId!==""&&(t.payload.groupId=n.groupId.toUpperCase()),typeof n.name=="string"&&n.name!==""&&(t.payload.name=n.name),n.accentGroup==="accent"&&(t.payload.accentGroup="accent"),t}function _s(e){if(!g(e)||!g(e.payload))throw new J("element must have a payload");let t=e.payload;switch(e.kind){case"text":{let n={...$(t,"#FFFFFF"),value:g(t.value)?F(t.value):S(""),fontSize:v(t.fontSize,14),fontWeight:A(t.fontWeight)??"regular"};t.countdown===!0&&(n.countdown=!0),t.monospacedDigits===!0&&(n.monospacedDigits=!0);let i=typeof t.lineLimit=="number"?Math.round(t.lineLimit):1,o=Math.min(sa,Math.max(1,i));o>1&&(n.lineLimit=o);let a=A(t.fontDesign);(a==="rounded"||a==="monospaced"||a==="serif")&&(n.fontDesign=a);let r=ot(A(t.fontWidth));r!==void 0&&r!=="standard"&&(n.fontWidth=r),t.italic===!0&&(n.italic=!0);let d=la(v(t.minimumScale,Oe));d!==Oe&&(n.minimumScale=d);let s=A(t.alignment);(s==="leading"||s==="trailing")&&(n.alignment=s),A(t.coloring)==="bands"&&(n.coloring="bands");let h=Ve(t.bands);h.length>0&&(n.bands=h);let p=w(t.bandAboveColorHex,G);p!==G&&(n.bandAboveColorHex=p);let c=A(t.highlight);(c==="highest"||c==="lowest"||c==="both")&&(n.highlight=c);let l=w(t.highColorHex,xe);l!==xe&&(n.highColorHex=l);let u=w(t.lowColorHex,be);u!==be&&(n.lowColorHex=u);let f=Cs(t.parts);f.length>0&&(n.parts=f);let m=Wa(t.arc);return m!==void 0&&(n.arc=m),qe(t,n),{kind:"text",payload:n}}case"icon":{let n={...$(t,"#FFFFFF"),symbol:g(t.symbol)?F(t.symbol):S("lightbulb"),size:v(t.size,14)},i=A(t.path);i!==void 0&&i!==""&&(n.path=i);let o=Jt(A(t.viewBox));return o!==void 0&&(n.viewBox=o),Mn(t,n),qe(t,n),{kind:"icon",payload:n}}case"gauge":{let n={...$(t,"#FFFFFF"),value:g(t.value)?F(t.value):S("50"),minValue:v(t.minValue,0),maxValue:v(t.maxValue,100),style:A(t.style)??"arc",lineWidth:v(t.lineWidth,4),trackColorHex:w(t.trackColorHex,"#FFFFFF40"),coloring:A(t.coloring)??"uniform",bands:Ve(t.bands),bandAboveColorHex:w(t.bandAboveColorHex,G),thresholdColorHex:w(t.thresholdColorHex,qt)},i=Ne(t.thresholdValue);i!==void 0&&(n.thresholdValue=i),g(t.total)&&(n.total=F(t.total)),g(t.minSource)&&(n.minSource=F(t.minSource)),g(t.maxSource)&&(n.maxSource=F(t.maxSource));let o=Re(t.fill);o!==void 0&&(n.fill=o);let a=rr(t.ticks);a!==void 0&&(n.ticks=a);let r=lr(t.labels);return r!==void 0&&(n.labels=r),{kind:"gauge",payload:n}}case"chart":return{kind:"chart",payload:{...$(t,"#FFFFFF"),value:g(t.value)?F(t.value):S("13,14,16,17,19,22,24,28,30"),historyMinutes:Math.max(0,Math.round(v(t.historyMinutes,0))),historyPoints:Math.round(v(t.historyPoints,24)),source:de(A(t.source),wa,Bt),statPeriod:de(A(t.statPeriod),va,Gt),statType:de(A(t.statType),ka,Wt),style:le(t.style,["bars","line","area"],"bars"),limit:Math.max(0,Math.round(v(t.limit,0))),takeFromEnd:t.takeFromEnd===!0,scale:le(t.scale,["auto","fixed"],"auto"),minValue:v(t.minValue,0),maxValue:v(t.maxValue,100),baseline:le(t.baseline,["lowest","zero"],"lowest"),barGap:v(t.barGap,1.5),lineWidth:v(t.lineWidth,2),highlight:le(t.highlight,["none","highest","lowest","both"],"none"),highColorHex:w(t.highColorHex,xe),lowColorHex:w(t.lowColorHex,be),marker:typeof t.marker=="string"?le(t.marker,["none","dot","pointer"],"dot"):"pointer",...Dn(t.highMarker)?{highMarker:t.highMarker}:{},...Dn(t.lowMarker)?{lowMarker:t.lowMarker}:{},coloring:le(t.coloring,["uniform","bands"],"uniform"),bands:Ss(t),bandAboveColorHex:w(t.bandHighColorHex,w(t.bandAboveColorHex,G)),fillBands:t.fillBands===!0,...Ln(t.curve)!=="straight"?{curve:Ln(t.curve)}:{},...Tt(t.fillStyle)!=="flat"?{fillStyle:Tt(t.fillStyle)}:{},...typeof t.fillColorHex=="string"?{fillColorHex:t.fillColorHex}:{},...Re(t.areaFill)!==void 0?{areaFill:Re(t.areaFill)}:{},...Ft(t.barRadius)!==Vt?{barRadius:Ft(t.barRadius)}:{},...Ht(t.barCorners)!=="all"?{barCorners:Ht(t.barCorners)}:{},...typeof t.barBorderWidth=="number"&&Number.isFinite(t.barBorderWidth)&&t.barBorderWidth!==0?{barBorderWidth:t.barBorderWidth}:{},...typeof t.barBorderColorHex=="string"?{barBorderColorHex:t.barBorderColorHex}:{},...t.barBorderOpenBase===!0?{barBorderOpenBase:!0}:{},...typeof t.bandAboveFillColorHex=="string"?{bandAboveFillColorHex:t.bandAboveFillColorHex}:{},...typeof t.bandAboveBorderColorHex=="string"?{bandAboveBorderColorHex:t.bandAboveBorderColorHex}:{},...At(t.pointDots)!=="none"?{pointDots:At(t.pointDots)}:{},...Pe(t.pointDotSize)!==void 0?{pointDotSize:Pe(t.pointDotSize)}:{},...typeof t.pointDotColorHex=="string"?{pointDotColorHex:t.pointDotColorHex}:{},...Et(t.gridLines)!==0?{gridLines:Et(t.gridLines)}:{},...Ce(ye(t.gridColorHex),at)?{}:{gridColorHex:ye(t.gridColorHex)},...t.zeroLine===!0?{zeroLine:!0}:{},..._t(t.smoothing)!==void 0?{smoothing:_t(t.smoothing)}:{},...t.gaps===!0?{gaps:!0}:{},...typeof t.thresholdValue=="number"&&Number.isFinite(t.thresholdValue)?{thresholdValue:t.thresholdValue}:{},thresholdColorHex:w(t.thresholdColorHex,Xt),...g(t.nowIndex)?{nowIndex:F(t.nowIndex)}:{},nowColorHex:w(t.nowColorHex,Yt),...t.drawsThreshold===!1?{drawsThreshold:!1}:{},...t.drawsNowLine===!1?{drawsNowLine:!1}:{},...t.drawsTimeLabels===!1?{drawsTimeLabels:!1}:{},...A(t.scaleFrom)!==void 0?{scaleFrom:A(t.scaleFrom)}:{},timeLabelCount:we(t.timeLabelCount),labelSize:v(t.labelSize,X),labelColorHex:w(t.labelColorHex,Y),labelsAbove:t.labelsAbove===!0,hourCycle:Ct(t.hourCycle),minutes:St(t.minutes)}};case"timeline":{let{colorSlot:n,...i}=$(t,"#FFFFFF"),o=As(t.aggregate);return{kind:"timeline",payload:{...i,value:g(t.value)?F(t.value):S(""),...o!==void 0?{aggregate:o}:{},historyMinutes:Math.max(1,Math.round(v(t.historyMinutes,on))),bands:Ts(t.bands),otherColorHex:w(t.otherColorHex,ut),gap:Math.min(Rr,Math.max(0,v(t.gap,0))),cornerRadius:Math.max(0,v(t.cornerRadius,wi)),timeLabelCount:Fr(t),labelSize:v(t.labelSize,X),labelColorHex:w(t.labelColorHex,Y),labelsAbove:t.labelsAbove===!0,hourCycle:Ct(t.hourCycle),minutes:St(t.minutes),...t.drawsTimeLabels===!1?{drawsTimeLabels:!1}:{}}}}case"shape":{let n={...$(t,"#FFFFFF33"),kind:A(t.kind)??"roundedRectangle",cornerRadius:v(t.cornerRadius,6),thickness:v(t.thickness,1),borderWidth:v(t.borderWidth,1)};typeof t.borderColorHex=="string"&&(n.borderColorHex=t.borderColorHex);let i=Re(t.fill);return i!==void 0&&(n.fill=i),Mn(t,n),qe(t,n),{kind:"shape",payload:n}}case"image":{let{colorSlot:n,...i}=$(t,"#FFFFFF"),o={...i,entity:g(t.entity)?ee(t.entity):{entityId:"",displayName:"",domain:""},source:t.source==="entityPicture"?"entityPicture":t.source==="inline"?"inline":"camera",contentMode:t.contentMode==="fit"?"fit":"fill",zoom:v(t.zoom,1),panX:v(t.panX,0),panY:v(t.panY,0),cornerRadius:v(t.cornerRadius,Ai),timestampCorner:Vr.includes(t.timestampCorner)?t.timestampCorner:"topLeading",timestampSize:v(t.timestampSize,ht)},a=A(t.data);a!==void 0&&a!==""&&(o.data=a),t.format==="jpeg"&&(o.format="jpeg"),t.timestamp===!0&&(o.timestamp=!0);let r=Ne(t.timestampX),d=Ne(t.timestampY);return r!==void 0&&d!==void 0&&Number.isFinite(r)&&Number.isFinite(d)&&(o.timestampX=W(r),o.timestampY=W(d)),qe(t,o),{kind:"image",payload:o}}case"tap":{let{colorSlot:n,...i}=$(t,"#FFFFFF"),o={...i,action:g(t.action)?un(t.action):{type:"refresh"}};return typeof t.openPageId=="string"&&(o.openPageId=t.openPageId),typeof t.openPageName=="string"&&(o.openPageName=t.openPageName),typeof t.attachedTo=="string"&&(o.attachedTo=t.attachedTo.toUpperCase()),t.confirm===!0&&(o.confirm=!0),{kind:"tap",payload:o}}case"chartTimes":{let{colorSlot:n,...i}=$(t,"#FFFFFF");return{kind:"chartTimes",payload:{...i,chart:w(t.chart).toUpperCase(),timeLabelCount:we(t.timeLabelCount),labelSize:v(t.labelSize,X),labelColorHex:w(t.labelColorHex,Y),hourCycle:Ct(t.hourCycle),minutes:St(t.minutes),...Er(t)}}}case"imageTime":{let{colorSlot:n,...i}=$(t,"#FFFFFF");return{kind:"imageTime",payload:{...i,image:w(t.image).toUpperCase()}}}case"chartDots":{let{colorSlot:n,...i}=$(t,"#FFFFFF"),o=Pe(t.size);return{kind:"chartDots",payload:{...i,chart:w(t.chart).toUpperCase(),dots:ri(t.dots),...o!==void 0?{size:o}:{},...typeof t.colorHex=="string"?{colorHex:t.colorHex}:{}}}}case"chartGrid":{let{colorSlot:n,...i}=$(t,"#FFFFFF");return{kind:"chartGrid",payload:{...i,chart:w(t.chart).toUpperCase(),lines:si(t.lines),colorHex:ye(t.colorHex),thickness:li(t.thickness)}}}case"list":{let{colorSlot:n,...i}=$(t,"#FFFFFF"),o=(Array.isArray(t.template)?t.template:[]).filter(a=>g(a)&&!Li.includes(String(a.kind))).map(a=>Wi(a));return{kind:"list",payload:{...i,source:Es(t.source),rows:Se(t.rows),direction:t.direction==="across"?"across":"down",columns:ln(t.columns),gap:Mi(t.gap),template:o}}}default:throw new J(`unknown element kind ${String(e.kind)}`)}}function Kn(e){let t=g(e)?e:{},n={};if(g(t.placements))for(let[a,r]of Object.entries(t.placements)){if(!g(r))continue;let d={frame:Bi(r.frame),isHidden:r.isHidden===!0},s=Ne(r.size);s!==void 0&&(d.size=s),n[a.toUpperCase()]=d}let i={placements:n,cornerBodyShape:t.cornerBodyShape==="circle"?"circle":"wedge",borderWidth:v(t.borderWidth,2),rules:Gi(t.rules)};if(g(t.bezelText)&&(i.bezelText=F(t.bezelText)),t.bezelCountdown===!0&&(i.bezelCountdown=!0),g(t.curvedText)&&(i.curvedText=F(t.curvedText)),typeof t.curvedColorHex=="string"&&(i.curvedColorHex=t.curvedColorHex),g(t.parkedCurvedText)&&(i.parkedCurvedText=F(t.parkedCurvedText)),typeof t.parkedCurvedColorHex=="string"&&(i.parkedCurvedColorHex=t.parkedCurvedColorHex),g(t.bezelGauge)){let a=t.bezelGauge,r={value:g(a.value)?F(a.value):S("50"),minValue:v(a.minValue,0),maxValue:v(a.maxValue,100),colorHexes:Array.isArray(a.colorHexes)&&a.colorHexes.length>0?a.colorHexes.filter(d=>typeof d=="string"):["#34C759","#FFCC00","#FF3B30"]};g(a.minLabel)&&(r.minLabel=F(a.minLabel)),g(a.maxLabel)&&(r.maxLabel=F(a.maxLabel)),i.bezelGauge=r}typeof t.backgroundColorHex=="string"&&(i.backgroundColorHex=t.backgroundColorHex);let o=Re(t.backgroundFill);return o!==void 0&&(i.backgroundFill=o),typeof t.borderColorHex=="string"&&(i.borderColorHex=t.borderColorHex),i}function Ls(e){let t={};if(Array.isArray(e))for(let n=0;n+1<e.length;n+=2){let i=e[n];typeof i=="string"&&(t[i]=Kn(e[n+1]))}else if(g(e))for(let[n,i]of Object.entries(e))t[n]=Kn(i);return t}function Ms(e){let t={value:g(e.value)?F(e.value):S("")};if(typeof e.label=="string"&&(t.label=e.label),typeof e.symbol=="string"&&(t.symbol=e.symbol),e.countdown===!0&&(t.countdown=!0),Array.isArray(e.parts)){let n=e.parts.filter(g).map(i=>{let o={id:typeof i.id=="string"&&i.id!==""?i.id.toUpperCase():M(),value:g(i.value)?F(i.value):S("")};return typeof i.symbol=="string"&&i.symbol!==""&&(o.symbol=i.symbol),o});n.length>0&&(t.parts=n)}return t}function Is(e){let t={kind:e.kind==="button"?"button":"toggle",title:g(e.title)?F(e.title):S(""),symbol:w(e.symbol,Ni),coloring:e.coloring==="bands"?"bands":"uniform",bands:Ve(e.bands),action:un(e.action)};return g(e.valueLabel)&&(t.valueLabel=F(e.valueLabel)),g(e.state)&&(t.state=F(e.state)),typeof e.symbolOff=="string"&&(t.symbolOff=e.symbolOff),typeof e.tintColorHex=="string"&&(t.tintColorHex=e.tintColorHex),typeof e.bandAboveColorHex=="string"&&(t.bandAboveColorHex=e.bandAboveColorHex),g(e.status)&&(t.status=F(e.status)),t}function Rt(e){if(!Array.isArray(e))return[];let t=[];for(let n of e){if(typeof n!="string")continue;let i=n.trim().toUpperCase();i===""||t.includes(i)||t.push(i)}return t}function Rs(e){if(!g(e))return;let t={};for(let[n,i]of Object.entries(e)){if(!Array.isArray(i))continue;let o=n.trim().toUpperCase();o===""||o in t||(t[o]=Rt(i))}return Object.keys(t).length>0?t:void 0}function un(e){if(!g(e)||typeof e.type!="string")return{type:"none"};switch(e.type){case"none":case"openApp":case"openPage":case"openRoomPage":case"timerStartPause":case"timerCancel":case"nextPage":case"previousPage":case"playTour":return{type:e.type};case"refresh":return Array.isArray(e.layerIds)?{type:"refresh",layerIds:Rt(e.layerIds)}:{type:"refresh"};case"refreshAll":{let t={type:"refreshAll"};if(e.allPlaced===!0)return t.allPlaced=!0,t;let n=Rt(e.targets);n.length>0&&(t.targets=n);let i=Rs(e.targetLayers);return i!==void 0&&(t.targetLayers=i),t}case"showPage":return{type:"showPage",page:typeof e.page=="number"&&Number.isInteger(e.page)&&e.page>=1?e.page:1};case"toggleEntity":case"runScene":case"runScript":case"addTodo":case"runHTTPAction":case"openEntity":return{type:e.type,...ee(e)};case"callService":{let t={type:"callService",serviceDomain:typeof e.serviceDomain=="string"?e.serviceDomain:"",serviceName:typeof e.serviceName=="string"?e.serviceName:""};return typeof e.serviceDataJSON=="string"&&e.serviceDataJSON.trim()!==""&&(t.serviceDataJSON=e.serviceDataJSON),typeof e.entityId=="string"&&e.entityId!==""&&(t.target=ee(e)),t}default:return{type:"none"}}}function iu(e){if(!g(e))throw new J("config must be an object");for(let d of["id","name","slotIndex","supportedFamilies","perFamily","tapAction"])if(!(d in e))throw new J(`${d} is required`);let t=(Array.isArray(e.values)?e.values:[]).filter(g).map(d=>({id:w(d.id).toUpperCase(),name:w(d.name),value:g(d.value)?F(d.value):S("")})),n=(Array.isArray(e.dataSources)?e.dataSources:[]).filter(g).map(d=>d.kind==="template"?{kind:"template",value:w(d.value)}:d.kind==="entity"?{kind:"entity",...ee(d)}:null).filter(d=>d!==null),i={schemaVersion:v(e.schemaVersion,1),id:w(e.id).toUpperCase(),name:w(e.name,"Custom"),values:t,slotIndex:v(e.slotIndex,0),elements:(Array.isArray(e.elements)?e.elements:[]).map(Hs),supportedFamilies:(Array.isArray(e.supportedFamilies)?e.supportedFamilies:[]).filter(d=>typeof d=="string"),perFamily:Ls(e.perFamily),dataSources:n,tapAction:un(e.tapAction)};g(e.inline)&&(i.inline=Ms(e.inline)),g(e.control)&&(i.control=Is(e.control));let o=Ne(e.refreshMinutes);o!==void 0&&(i.refreshMinutes=o),typeof e.openPageId=="string"&&(i.openPageId=e.openPageId),typeof e.openPageName=="string"&&(i.openPageName=e.openPageName),typeof e.showSuccessFlash=="boolean"&&(i.showSuccessFlash=e.showSuccessFlash),typeof e.successFlashColorHex=="string"&&(i.successFlashColorHex=e.successFlashColorHex),e.httpShowResult===!0&&(i.httpShowResult=!0),e.hidden===!0&&(i.hidden=!0),typeof e.linkId=="string"&&e.linkId!==""&&(i.linkId=e.linkId.toUpperCase()),typeof e.legacyControlEntityId=="string"&&e.legacyControlEntityId!==""&&(i.legacyControlEntityId=e.legacyControlEntityId);let a=ms(e.pages);if(a!==void 0&&(i.pages=a),Array.isArray(e.groups)){let d=e.groups.filter(g).filter(s=>typeof s.id=="string").map(s=>({id:w(s.id).toUpperCase(),name:w(s.name,"Group"),locked:s.locked!==!1,...typeof s.parentId=="string"&&s.parentId!==""?{parentId:s.parentId.toUpperCase()}:{}}));d.length>0&&(i.groups=d)}let r=vt(e.notes);return r!==void 0&&(i.notes=r),il(i,Array.isArray(e.elements)?e.elements:[]),B(i),i}function Ps(e,t){let n=t?.kind;if(!n||n.kind!=="chartStat")return;let i=e.elements.find(o=>o.payload.id===n.layer);return i?.kind==="chart"?i:void 0}function Ui(e,t){return e.elements.filter(n=>n.kind==="text"&&n.payload.value.kind.kind==="chartStat"&&n.payload.value.kind.layer===t)}function ie(e,t,n){ji(e,t,n);let i=gn(e,t.payload.id);if(i){bl(e,n,i.id);return}let o=so(e,[t.payload.id,n]),a=e.groups?.find(r=>r.id===o);a&&(a.locked=!1)}function ji(e,t,n){let i=e.elements.find(o=>o.payload.id===n);i&&(t.payload.page===void 0?delete i.payload.page:i.payload.page=t.payload.page)}var Ki={top:{x:0,y:0},highest:{x:.35,y:0},average:{x:.65,y:0},latest:{x:1,y:0},bottom:{x:0,y:1},lowest:{x:.35,y:1},trend:{x:.85,y:0},delta:{x:.5,y:0},sum:{x:.2,y:0},first:{x:.65,y:1}};function Ji(e,t,n,i){let o=L.rectangular,a=Math.min(1,(i*n*.62+4)/o.width),r=Math.min(1,n*1.3/o.height),d=e.x+t.x*e.width-t.x*a,s=e.y+t.y*e.height-t.y*r;return{x:Math.max(0,Math.min(1-a,d)),y:Math.max(0,Math.min(1-r,s)),width:a,height:r,rotationDegrees:0}}function ou(e,t,n){let i=e.elements.find(h=>h.payload.id===t);if(!i||i.kind!=="chart")return;let o=N("text"),a=n==="latest"?10:8,r={kind:{kind:"chartStat",layer:t,stat:n}};(n==="latest"||n==="delta"||n==="sum")&&(r.format={useEntityUnit:!0}),o.payload.value=r,o.payload.fontSize=a,o.payload.fontWeight="medium",o.payload.colorSlot={baseColorHex:n==="latest"?"#FFFFFF":"#FFFFFF99"};let d=n==="trend"?2:r.format?.useEntityUnit?7:4;o.payload.frame=Ji(i.payload.frame,Ki[n],a,d);let s=e.elements.findIndex(h=>h.payload.id===t);return e.elements.splice(s+1,0,o),ie(e,i,o.payload.id),o.payload.id}var pn={highest:"arrowtriangle.up.fill",lowest:"circle.fill",now:"arrowtriangle.down.fill",first:"circle.fill",latest:"circle.fill",threshold:"circle.fill",zero:"circle.fill"},ze=6,Ns={"\u25B2":"arrowtriangle.up.fill","\u25BC":"arrowtriangle.down.fill","\u25CF":"circle.fill","\u25C6":"diamond.fill"};function qi(e,t){let n=(i,o)=>i!==void 0&&i!==o?i:void 0;return t==="highest"?n(e.payload.highColorHex,xe)??"#FFD60A":t==="lowest"?n(e.payload.lowColorHex,be)??"#FF453A":"#FFFFFF"}function hn(e){e.nowIndex===void 0&&(e.nowIndex={kind:{kind:"time",timeField:"hour"}},e.drawsNowLine=!1)}function ke(e,t){return e.elements.filter(n=>n.payload.chartAnchor?.layer===t)}function Ds(e,t,n,i="above"){let o=e.elements.find(d=>d.payload.id===t);if(!o||o.kind!=="chart")return;n==="now"&&hn(o.payload);let a=N("icon");a.payload.symbol=S(pn[n]),a.payload.size=ze,a.payload.colorSlot={baseColorHex:qi(o,n)},a.payload.frame=Pt(ze),a.payload.chartAnchor={layer:t,at:n,place:i};let r=e.elements.findIndex(d=>d.payload.id===t);return e.elements.splice(r+1,0,a),ie(e,o,a.payload.id),a.payload.id}function au(e,t){let n=e.elements.findIndex(c=>c.payload.id===t),i=e.elements[n];if(!i||i.kind!=="text"||i.payload.chartAnchor===void 0)return;let o=i.payload,a=o.chartAnchor,r=c=>{let l=hi(c);return l===void 0?void 0:Ns[l.trim()]},d=new Set(bo.icon),s=c=>c.flatMap(l=>{if(l.kind==="setText"){let u=l.value===void 0?void 0:r(l.value);return u===void 0?[]:[{kind:"setIcon",value:S(u)}]}return d.has(ci[l.kind])?[l]:[]}),h=o.rules.filter(c=>c.partId===void 0).map(c=>({...c,cases:c.cases.map(l=>({...l,then:s(l.then)})),...c.otherwise!==void 0?{otherwise:s(c.otherwise)}:{}})),p=N("icon");p.payload={...p.payload,id:o.id,colorSlot:o.colorSlot,rules:h,frame:o.frame,isHidden:o.isHidden,...o.groupId!==void 0?{groupId:o.groupId}:{},...o.name!==void 0?{name:o.name}:{},chartAnchor:a,symbol:S(r(o.value)??pn[a.at]),size:o.fontSize},e.elements[n]=p}var zs=2;function ru(e,t){let n=e.elements.findIndex(l=>l.payload.id===t),i=e.elements[n];if(!i||i.kind!=="text"&&i.kind!=="icon"||i.payload.chartAnchor===void 0)return;let o=i.payload,a=i.kind==="text"?i.payload.fontSize:i.payload.size,r=Math.max(12,a*zs),d=new Set(bo.image),s=l=>l.filter(u=>d.has(ci[u.kind])),h=o.rules.filter(l=>l.partId===void 0).map(l=>({...l,cases:l.cases.map(u=>({...u,then:s(u.then)})),...l.otherwise!==void 0?{otherwise:s(l.otherwise)}:{}})),p=(l,u)=>({...l,width:Math.min(1,r/u.width),height:Math.min(1,r/u.height)}),c=N("image");c.payload={...c.payload,id:o.id,rules:h,frame:p(o.frame,L.rectangular),isHidden:o.isHidden,...o.groupId!==void 0?{groupId:o.groupId}:{},...o.name!==void 0?{name:o.name}:{},...o.opacity!==void 0?{opacity:o.opacity}:{},...o.page!==void 0?{page:o.page}:{},chartAnchor:o.chartAnchor,entity:{entityId:"",displayName:"",domain:""},source:"inline",contentMode:"fit",cornerRadius:0},e.elements[n]=c;for(let l of H){let u=e.perFamily[l]?.placements[t];u&&(u.frame=p(u.frame,L[l]))}}function su(e,t){let n=e.elements.findIndex(h=>h.payload.id===t),i=e.elements[n];if(!i||i.kind!=="image"||i.payload.chartAnchor===void 0)return;let o=i.payload,a=o.chartAnchor,r=e.elements.find(h=>h.payload.id===a.layer),d=N("icon");d.payload={...d.payload,id:o.id,rules:o.rules.filter(h=>h.partId===void 0),frame:{...o.frame,...Pt(ze),x:o.frame.x,y:o.frame.y},isHidden:o.isHidden,...o.groupId!==void 0?{groupId:o.groupId}:{},...o.name!==void 0?{name:o.name}:{},...o.opacity!==void 0?{opacity:o.opacity}:{},...o.page!==void 0?{page:o.page}:{},chartAnchor:a,symbol:S(pn[a.at]),size:ze,...r?.kind==="chart"?{colorSlot:{baseColorHex:qi(r,a.at)}}:{}},e.elements[n]=d;let s=Pt(ze);for(let h of H){let p=e.perFamily[h]?.placements[t];if(!p)continue;let c=L[h];p.frame={...p.frame,width:Math.min(1,s.width*L.rectangular.width/c.width),height:Math.min(1,s.height*L.rectangular.height/c.height)}}}function Pt(e){let t=L.rectangular;return{x:0,y:0,width:Math.min(1,e*1.2/t.width),height:Math.min(1,e*1.3/t.height),rotationDegrees:0}}function Qe(e,t,n){let i=e.elements.find(d=>d.payload.id===t);if(!i||i.kind!=="chart")return;let o=i.payload;n==="now"&&hn(o);let a=N("shape");a.payload.kind="line",a.payload.thickness=1,a.payload.borderWidth=0,a.payload.colorSlot={baseColorHex:n==="now"?o.nowColorHex:o.thresholdColorHex},a.payload.frame=Xi(o.frame,n),a.payload.chartAnchor={layer:t,at:n,place:"through"};let r=e.elements.findIndex(d=>d.payload.id===t);return e.elements.splice(r+1,0,a),ie(e,i,a.payload.id),n==="now"?o.drawsNowLine=!1:o.drawsThreshold=!1,a.payload.id}function Xi(e,t){let n=L.rectangular,i=3;return t==="now"?{...e,width:Math.min(e.width,i/n.width),rotationDegrees:0}:{...e,height:Math.min(e.height,i/n.height),rotationDegrees:0}}function $s(e,t){return e.elements.filter(n=>n.kind==="chartTimes"&&n.payload.chart===t)}function Yi(e,t){let n=e.elements.find(r=>r.payload.id===t);if(!n||n.kind!=="chart"&&n.kind!=="timeline")return;let i=n.payload,o=N("chartTimes");o.payload.chart=t,o.payload.timeLabelCount=i.timeLabelCount>0?we(i.timeLabelCount):vi,o.payload.labelSize=i.labelSize,o.payload.labelColorHex=i.labelColorHex,o.payload.hourCycle=i.hourCycle,o.payload.minutes=i.minutes,o.payload.frame=nl(i.frame,i.labelSize,i.labelsAbove);let a=e.elements.findIndex(r=>r.payload.id===t);return e.elements.splice(a+1,0,o),ie(e,n,o.payload.id),i.drawsTimeLabels=!1,o.payload.id}function Os(e,t){return e.elements.filter(n=>n.kind==="imageTime"&&n.payload.image===t)}function Vs(e){let t=Math.min(40,Math.max(4,e));return{w:8*t*.578+t*.89,h:t*1.25}}function Zi(e,t){return Math.max(0,Math.min(e/(8*.578+.89),t/1.25))}var fn="Timestamp",Bs="#0000008C";function et(e,t){let n=e?.kind;return n?.kind==="imageTime"&&(t===void 0||n.layer.toUpperCase()===t.toUpperCase())}function Gs(e,t){return e.elements.filter(n=>n.kind==="text"&&(et(n.payload.value,t)||(n.payload.parts??[]).some(i=>et(i.value,t))))}function Ws(e,t){let n=new Set;for(let i of Os(e,t))n.add(i.payload.id);for(let i of Gs(e,t))for(let o of Qi(e,i))n.add(o);return e.elements.filter(i=>n.has(i.payload.id))}function Qi(e,t){let n=t.payload.groupId;if(n===void 0)return[t.payload.id];let i=ao(e,n);return i.every(a=>a.kind==="shape"||a.kind==="text"&&(et(a.payload.value)||(a.payload.parts??[]).some(r=>et(r.value))))?i.map(a=>a.payload.id):[t.payload.id]}function lu(e,t){let n=e.elements.find(o=>o.payload.id===t);if(!n)return;let i=n.kind==="text"?Qi(e,n):[t];for(let o of i)q(e,o)}function eo(e,t,n){let i=N("shape");i.payload.kind="capsule",i.payload.colorSlot={baseColorHex:Bs},i.payload.borderWidth=0,i.payload.frame={...t};let o=N("text");return o.payload.value={kind:{kind:"imageTime",layer:e},format:{timestamp:"clock",showSeconds:!0,hideDayPeriod:!0}},o.payload.colorSlot={baseColorHex:"#FFFFFF"},o.payload.fontWeight="semibold",o.payload.fontDesign="rounded",o.payload.fontSize=Math.round(Math.max(4,n)*10)/10,o.payload.frame={...t},[i,o]}function Us(e){let t=e.payload.name?.trim();if(t)return t;if(e.kind!=="image")return"Picture";let n=e.payload.entity,i=n.displayName.trim()||n.entityId.trim();return i!==""&&e.payload.source!=="inline"?i:e.payload.source==="camera"?"Camera":"Picture"}function to(e,t){let n=P(e,t.payload.groupId);if(n)return n.id;let i={id:M(),name:Us(t),locked:!1};return e.groups=[...e.groups??[],i],t.payload.groupId=i.id,i.id}function Nt(e,t,n,i=fn,o){if(e.elements.splice(n,0,...t),o!==void 0)for(let a of t)a.payload.groupId=o;return so(e,t.map(a=>a.payload.id),i)}function no(e,t,n,i){let o=to(e,t);return Nt(e,n,e.elements.indexOf(t)+1,i,o)}function js(e){for(let t of[...e.groups??[]]){if(t.parentId!==void 0||t.name!==fn||!t.locked||gl(e,t.id).length>0)continue;let n=ao(e,t.id);if(n.length!==2)continue;let i=n.find(m=>m.kind==="shape"&&m.payload.kind==="capsule"),o=n.find(m=>m.kind==="text"&&m.payload.value.kind.kind==="imageTime");if(!i||!o||o.kind!=="text"||o.payload.value.kind.kind!=="imageTime")continue;let a=o.payload.value.kind.layer.toUpperCase(),r=e.elements.find(m=>m.kind==="image"&&m.payload.id.toUpperCase()===a);if(!r)continue;let d=e.elements.filter(m=>!R(e,m)),s=m=>{let y=d.map((C,_)=>m.has(C.payload.id)?_:-1).filter(C=>C>=0);if(!(y.length===0||y[y.length-1]-y[0]+1!==y.length))return[y[0],y[y.length-1]]},h=V(e,r.payload.groupId),p=h[h.length-1],c=s(p?new Set(Z(e,p.id).map(m=>m.payload.id)):new Set([r.payload.id])),l=s(new Set(n.map(m=>m.payload.id)));if(!c||!l||l[0]!==c[1]+1&&c[0]!==l[1]+1)continue;let u=to(e,r),f=e.elements.filter(m=>!n.includes(m));f.splice(f.indexOf(r)+1,0,...n),e.elements=f,t.parentId=u,B(e),oe(e)}}function Ks(e,t,n=L.rectangular){let i=e.elements.find(m=>m.payload.id===t);if(!i||i.kind!=="image")return;let o=i.payload,a=Vs(o.timestampSize),r=o.frame.x*n.width,d=o.frame.y*n.height,s=o.frame.width*n.width,h=o.frame.height*n.height,p,c;if(Ei(o)){let m=(y,C,_,D)=>D>=_?C+(_-D)/2:Math.min(C+_-D,Math.max(C,y-D/2));p=m(r+o.timestampX*s,r,s,a.w),c=m(d+o.timestampY*h,d,h,a.h)}else p=o.timestampCorner.endsWith("Leading")?r+4:r+s-4-a.w,c=o.timestampCorner.startsWith("top")?d+4:d+h-4-a.h;let l=m=>Math.round(m*1e3)/1e3,u={x:l(p/n.width),y:l(c/n.height),width:l(a.w/n.width),height:l(a.h/n.height),rotationDegrees:0},f=eo(t,u,Zi(a.w,a.h));no(e,i,f);for(let m of f)ji(e,i,m.payload.id);return delete o.timestamp,delete o.timestampX,delete o.timestampY,o.timestampCorner="topLeading",o.timestampSize=ht,f[1].payload.id}function Js(e,t){let n=e.elements.find(m=>m.payload.id===t);if(!n||n.kind!=="imageTime")return;let i=n.payload,o=H.find(m=>e.perFamily[m]?.placements[t]!==void 0),r=(o===void 0?void 0:e.perFamily[o].placements[t])?.frame??i.frame,d=L[o??"rectangular"],s=Zi(r.width*d.width,r.height*d.height),[h,p]=eo(i.image,i.frame,s);for(let m of[h,p])m.payload.isHidden=i.isHidden,i.opacity!==void 0&&(m.payload.opacity=i.opacity),i.page!==void 0&&(m.payload.page=i.page),i.accentGroup==="accent"&&(m.payload.accentGroup="accent");h.payload.rules=structuredClone(i.rules),p.payload.rules=structuredClone(i.rules),i.shadow!==void 0&&(h.payload.shadow=structuredClone(i.shadow));for(let m of H){let y=e.perFamily[m]?.placements[t];if(!y)continue;let C=e.perFamily[m];for(let _ of[h,p])C.placements[_.payload.id]={frame:{...y.frame},isHidden:y.isHidden};delete C.placements[t]}for(let m of e.elements)m.kind==="tap"&&m.payload.attachedTo===t&&(m.payload.attachedTo=p.payload.id);let c=i.groupId,l=e.elements.indexOf(n);e.elements.splice(l,1);let u=i.name!==void 0&&i.name.trim()!==""?i.name:fn,f=e.elements.find(m=>m.kind==="image"&&m.payload.id===i.image);return f?c!==void 0&&f.payload.groupId===c?Nt(e,[h,p],l,u,c):no(e,f,[h,p],u):Nt(e,[h,p],l,u),B(e),Fe(e),p.payload.id}function qs(e,t){return e.elements.filter(n=>n.kind==="chartDots"&&n.payload.chart===t)}function Xs(e,t){return e.elements.filter(n=>n.kind==="chartGrid"&&n.payload.chart===t)}function Ys(e,t){let n=e.elements.find(a=>a.payload.id===t);if(!n||n.kind!=="chart")return;let i=N("chartDots");i.payload.chart=t,i.payload.dots=n.payload.pointDots==="all"?"all":"auto",i.payload.frame={...n.payload.frame};let o=e.elements.findIndex(a=>a.payload.id===t);return e.elements.splice(o+1,0,i),ie(e,n,i.payload.id),i.payload.id}function Zs(e,t){let n=e.elements.find(a=>a.payload.id===t);if(!n||n.kind!=="chart")return;let i=N("chartGrid");i.payload.chart=t,i.payload.frame={...n.payload.frame};let o=e.elements.findIndex(a=>a.payload.id===t);return e.elements.splice(o,0,i),ie(e,n,i.payload.id),i.payload.id}var Qs="#FFFFFF66";function el(e,t){let n=e.elements.find(a=>a.payload.id===t);if(!n||n.kind!=="chart")return;let i=N("shape");i.payload.kind="line",i.payload.thickness=1,i.payload.borderWidth=0,i.payload.colorSlot={baseColorHex:Qs},i.payload.frame=Xi(n.payload.frame,"threshold"),i.payload.chartAnchor={layer:t,at:"zero",place:"through"};let o=e.elements.findIndex(a=>a.payload.id===t);return e.elements.splice(o+1,0,i),ie(e,n,i.payload.id),i.payload.id}function du(e,t,n){let i=e.elements.find(a=>a.payload.id===t);if(!i||i.kind!=="chart")return;let o=i.payload;if(n===void 0){delete o.thresholdValue,delete o.drawsThreshold;for(let a of ke(e,t))a.payload.chartAnchor?.at==="threshold"&&q(e,a.payload.id);return}o.thresholdValue=n,o.drawsThreshold=!1,ke(e,t).some(a=>a.payload.chartAnchor?.at==="threshold")||Qe(e,t,"threshold")}function cu(e,t,n){let i=e.elements.find(a=>a.payload.id===t);if(!i||i.kind!=="chart")return;let o=i.payload;if(!n){delete o.nowIndex,delete o.drawsNowLine;for(let a of ke(e,t))a.payload.chartAnchor?.at==="now"&&q(e,a.payload.id);return}hn(o),o.drawsNowLine=!1,ke(e,t).some(a=>a.payload.chartAnchor?.at==="now")||Qe(e,t,"now")}function uu(e){let t=e.elements.filter(n=>n.kind==="chart"||n.kind==="timeline"||n.kind==="image");for(let n of t){let i=n.payload,o=new Set(e.elements.map(s=>s.payload.id)),a=H.find(s=>e.perFamily[s]?.placements[i.id]!==void 0),r=i.frame,d=a===void 0?void 0:e.perFamily[a].placements[i.id];if(d&&(i.frame={...d.frame}),n.kind==="chart"&&tl(e,n.payload),n.kind==="timeline"&&n.payload.drawsTimeLabels!==!1&&n.payload.timeLabelCount>0&&Yi(e,i.id),n.kind==="image"&&n.payload.timestamp===!0&&Ks(e,i.id,L[a??"rectangular"]),i.frame=r,!(a===void 0||d===void 0))for(let s of e.elements)o.has(s.payload.id)||(e.perFamily[a].placements[s.payload.id]={frame:{...s.payload.frame},isHidden:d.isHidden},s.payload.isHidden=!0)}for(let n of e.elements.filter(i=>i.kind==="imageTime"))Js(e,n.payload.id);js(e)}function tl(e,t){{if(t.highlight!==void 0&&t.highlight!=="none"){let o=Lt(t),a=[];(t.highlight==="highest"||t.highlight==="both")&&a.push(["highest",o.high]),(t.highlight==="lowest"||t.highlight==="both")&&a.push(["lowest",o.low]);for(let[r,d]of a){let s=Ds(e,t.id,r),h=e.elements.find(p=>p.payload.id===s);h?.kind==="icon"&&d!=="none"&&(h.payload.symbol=S(d==="triangle"?"arrowtriangle.up.fill":"circle.fill"))}ur(t,{high:"none",low:"none"}),t.highlight="none"}t.thresholdValue!==void 0&&t.drawsThreshold!==!1&&Qe(e,t.id,"threshold"),t.nowIndex!==void 0&&t.drawsNowLine!==!1&&Qe(e,t.id,"now"),t.drawsTimeLabels!==!1&&vr(t)&&t.timeLabelCount>0&&Yi(e,t.id);let n=At(t.pointDots);if(n!=="none"){let o=Ys(e,t.id),a=e.elements.find(r=>r.payload.id===o);if(a?.kind==="chartDots"){a.payload.dots=n;let r=Pe(t.pointDotSize);r!==void 0&&(a.payload.size=r),typeof t.pointDotColorHex=="string"&&(a.payload.colorHex=t.pointDotColorHex)}}let i=Et(t.gridLines);if(i>0){let o=Zs(e,t.id),a=e.elements.find(r=>r.payload.id===o);a?.kind==="chartGrid"&&(a.payload.lines=i,a.payload.colorHex=ye(t.gridColorHex))}if(t.zeroLine===!0){let o=el(e,t.id),a=e.elements.find(r=>r.payload.id===o);a?.kind==="shape"&&(a.payload.colorSlot={baseColorHex:ye(t.gridColorHex)})}delete t.pointDots,delete t.pointDotSize,delete t.pointDotColorHex,delete t.gridLines,delete t.gridColorHex,delete t.zeroLine}}function nl(e,t,n){let i=L.rectangular,o=Math.max(Mr,Math.min(Ir,t)),a=Math.min(1,o*1.2/i.height),r=Math.min(1,Math.max(0,e.width)),d=n?e.y-a:e.y+e.height;return{x:Math.max(0,Math.min(1-r,e.x)),y:Math.max(0,Math.min(1-a,d)),width:r,height:a,rotationDegrees:0}}function il(e,t){for(let n of t){if(!g(n)||n.kind!=="chart"||!g(n.payload))continue;let i=n.payload,o=w(i.id).toUpperCase(),a=e.elements.find(l=>l.payload.id===o);if(!a||a.kind!=="chart")continue;let r=w(i.scaleLabelColorHex,"#FFFFFF99"),d=l=>{let u=g(l)?l:{};return{fontSize:v(u.fontSize,8),colorHex:w(u.colorHex,r),pillColorHex:typeof u.pillColorHex=="string"?u.pillColorHex:void 0}},s=[],h=A(i.scaleLabels);(h==="top"||h==="range")&&s.push(["top",d(i.topLabelStyle)]),h==="range"&&s.push(["bottom",d(i.bottomLabelStyle)]);let p=A(i.latestLabel);if((p==="corner"||p==="end")&&s.push(["latest",d(i.latestLabelStyle)]),s.length===0)continue;let c=e.elements.findIndex(l=>l.payload.id===o)+1;for(let[l,u]of s){let f=Ji(a.payload.frame,Ki[l],u.fontSize,l==="latest"?5:4),m=[];if(u.pillColorHex!==void 0){let C=N("shape");C.payload.kind="capsule",C.payload.colorSlot={baseColorHex:u.pillColorHex},C.payload.frame={...f},m.push(C)}let y=N("text");y.payload.value={kind:{kind:"chartStat",layer:o,stat:l}},y.payload.fontSize=u.fontSize,y.payload.fontWeight="medium",y.payload.colorSlot={baseColorHex:u.colorHex},y.payload.frame=f,m.push(y),e.elements.splice(c,0,...m),c+=m.length;for(let C of m)ie(e,a,C.payload.id)}}}function b(e){return Number.isNaN(e)?"nan":e===1/0?"+inf":e===-1/0?"-inf":e}function O(e){let t={entityId:e.entityId,displayName:e.displayName,domain:e.domain};return e.iconName!==void 0&&(t.iconName=e.iconName),t}function ol(e){let t={};return e.decimals!==void 0&&(t.decimals=b(e.decimals)),e.multiply!==void 0&&(t.multiply=b(e.multiply)),e.offset!==void 0&&(t.offset=b(e.offset)),e.prefix&&(t.prefix=e.prefix),e.suffix&&(t.suffix=e.suffix),e.useEntityUnit&&(t.useEntityUnit=!0),e.relativeTime&&(t.relativeTime=!0),e.duration&&(t.duration=!0),e.timestamp!==void 0&&(t.timestamp=e.timestamp),e.hideMinutes&&(t.hideMinutes=!0),e.hideDayPeriod&&(t.hideDayPeriod=!0),e.showSeconds&&(t.showSeconds=!0),e.textCase!==void 0&&(t.textCase=e.textCase),t}function io(e){let t=e.scope.kind==="entities"?{kind:"entities",entities:e.scope.entities.map(O)}:{kind:"filter",domains:e.scope.domains,areaIds:e.scope.areaIds,labelIds:e.scope.labelIds,floorIds:e.scope.floorIds},n={function:e.function,scope:t};return e.stateFilter&&(n.stateFilter=e.stateFilter.kind==="equals"||e.stateFilter.kind==="notEquals"?{kind:e.stateFilter.kind,value:e.stateFilter.value}:{kind:e.stateFilter.kind}),e.attribute!==void 0&&(n.attribute=e.attribute),n}function al(e){switch(e.kind){case"named":return e.id.trim()==="";case"chartStat":case"listStat":case"imageTime":return e.layer.trim()==="";default:return!1}}function rl(e){if(al(e))return{kind:"literal",value:""};switch(e.kind){case"literal":return{kind:"literal",value:e.value};case"entityState":return{kind:"entityState",...O(e)};case"entityAttribute":return{kind:"entityAttribute",...O(e),attribute:e.attribute};case"entityAge":return{kind:"entityAge",...O(e)};case"aggregate":return{kind:"aggregate",aggregate:io(e.aggregate)};case"time":return{kind:"time",timeField:e.timeField};case"dataAge":return{kind:"dataAge"};case"jinja":return{kind:"jinja",value:e.value};case"named":return{kind:"named",id:e.id};case"chartStat":return{kind:"chartStat",layer:e.layer,stat:e.stat};case"item":return{kind:"item",field:e.field};case"listStat":return{kind:"listStat",layer:e.layer,stat:e.stat};case"imageTime":return{kind:"imageTime",layer:e.layer}}}function E(e){let t={kind:rl(e.kind)};return ve(e.format)||(t.format=ol(e.format)),t}function U(e){return{x:b(e.x),y:b(e.y),width:b(e.width),height:b(e.height),rotationDegrees:b(e.rotationDegrees)}}function sl(e){let t={kind:e.kind};switch(e.kind){case"equals":case"notEquals":case"greaterThan":case"greaterOrEqual":case"lessThan":case"lessOrEqual":case"contains":case"startsWith":case"endsWith":t.value=E(e.value??S(""));break;case"between":case"timeBetween":t.value=E(e.value??S("")),t.upper=E(e.upper??S(""));break;case"matchesRegex":t.pattern=e.pattern??"";break;case"isOneOf":t.options=e.options??[];break;default:break}return t}function Jn(e){let t={kind:e.kind};switch(e.kind){case"setColor":case"setText":case"setIcon":case"setGaugeValue":case"setBorderColor":case"setBackgroundColor":t.value=E(e.value??S("")),e.kind==="setIcon"&&e.path&&(t.path=e.path);break;case"setOpacity":case"setFontSize":case"setRotation":case"setGaugeMin":case"setGaugeMax":case"setBorderWidth":t.number=b(e.number??0);break;case"setFontWeight":t.weight=e.weight??"regular";break;case"setFontDesign":t.design=e.design??"default";break;case"setFontWidth":t.width=e.width??"standard";break;case"setItalic":t.italic=e.italic!==!1;break;default:break}return t}function j(e){return e.map(t=>{let n={id:t.id,cases:t.cases.map(i=>({id:i.id,when:{join:i.when.join,tests:i.when.tests.map(o=>({id:o.id,value:E(o.value),comparison:sl(o.comparison)}))},then:i.then.map(Jn)}))};return t.otherwise&&(n.otherwise=t.otherwise.map(Jn)),t.partId!==void 0&&(n.partId=t.partId),n})}function ll(e){let t={id:e.id,value:E(e.value)};e.icon!==void 0&&(t.icon=E(e.icon));let n=Object.keys(e.iconPaths??{}).sort();return n.length>0&&(t.iconPaths=Object.fromEntries(n.map(i=>[i,e.iconPaths[i]]))),e.colorHex!==void 0&&(t.colorHex=e.colorHex),e.fontWeight!==void 0&&(t.fontWeight=e.fontWeight),e.fontSize!==void 0&&(t.fontSize=b(e.fontSize)),e.fontDesign!==void 0&&(t.fontDesign=e.fontDesign),e.fontWidth!==void 0&&(t.fontWidth=e.fontWidth),e.italic!==void 0&&(t.italic=e.italic),e.tracking!==void 0&&e.tracking!==0&&(t.tracking=b(e.tracking)),e.coloring!==void 0&&e.coloring!=="uniform"&&(t.coloring=e.coloring),e.bands!==void 0&&e.bands.length>0&&(t.bands=e.bands.map(De)),e.bandAboveColorHex!==void 0&&e.bandAboveColorHex!==G&&(t.bandAboveColorHex=e.bandAboveColorHex),t}function dl(e){let t=oo(e);return e.payload.page!==void 0&&(t.payload.page=e.payload.page),t}function oo(e){let t=cl(e);return e.payload.groupId!==void 0&&(t.payload.groupId=e.payload.groupId),e.payload.name!==void 0&&(t.payload.name=e.payload.name),e.payload.accentGroup==="accent"&&(t.payload.accentGroup="accent"),t}function cl(e){let t=n=>{let i={id:n.id,colorSlot:{baseColorHex:n.colorSlot.baseColorHex},rules:j(n.rules),frame:U(n.frame),isHidden:n.isHidden};return n.opacity!==void 0&&n.opacity!==1&&(i.opacity=b(n.opacity)),n.shadow!==void 0&&(i.shadow={colorHex:n.shadow.colorHex,radius:b(n.shadow.radius),dx:b(n.shadow.dx),dy:b(n.shadow.dy)}),i};switch(e.kind){case"text":{let n={...t(e.payload),value:E(e.payload.value),fontSize:b(e.payload.fontSize),fontWeight:e.payload.fontWeight};e.payload.countdown===!0&&(n.countdown=!0),e.payload.monospacedDigits===!0&&(n.monospacedDigits=!0),e.payload.lineLimit!==void 0&&e.payload.lineLimit>1&&(n.lineLimit=e.payload.lineLimit),e.payload.fontDesign!==void 0&&e.payload.fontDesign!=="default"&&(n.fontDesign=e.payload.fontDesign),e.payload.fontWidth!==void 0&&e.payload.fontWidth!=="standard"&&(n.fontWidth=e.payload.fontWidth),e.payload.italic===!0&&(n.italic=!0),e.payload.minimumScale!==void 0&&e.payload.minimumScale!==Oe&&(n.minimumScale=b(e.payload.minimumScale)),e.payload.alignment!==void 0&&e.payload.alignment!=="center"&&(n.alignment=e.payload.alignment);let i=e.payload;return i.coloring!==void 0&&i.coloring!=="uniform"&&(n.coloring=i.coloring),i.bands!==void 0&&i.bands.length>0&&(n.bands=i.bands.map(De)),i.bandAboveColorHex!==void 0&&i.bandAboveColorHex!==G&&(n.bandAboveColorHex=i.bandAboveColorHex),i.highlight!==void 0&&i.highlight!=="none"&&(n.highlight=i.highlight),i.highColorHex!==void 0&&i.highColorHex!==xe&&(n.highColorHex=i.highColorHex),i.lowColorHex!==void 0&&i.lowColorHex!==be&&(n.lowColorHex=i.lowColorHex),i.parts!==void 0&&i.parts.length>0&&(n.parts=i.parts.map(ll),pi(i)&&(n.value=E(fi(i.parts)))),i.arc!==void 0&&(n.arc=Ka(i.arc)),Xe(i,n),{kind:"text",payload:n}}case"icon":{let n={...t(e.payload),symbol:E(e.payload.symbol)};e.payload.path!==void 0&&e.payload.path!==""&&(n.path=e.payload.path);let i=Jt(e.payload.viewBox);return i!==void 0&&(n.viewBox=i),n.size=b(e.payload.size),In(e.payload,n),Xe(e.payload,n),{kind:"icon",payload:n}}case"gauge":{let n=e.payload,i={...t(n),value:E(n.value),minValue:b(n.minValue),maxValue:b(n.maxValue),style:n.style,lineWidth:b(n.lineWidth),trackColorHex:n.trackColorHex};return n.coloring!=="uniform"&&(i.coloring=n.coloring),n.bands.length>0&&(i.bands=n.bands.map(De)),n.bandAboveColorHex!==G&&(i.bandAboveColorHex=n.bandAboveColorHex),n.thresholdValue!==void 0&&(i.thresholdValue=b(n.thresholdValue)),n.thresholdColorHex!==qt&&(i.thresholdColorHex=n.thresholdColorHex),n.total!==void 0&&(i.total=E(n.total)),n.minSource!==void 0&&(i.minSource=E(n.minSource)),n.maxSource!==void 0&&(i.maxSource=E(n.maxSource)),n.fill!==void 0&&(i.fill=Ye(n.fill)),n.ticks!==void 0&&!mi(n.ticks)&&(i.ticks=sr(n.ticks)),n.labels!==void 0&&!gi(n.labels)&&(i.labels=dr(n.labels)),{kind:"gauge",payload:i}}case"chart":{let n=e.payload,i={...t(n),value:E(n.value),historyMinutes:Math.max(0,Math.round(n.historyMinutes)),historyPoints:Math.round(n.historyPoints),style:n.style,limit:Math.max(0,Math.round(n.limit)),takeFromEnd:n.takeFromEnd,scale:n.scale,minValue:b(n.minValue),maxValue:b(n.maxValue),baseline:n.baseline,barGap:b(n.barGap),lineWidth:b(n.lineWidth),highlight:n.highlight,highColorHex:n.highColorHex,lowColorHex:n.lowColorHex,marker:yi(Lt(n)),coloring:n.coloring,bands:n.bands.map(De),bandAboveColorHex:n.bandAboveColorHex,fillBands:n.fillBands};n.source!==Bt&&(i.source=n.source),n.statPeriod!==Gt&&(i.statPeriod=n.statPeriod),n.statType!==Wt&&(i.statType=n.statType),n.thresholdValue!==void 0&&(i.thresholdValue=b(n.thresholdValue)),n.thresholdColorHex!==Xt&&(i.thresholdColorHex=n.thresholdColorHex),n.nowIndex!==void 0&&(i.nowIndex=E(n.nowIndex)),n.nowColorHex!==Yt&&(i.nowColorHex=n.nowColorHex),n.drawsThreshold===!1&&(i.drawsThreshold=!1),n.drawsNowLine===!1&&(i.drawsNowLine=!1),n.drawsTimeLabels===!1&&(i.drawsTimeLabels=!1),n.scaleFrom!==void 0&&(i.scaleFrom=n.scaleFrom),n.labelSize!==X&&(i.labelSize=b(n.labelSize)),n.labelColorHex!==Y&&(i.labelColorHex=n.labelColorHex),n.labelsAbove&&(i.labelsAbove=!0),n.timeLabelCount!==ce&&(i.timeLabelCount=we(n.timeLabelCount)),n.hourCycle!==ue&&(i.hourCycle=n.hourCycle),n.minutes!==pe&&(i.minutes=n.minutes);let o=Lt(n);xi(o)||(i.highMarker=o.high,i.lowMarker=o.low);let a=n.curve??"straight";a!=="straight"&&(i.curve=a);let r=Tt(n.fillStyle);r!=="flat"&&(i.fillStyle=r),n.fillColorHex!==void 0&&(i.fillColorHex=n.fillColorHex),n.areaFill!==void 0&&(i.areaFill=Ye(n.areaFill));let d=Ft(n.barRadius);d!==Vt&&(i.barRadius=b(d));let s=Ht(n.barCorners);s!=="all"&&(i.barCorners=s);let h=_t(n.smoothing);return h!==void 0&&(i.smoothing=h),n.gaps===!0&&(i.gaps=!0),n.barBorderWidth!==void 0&&n.barBorderWidth!==0&&(i.barBorderWidth=b(n.barBorderWidth)),n.barBorderColorHex!==void 0&&(i.barBorderColorHex=n.barBorderColorHex),n.bandAboveFillColorHex!==void 0&&(i.bandAboveFillColorHex=n.bandAboveFillColorHex),n.bandAboveBorderColorHex!==void 0&&(i.bandAboveBorderColorHex=n.bandAboveBorderColorHex),n.barBorderOpenBase===!0&&(i.barBorderOpenBase=!0),{kind:"chart",payload:i}}case"timeline":{let n=e.payload,i={id:n.id,rules:j(n.rules),frame:U(n.frame),isHidden:n.isHidden,value:E(n.value)},o=pt(n);return n.aggregate!==void 0&&o.length>0&&(i.aggregate={entities:o,...n.aggregate.combine!==ct?{combine:n.aggregate.combine}:{}}),n.historyMinutes!==on&&(i.historyMinutes=Math.max(1,Math.round(n.historyMinutes))),n.bands.length>0&&(i.bands=n.bands.map(a=>({id:a.id,match:a.match,colorHex:a.colorHex}))),n.otherColorHex!==ut&&(i.otherColorHex=n.otherColorHex),n.gap!==0&&(i.gap=b(n.gap)),n.cornerRadius!==wi&&(i.cornerRadius=b(n.cornerRadius)),n.labelSize!==X&&(i.labelSize=b(n.labelSize)),n.labelColorHex!==Y&&(i.labelColorHex=n.labelColorHex),n.labelsAbove&&(i.labelsAbove=!0),n.timeLabelCount!==ce&&(i.timeLabelCount=Math.max(0,Math.min(ki,Math.round(n.timeLabelCount)))),n.hourCycle!==ue&&(i.hourCycle=n.hourCycle),n.minutes!==pe&&(i.minutes=n.minutes),n.drawsTimeLabels===!1&&(i.drawsTimeLabels=!1),{kind:"timeline",payload:i}}case"shape":{let n={...t(e.payload),kind:e.payload.kind,cornerRadius:b(e.payload.cornerRadius),borderWidth:b(e.payload.borderWidth)};return e.payload.borderColorHex!==void 0&&(n.borderColorHex=e.payload.borderColorHex),e.payload.thickness!==1&&(n.thickness=b(e.payload.thickness)),e.payload.fill!==void 0&&(n.fill=Ye(e.payload.fill)),In(e.payload,n),Xe(e.payload,n),{kind:"shape",payload:n}}case"image":{let n=e.payload,i={id:n.id};(n.source!=="inline"||n.entity.entityId!=="")&&(i.entity=O(n.entity)),i.rules=j(n.rules),i.frame=U(n.frame),i.isHidden=n.isHidden,n.source!=="camera"&&(i.source=n.source),n.data!==void 0&&n.data!==""&&(i.data=n.data),n.format==="jpeg"&&(i.format="jpeg"),n.timestamp===!0&&(i.timestamp=!0),n.contentMode!=="fill"&&(i.contentMode=n.contentMode),n.zoom!==1&&(i.zoom=b(n.zoom)),n.panX!==0&&(i.panX=b(n.panX)),n.panY!==0&&(i.panY=b(n.panY)),n.cornerRadius!==Ai&&(i.cornerRadius=b(n.cornerRadius));let o=Ei(n),a=o?Gr(n.timestampX,n.timestampY):n.timestampCorner;return a!=="topLeading"&&(i.timestampCorner=a),n.timestampSize!==ht&&(i.timestampSize=b(n.timestampSize)),o&&(i.timestampX=b(n.timestampX),i.timestampY=b(n.timestampY)),Xe(n,i),{kind:"image",payload:i}}case"tap":{let n=e.payload,i={id:n.id,action:mn(n.action)};return n.openPageId!==void 0&&(i.openPageId=n.openPageId),n.openPageName!==void 0&&(i.openPageName=n.openPageName),n.attachedTo!==void 0&&(i.attachedTo=n.attachedTo),n.confirm===!0&&(i.confirm=!0),i.rules=j(n.rules),i.frame=U(n.frame),i.isHidden=n.isHidden,n.opacity!==void 0&&n.opacity!==1&&(i.opacity=b(n.opacity)),n.shadow!==void 0&&(i.shadow={colorHex:n.shadow.colorHex,radius:b(n.shadow.radius),dx:b(n.shadow.dx),dy:b(n.shadow.dy)}),{kind:"tap",payload:i}}case"chartTimes":{let n=e.payload,i={id:n.id,rules:j(n.rules),frame:U(n.frame),isHidden:n.isHidden,chart:n.chart};return n.labelSize!==X&&(i.labelSize=b(n.labelSize)),n.labelColorHex!==Y&&(i.labelColorHex=n.labelColorHex),n.timeLabelCount!==ce&&(i.timeLabelCount=we(n.timeLabelCount)),n.hourCycle!==ue&&(i.hourCycle=n.hourCycle),n.minutes!==pe&&(i.minutes=n.minutes),n.fontWeight!==void 0&&n.fontWeight!=="regular"&&(i.fontWeight=n.fontWeight),n.fontDesign!==void 0&&n.fontDesign!=="rounded"&&(i.fontDesign=n.fontDesign),n.fontWidth!==void 0&&n.fontWidth!=="standard"&&(i.fontWidth=n.fontWidth),n.italic===!0&&(i.italic=!0),n.monospacedDigits===!0&&(i.monospacedDigits=!0),{kind:"chartTimes",payload:i}}case"imageTime":{let n=e.payload,i={id:n.id,rules:j(n.rules),frame:U(n.frame),isHidden:n.isHidden};return n.image!==""&&(i.image=n.image),{kind:"imageTime",payload:i}}case"chartDots":{let n=e.payload,i={id:n.id,rules:j(n.rules),frame:U(n.frame),isHidden:n.isHidden,chart:n.chart};ri(n.dots)!=="auto"&&(i.dots="all");let o=Pe(n.size);return o!==void 0&&(i.size=b(o)),n.colorHex!==void 0&&(i.colorHex=n.colorHex),{kind:"chartDots",payload:i}}case"chartGrid":{let n=e.payload,i={id:n.id,rules:j(n.rules),frame:U(n.frame),isHidden:n.isHidden,chart:n.chart},o=si(n.lines);o!==Ot&&(i.lines=o);let a=ye(n.colorHex);Ce(a,at)||(i.colorHex=a);let r=li(n.thickness);return r!==$t&&(i.thickness=b(r)),{kind:"chartGrid",payload:i}}case"list":{let n=e.payload,i={id:n.id,rules:j(n.rules),frame:U(n.frame),isHidden:n.isHidden};n.opacity!==void 0&&n.opacity!==1&&(i.opacity=b(n.opacity)),n.shadow!==void 0&&(i.shadow={colorHex:n.shadow.colorHex,radius:b(n.shadow.radius),dx:b(n.shadow.dx),dy:b(n.shadow.dy)}),i.source=ul(n.source);let o=Se(n.rows);o!==an&&(i.rows=o),n.direction==="across"&&(i.direction="across");let a=ln(n.columns);a!==rn&&(i.columns=a);let r=Mi(n.gap);return r!==sn&&(i.gap=b(r)),n.template.length>0&&(i.template=n.template.map(oo)),{kind:"list",payload:i}}}}function ul(e){switch(e.kind){case"entities":{let t={kind:"entities",scope:io({function:"count",scope:e.scope}).scope},n=(e.deviceClass??"").trim();return n!==""&&(t.deviceClass=n),e.stateFilter&&(t.stateFilter=e.stateFilter.kind==="equals"||e.stateFilter.kind==="notEquals"?{kind:e.stateFilter.kind,value:e.stateFilter.value}:{kind:e.stateFilter.kind}),e.sort!=="name"&&(t.sort=e.sort),e.descending&&(t.descending=!0),e.attributes.length>0&&(t.attributes=[...e.attributes]),t}case"attribute":return{kind:"attribute",...O(e),attribute:e.attribute};case"template":return{kind:"template",value:e.value};case"calendar":{let t={kind:"calendar",entities:e.entities.map(O)},n=Te(e.hours);return n!==_i&&(t.hours=n),t}case"todo":{let t={kind:"todo",entities:e.entities.map(O)};return e.status!=="open"&&(t.status=e.status),e.sort!=="list"&&(t.sort=e.sort),t}case"forecast":{let t={kind:"forecast",...O(e)};return e.type!=="hourly"&&(t.type=e.type),t}}}function pl(e){let t={},n=Object.keys(e.placements);if(n.length>0){let i={};for(let o of n){let a=e.placements[o],r={frame:U(a.frame)};a.isHidden&&(r.isHidden=!0),a.size!==void 0&&(r.size=b(a.size)),i[o]=r}t.placements=i}if(e.bezelText&&(t.bezelText=E(e.bezelText)),e.bezelCountdown===!0&&(t.bezelCountdown=!0),e.curvedText&&(t.curvedText=E(e.curvedText)),e.curvedColorHex!==void 0&&(t.curvedColorHex=e.curvedColorHex),e.parkedCurvedText&&(t.parkedCurvedText=E(e.parkedCurvedText)),e.parkedCurvedColorHex!==void 0&&(t.parkedCurvedColorHex=e.parkedCurvedColorHex),e.bezelGauge){let i=e.bezelGauge,o={value:E(i.value),minValue:b(i.minValue),maxValue:b(i.maxValue),colorHexes:i.colorHexes};i.minLabel&&(o.minLabel=E(i.minLabel)),i.maxLabel&&(o.maxLabel=E(i.maxLabel)),t.bezelGauge=o}return e.backgroundColorHex!==void 0&&(t.backgroundColorHex=e.backgroundColorHex),e.backgroundFill!==void 0&&(t.backgroundFill=Ye(e.backgroundFill)),t.cornerBodyShape=e.cornerBodyShape,e.borderColorHex!==void 0&&(t.borderColorHex=e.borderColorHex),t.borderWidth=b(e.borderWidth),e.rules.length>0&&(t.rules=j(e.rules)),t}function mn(e){if(e.type==="callService"){let t={type:e.type,serviceDomain:e.serviceDomain,serviceName:e.serviceName};return e.serviceDataJSON!==void 0&&e.serviceDataJSON.trim()!==""&&(t.serviceDataJSON=e.serviceDataJSON),e.target!==void 0&&e.target.entityId!==""&&Object.assign(t,O(e.target)),t}if(e.type==="refreshAll"){let t={type:e.type};if(e.allPlaced===!0)return t.allPlaced=!0,t;e.targets!==void 0&&e.targets.length>0&&(t.targets=[...e.targets]);let n=Object.entries(e.targetLayers??{});if(n.length>0){let i={};for(let[o,a]of n)i[o]=[...a];t.targetLayers=i}return t}if(e.type==="refresh"){let t={type:e.type};return e.layerIds!==void 0&&(t.layerIds=[...e.layerIds]),t}return e.type==="showPage"?{type:e.type,page:e.page}:"entityId"in e?{type:e.type,...O(e)}:{type:e.type}}function hl(e){if(e.kind==="template")return{kind:"template",value:e.value};if(e.kind==="entity")return{kind:"entity",...O(e)};let t={kind:"list",source:e.source};return e.entities!==void 0&&(t.entities=[...e.entities]),e.entity_id!==void 0&&(t.entity_id=e.entity_id),e.hours!==void 0&&(t.hours=e.hours),e.status!==void 0&&(t.status=e.status),e.sort!==void 0&&(t.sort=e.sort),e.type!==void 0&&(t.type=e.type),t.limit=e.limit,t}function fl(e){let t={};return e.label!==void 0&&(t.label=e.label),t.value=E(e.value),e.symbol!==void 0&&(t.symbol=e.symbol),e.countdown&&(t.countdown=!0),e.parts!==void 0&&e.parts.length>0&&(t.parts=e.parts.map(n=>{let i={id:n.id,value:E(n.value)};return n.symbol!==void 0&&(i.symbol=n.symbol),i})),t}function ml(e){let t={kind:e.kind,title:E(e.title)};return e.valueLabel!==void 0&&(t.valueLabel=E(e.valueLabel)),e.state!==void 0&&(t.state=E(e.state)),t.symbol=e.symbol,e.symbolOff!==void 0&&(t.symbolOff=e.symbolOff),e.tintColorHex!==void 0&&(t.tintColorHex=e.tintColorHex),e.coloring!=="uniform"&&(t.coloring=e.coloring),e.bands.length>0&&(t.bands=e.bands.map(De)),e.bandAboveColorHex!==void 0&&(t.bandAboveColorHex=e.bandAboveColorHex),e.status!==void 0&&(t.status=E(e.status)),t.action=mn(e.action),t}function pu(e){let t=[];for(let a of H){let r=e.perFamily[a];r&&t.push(a,pl(r))}let n={schemaVersion:zt(e),id:e.id,name:e.name,values:e.values.map(a=>({id:a.id,name:a.name,value:E(a.value)})),slotIndex:e.slotIndex,elements:e.elements.map(dl),supportedFamilies:e.supportedFamilies,perFamily:t,dataSources:e.dataSources.map(hl),tapAction:mn(e.tapAction)};e.inline!==void 0&&(n.inline=fl(e.inline)),e.refreshMinutes!==void 0&&(n.refreshMinutes=e.refreshMinutes),e.openPageId!==void 0&&(n.openPageId=e.openPageId),e.openPageName!==void 0&&(n.openPageName=e.openPageName),e.showSuccessFlash!==void 0&&(n.showSuccessFlash=e.showSuccessFlash),e.successFlashColorHex!==void 0&&(n.successFlashColorHex=e.successFlashColorHex),e.httpShowResult===!0&&(n.httpShowResult=!0),e.groups!==void 0&&e.groups.length>0&&(n.groups=e.groups.map(a=>({id:a.id,name:a.name,locked:a.locked,...a.parentId!==void 0?{parentId:a.parentId}:{}})));let i=vt(e.notes);i!==void 0&&(n.notes=i),e.hidden===!0&&(n.hidden=!0),e.linkId!==void 0&&(n.linkId=e.linkId);let o=gs(e.pages===void 0?void 0:{...e.pages,mode:dn(e)});return o!==void 0&&(n.pages=o),e.control!==void 0&&(n.control=ml(e.control)),e.legacyControlEntityId!==void 0&&e.legacyControlEntityId!==""&&(n.legacyControlEntityId=e.legacyControlEntityId),n}function hu(e){return e.tapAction.type==="runHTTPAction"||e.elements.some(t=>t.kind==="tap"&&t.payload.action.type==="runHTTPAction")}function fu(e){return g(e)&&e.hidden===!0}function mu(e,t){let n={...e};return t?n.hidden=!0:delete n.hidden,n}function P(e,t){return t===void 0?void 0:e.groups?.find(n=>n.id===t)}function gn(e,t){let n=e.elements.find(i=>i.payload.id===t);return P(e,n?.payload.groupId)}function V(e,t){let n=[],i=new Set,o=P(e,t);for(;o&&!i.has(o.id);)n.push(o),i.add(o.id),o=P(e,o.parentId);return n}function gu(e,t){return V(e,t).slice(1)}function yn(e,t){let n=new Set([t]),i=!0;for(;i;){i=!1;for(let o of e.groups??[])o.parentId!==void 0&&n.has(o.parentId)&&!n.has(o.id)&&(n.add(o.id),i=!0)}return n}function gl(e,t){return(e.groups??[]).filter(n=>n.parentId===t)}function yu(e,t,n){return V(e,t.payload.groupId).some(i=>i.id===n)}function ao(e,t){return e.elements.filter(n=>n.payload.groupId===t&&!R(e,n))}function Z(e,t){let n=yn(e,t);return e.elements.filter(i=>i.payload.groupId!==void 0&&n.has(i.payload.groupId)&&!R(e,i))}function xn(e,t){let n=V(e,t);for(let i=n.length-1;i>=0;i--)if(n[i].locked)return n[i]}function xu(e,t){return xn(e,gn(e,t)?.id)}function bu(e,t){return xn(e,t)??P(e,t)}function wu(e,t){let n=new Set;for(let i of t){let o=gn(e,i),a=o===void 0?void 0:xn(e,o.id);if(a)for(let r of Z(e,a.id))n.add(r.payload.id);else n.add(i)}return e.elements.filter(i=>n.has(i.payload.id)&&i.kind!=="chartDots"&&i.kind!=="chartGrid"&&i.payload.chartAnchor===void 0).map(i=>i.payload.id)}function ro(e){let t=e.groups??[],n=new Map(t.map(i=>[i.id,i]));for(let i of t){if(i.parentId===void 0)continue;if(i.parentId===i.id||!n.has(i.parentId)){delete i.parentId;continue}let o=new Set,a=n.get(i.parentId);for(;a!==void 0;){if(a.id===i.id){delete i.parentId;break}if(o.has(a.id))break;o.add(a.id),a=a.parentId===void 0?void 0:n.get(a.parentId)}}}function B(e){let t=new Set((e.groups??[]).map(o=>o.id));for(let o of e.elements)o.payload.groupId!==void 0&&!t.has(o.payload.groupId)&&delete o.payload.groupId;ro(e);let n=new Set;for(let o of e.elements)for(let a of V(e,o.payload.groupId))n.add(a.id);let i=(e.groups??[]).filter(o=>n.has(o.id));i.length===0?delete e.groups:e.groups=i}function oe(e){if(!e.groups?.length)return;ro(e);let t=e.elements.filter(p=>!R(e,p)),n=e.elements.filter(p=>R(e,p)),i=new Map;t.forEach((p,c)=>{for(let l of V(e,p.payload.groupId))i.set(l.id,Math.max(i.get(l.id)??-1,c))});let o=new Map,a=(p,c)=>{let l=o.get(p);l?l.push(c):o.set(p,[c])};t.forEach((p,c)=>a(P(e,p.payload.groupId)?.id,{at:c,el:p}));for(let p of e.groups){let c=i.get(p.id);c!==void 0&&a(P(e,p.parentId)?.id,{at:c,group:p})}let r=[],d=new Set,s=new Set,h=p=>{let c=(o.get(p)??[]).sort((l,u)=>l.at-u.at);for(let l of c)"el"in l?(r.push(l.el),d.add(l.el)):s.has(l.group.id)||(s.add(l.group.id),h(l.group.id))};h(void 0);for(let p of t)d.has(p)||r.push(p);e.elements=[...r,...n],Fe(e)}function yl(e){let t=new Set((e.groups??[]).map(i=>i.name.trim())),n=1;for(;t.has(`Group ${n}`);)n++;return`Group ${n}`}function so(e,t,n=yl(e)){let i=e.elements.filter(p=>t.includes(p.payload.id)&&!R(e,p));if(i.length<2)return;let o=i.map(p=>V(e,p.payload.groupId)),a=o[0].find(p=>o.every(c=>c.includes(p))),r=new Set(i.map(p=>p.payload.id)),d=new Set,s=[];i.forEach((p,c)=>{let l=o[c],u=a===void 0?l:l.slice(0,l.indexOf(a)),f;for(let m=u.length-1;m>=0;m--)if(Z(e,u[m].id).every(y=>r.has(y.payload.id))){f=u[m];break}f?d.add(f):s.push(p)});let h={id:M(),name:n,locked:!0,...a!==void 0?{parentId:a.id}:{}};e.groups=[...e.groups??[],h];for(let p of d)p.parentId=h.id;for(let p of s)p.payload.groupId=h.id;return B(e),oe(e),h.id}function xl(e,t){let i=P(e,t)?.parentId;for(let o of e.elements)o.payload.groupId===t&&(i===void 0?delete o.payload.groupId:o.payload.groupId=i);for(let o of e.groups??[])o.parentId===t&&(i===void 0?delete o.parentId:o.parentId=i);e.groups&&(e.groups=e.groups.filter(o=>o.id!==t)),B(e)}function bl(e,t,n){let i=e.elements.find(o=>o.payload.id===t);!i||R(e,i)||(n===void 0?delete i.payload.groupId:i.payload.groupId=n,B(e),oe(e))}function vu(e,t,n){let i=P(e,t);return!i||n!==void 0&&(!P(e,n)||yn(e,t).has(n))?!1:(n===void 0?delete i.parentId:i.parentId=n,B(e),oe(e),!0)}function qn(e,t){return P(e,t)?new Set(Z(e,t).map(n=>n.payload.id)):new Set([t])}function tt(e,t,n,i){let o=e.filter(d=>t.has(d.payload.id)),a=e.filter(d=>!t.has(d.payload.id)),r=a.map((d,s)=>n.has(d.payload.id)?s:-1).filter(d=>d>=0);return o.length===0||r.length===0?e:(a.splice(i?r[r.length-1]+1:r[0],0,...o),a)}function ku(e,t,n,i,o){if(t===n)return!1;let a=P(e,t);if(o!==void 0&&!P(e,o))return!1;if(a){let p=yn(e,t);if(o!==void 0&&p.has(o)||P(e,n)&&p.has(n))return!1}let r=qn(e,t),d=qn(e,n);for(let p of r)d.delete(p);let s=e.elements.filter(p=>!R(e,p)),h=e.elements.filter(p=>R(e,p));if(!s.some(p=>r.has(p.payload.id))||!s.some(p=>d.has(p.payload.id)))return!1;if(e.elements=[...tt(s,r,d,i),...h],a)o===void 0?delete a.parentId:a.parentId=o;else{let p=e.elements.find(c=>c.payload.id===t);o===void 0?delete p.payload.groupId:p.payload.groupId=o}return B(e),oe(e),!0}function Cu(e,t,n,i=()=>!0){let o=e.elements.filter(u=>!R(e,u)),a=e.elements.filter(u=>R(e,u)),r=o.findIndex(u=>u.payload.id===t);if(r<0)return;let d=r+n;for(;d>=0&&d<o.length&&!i(o[d]);)d+=n;if(d<0||d>=o.length)return;let s=o[r],h=o[d],p=P(e,s.payload.groupId),c=V(e,h.payload.groupId),l=o;if(p!==void 0&&!c.includes(p)){let u=new Set(Z(e,p.id).map(f=>f.payload.id));u.delete(t),u.size>0&&(l=tt(o,new Set([t]),u,n===1)),p.parentId===void 0?delete s.payload.groupId:s.payload.groupId=p.parentId}else if(c[0]!==p){let u=p===void 0?c.length:c.indexOf(p);s.payload.groupId=c[u-1].id}else l=[...o],l.splice(r,1),l.splice(d,0,s);e.elements=[...l,...a],B(e),oe(e)}function Su(e,t,n,i=()=>!0){let o=P(e,t);if(!o)return;let a=e.elements.filter(f=>!R(e,f)),r=e.elements.filter(f=>R(e,f)),d=new Set(Z(e,t).map(f=>f.payload.id)),s=a.map((f,m)=>d.has(f.payload.id)?m:-1).filter(f=>f>=0);if(s.length===0)return;let h=n===1?s[s.length-1]+1:s[0]-1;for(;h>=0&&h<a.length&&!i(a[h]);)h+=n;if(h<0||h>=a.length)return;let p=a[h],c=P(e,o.parentId),l=V(e,p.payload.groupId),u;if(c!==void 0&&!l.includes(c)){let f=new Set(Z(e,c.id).map(m=>m.payload.id));for(let m of d)f.delete(m);u=tt(a,d,f,n===1),c.parentId===void 0?delete o.parentId:o.parentId=c.parentId}else{let f=c===void 0?l.length:l.indexOf(c),m=f>0?l[f-1]:void 0,y=m?new Set(Z(e,m.id).map(C=>C.payload.id)):new Set([p.payload.id]);u=tt(a,d,y,n===1)}e.elements=[...u,...r],B(e),oe(e)}var k={config:["schemaVersion","id","name","values","slotIndex","elements","supportedFamilies","perFamily","inline","dataSources","refreshMinutes","tapAction","openPageId","openPageName","showSuccessFlash","successFlashColorHex","httpShowResult","groups","notes","hidden","linkId","control","legacyControlEntityId","pages"],group:["id","name","locked","parentId"],pages:["count","mode","dwell"],inline:["label","value","symbol","countdown","parts"],inlinePart:["id","value","symbol"],control:["kind","title","valueLabel","state","symbol","symbolOff","tintColorHex","coloring","bands","bandAboveColorHex","status","action"],named:["id","name","value"],value:["kind","format"],format:["decimals","multiply","offset","prefix","suffix","useEntityUnit","relativeTime","duration","timestamp","hideMinutes","hideDayPeriod","showSeconds","textCase"],entityRef:["entityId","displayName","domain","iconName"],aggregate:["function","scope","stateFilter","attribute"],scope:["kind","entities","domains","areaIds","labelIds","floorIds"],stateFilter:["kind","value"],frame:["x","y","width","height","rotationDegrees"],chartAnchor:["layer","at","place","dx","dy"],fill:["kind","stops","angle"],fillStop:["at","colorHex"],level:["value","minValue","maxValue","minSource","maxSource","direction","trackColorHex"],gaugeTicks:["count","length","colorHex","majorEvery"],gaugeLabels:["show","size","colorHex"],arc:["radius","angle","sweep","spacing","flip"],elementEnvelope:["kind","payload"],elementBase:["id","colorSlot","rules","frame","isHidden","opacity","shadow","groupId","name","accentGroup"],elementPage:["page"],shadow:["colorHex","radius","dx","dy"],text:["value","fontSize","fontWeight","countdown","monospacedDigits","lineLimit","fontDesign","fontWidth","italic","minimumScale","alignment","coloring","bands","bandAboveColorHex","highlight","highColorHex","lowColorHex","parts","arc","chartAnchor"],textPart:["id","value","icon","iconPaths","colorHex","fontWeight","fontSize","fontDesign","fontWidth","italic","tracking","coloring","bands","bandAboveColorHex"],icon:["symbol","path","viewBox","size","level","chartAnchor"],gauge:["value","minValue","maxValue","style","lineWidth","trackColorHex","coloring","bands","bandAboveColorHex","thresholdValue","thresholdColorHex","total","minSource","maxSource","fill","ticks","labels"],chart:["value","historyMinutes","historyPoints","source","statPeriod","statType","style","limit","takeFromEnd","scale","minValue","maxValue","baseline","barGap","lineWidth","highlight","highColorHex","lowColorHex","marker","coloring","bands","bandAboveColorHex","fillBands","thresholdValue","thresholdColorHex","nowIndex","nowColorHex","scaleFrom","drawsThreshold","drawsNowLine","drawsTimeLabels","timeLabelCount","labelSize","labelColorHex","labelsAbove","hourCycle","minutes","highMarker","lowMarker","curve","fillStyle","fillColorHex","areaFill","barRadius","barCorners","smoothing","gaps","barBorderWidth","barBorderColorHex","bandAboveFillColorHex","bandAboveBorderColorHex","barBorderOpenBase","pointDots","pointDotSize","pointDotColorHex","gridLines","gridColorHex","zeroLine","bandLowColorHex","bandHighColorHex","bandLowerBound","bandUpperBound","scaleLabels","scaleLabelPlacement","latestLabel","topLabelStyle","bottomLabelStyle","latestLabelStyle","latestLabelFollowsBand","scaleLabelColorHex"],timeline:["value","aggregate","historyMinutes","bands","otherColorHex","gap","cornerRadius","timeLabels","labelSize","labelColorHex","labelsAbove","timeLabelCount","hourCycle","minutes","drawsTimeLabels"],timelineAggregate:["entities","combine"],shape:["kind","cornerRadius","thickness","borderColorHex","borderWidth","fill","level","chartAnchor"],image:["entity","source","data","format","timestamp","contentMode","zoom","panX","panY","cornerRadius","timestampCorner","timestampSize","timestampStyle","timestampX","timestampY","chartAnchor"],tap:["action","openPageId","openPageName","attachedTo","grow","confirm"],chartTimes:["chart","timeLabelCount","labelSize","labelColorHex","hourCycle","minutes","fontWeight","fontDesign","fontWidth","italic","monospacedDigits"],chartDots:["chart","dots","size","colorHex"],chartGrid:["chart","lines","colorHex","thickness"],imageTime:["image","size"],list:["source","rows","direction","columns","gap","template"],colorSlot:["baseColorHex"],rule:["id","cases","otherwise","partId"],case:["id","when","then"],condition:["join","tests"],test:["id","value","comparison"],comparison:["kind","value","upper","pattern","options"],styleChange:["kind","value","number","weight","design","width","italic","path"],layout:["placements","bezelText","bezelCountdown","curvedText","curvedColorHex","parkedCurvedText","parkedCurvedColorHex","bezelGauge","backgroundColorHex","backgroundFill","cornerBodyShape","borderColorHex","borderWidth","rules"],bezelGauge:["value","minValue","maxValue","colorHexes","minLabel","maxLabel"],placement:["frame","isHidden","size"],tapAction:["type","entityId","displayName","domain","iconName","serviceDomain","serviceName","serviceDataJSON","targets","allPlaced","layerIds","targetLayers","page"]},Xn={literal:["kind","value"],entityState:["kind",...k.entityRef],entityAttribute:["kind",...k.entityRef,"attribute"],entityAge:["kind",...k.entityRef],aggregate:["kind","aggregate"],time:["kind","timeField"],dataAge:["kind"],jinja:["kind","value"],named:["kind","id"],chartStat:["kind","layer","stat"],item:["kind","field"],listStat:["kind","layer","stat"],imageTime:["kind","layer"]},wl={entities:["kind","scope","deviceClass","stateFilter","sort","descending","attributes"],attribute:["kind",...k.entityRef,"attribute"],template:["kind","value"],calendar:["kind","entities","hours"],todo:["kind","entities","status","sort"],forecast:["kind",...k.entityRef,"type"]};function Tu(e){let t=[],n=(c,l,u)=>{if(g(c))for(let f of Object.keys(c))l.includes(f)||t.push(`${u}.${f}`)},i=(c,l)=>{if(!g(c))return;let u=typeof c.kind=="string"?c.kind:"";n(c,Xn[u]??["kind"],l),u==="aggregate"&&g(c.aggregate)&&(n(c.aggregate,k.aggregate,`${l}.aggregate`),n(c.aggregate.scope,k.scope,`${l}.aggregate.scope`),g(c.aggregate.scope)&&Array.isArray(c.aggregate.scope.entities)&&c.aggregate.scope.entities.forEach((f,m)=>n(f,k.entityRef,`${l}.aggregate.scope.entities[${m}]`)),n(c.aggregate.stateFilter,k.stateFilter,`${l}.aggregate.stateFilter`))},o=(c,l)=>{if(g(c)){if(g(c.kind))n(c,k.value,l),i(c.kind,`${l}.kind`);else{let u=typeof c.kind=="string"?c.kind:"";n(c,[...Xn[u]??["kind"],"format"],l),u==="aggregate"&&i(c,l)}n(c.format,k.format,`${l}.format`)}},a=(c,l)=>{g(c)&&(n(c,k.fill,l),Array.isArray(c.stops)&&c.stops.forEach((u,f)=>n(u,k.fillStop,`${l}.stops[${f}]`)))},r=(c,l)=>{Array.isArray(c)&&c.forEach((u,f)=>{n(u,k.styleChange,`${l}[${f}]`),g(u)&&o(u.value,`${l}[${f}].value`)})},d=(c,l)=>{Array.isArray(c)&&c.forEach((u,f)=>{let m=`${l}[${f}]`;n(u,k.rule,m),g(u)&&(Array.isArray(u.cases)&&u.cases.forEach((y,C)=>{let _=`${m}.cases[${C}]`;n(y,k.case,_),g(y)&&(n(y.when,k.condition,`${_}.when`),g(y.when)&&Array.isArray(y.when.tests)&&y.when.tests.forEach((D,ea)=>{let He=`${_}.when.tests[${ea}]`;n(D,k.test,He),g(D)&&(o(D.value,`${He}.value`),n(D.comparison,k.comparison,`${He}.comparison`),g(D.comparison)&&(o(D.comparison.value,`${He}.comparison.value`),o(D.comparison.upper,`${He}.comparison.upper`)))}),r(y.then,`${_}.then`))}),r(u.otherwise,`${m}.otherwise`))})};if(!g(e))return t;n(e,k.config,"$"),Array.isArray(e.groups)&&e.groups.forEach((c,l)=>n(c,k.group,`$.groups[${l}]`)),Array.isArray(e.values)&&e.values.forEach((c,l)=>{n(c,k.named,`$.values[${l}]`),g(c)&&o(c.value,`$.values[${l}].value`)});let s=(c,l)=>{if(!g(c))return;let u=typeof c.kind=="string"?c.kind:"";n(c,wl[u]??["kind"],l),u==="entities"&&(n(c.scope,k.scope,`${l}.scope`),g(c.scope)&&Array.isArray(c.scope.entities)&&c.scope.entities.forEach((f,m)=>n(f,k.entityRef,`${l}.scope.entities[${m}]`)),n(c.stateFilter,k.stateFilter,`${l}.stateFilter`)),(u==="calendar"||u==="todo")&&Array.isArray(c.entities)&&c.entities.forEach((f,m)=>n(f,k.entityRef,`${l}.entities[${m}]`))},h=(c,l,u=!0)=>{if(n(c,k.elementEnvelope,l),!g(c)||!g(c.payload))return;let f=typeof c.kind=="string"?c.kind:"",m=k[f]??[];n(c.payload,[...k.elementBase,...u?k.elementPage:[],...m],`${l}.payload`),n(c.payload.colorSlot,k.colorSlot,`${l}.payload.colorSlot`),n(c.payload.frame,k.frame,`${l}.payload.frame`),"chartAnchor"in c.payload&&n(c.payload.chartAnchor,k.chartAnchor,`${l}.payload.chartAnchor`),"shadow"in c.payload&&n(c.payload.shadow,k.shadow,`${l}.payload.shadow`);for(let y of["fill","areaFill"])y in c.payload&&a(c.payload[y],`${l}.payload.${y}`);if("ticks"in c.payload&&n(c.payload.ticks,k.gaugeTicks,`${l}.payload.ticks`),"labels"in c.payload&&n(c.payload.labels,k.gaugeLabels,`${l}.payload.labels`),g(c.payload.level)){let y=`${l}.payload.level`;n(c.payload.level,k.level,y);for(let C of["value","minSource","maxSource"])C in c.payload.level&&o(c.payload.level[C],`${y}.${C}`)}d(c.payload.rules,`${l}.payload.rules`);for(let y of["value","symbol","nowIndex","total","minSource","maxSource"])y in c.payload&&o(c.payload[y],`${l}.payload.${y}`);if(f==="text"&&"arc"in c.payload&&n(c.payload.arc,k.arc,`${l}.payload.arc`),f==="timeline"&&"aggregate"in c.payload&&n(c.payload.aggregate,k.timelineAggregate,`${l}.payload.aggregate`),f==="text"&&Array.isArray(c.payload.parts)&&c.payload.parts.forEach((y,C)=>{n(y,k.textPart,`${l}.payload.parts[${C}]`),g(y)&&o(y.value,`${l}.payload.parts[${C}].value`),g(y)&&"icon"in y&&o(y.icon,`${l}.payload.parts[${C}].icon`)}),f==="image"&&n(c.payload.entity,k.entityRef,`${l}.payload.entity`),f==="tap"&&n(c.payload.action,k.tapAction,`${l}.payload.action`),f==="list"){s(c.payload.source,`${l}.payload.source`);let y=Array.isArray(c.payload.template)?c.payload.template:[];y.length>es&&t.push(`${l}.payload.template.length`),y.forEach((C,_)=>{let D=`${l}.payload.template[${_}]`;g(C)&&Li.includes(String(C.kind))?t.push(`${D}.kind`):h(C,D,!1)})}};Array.isArray(e.elements)&&e.elements.forEach((c,l)=>h(c,`$.elements[${l}]`));let p=[];if(Array.isArray(e.perFamily))for(let c=0;c+1<e.perFamily.length;c+=2)p.push([String(e.perFamily[c]),e.perFamily[c+1]]);else g(e.perFamily)&&p.push(...Object.entries(e.perFamily));for(let[c,l]of p){let u=`$.perFamily.${c}`;if(n(l,k.layout,u),!!g(l)){if(g(l.placements))for(let[f,m]of Object.entries(l.placements))n(m,k.placement,`${u}.placements.${f}`),g(m)&&n(m.frame,k.frame,`${u}.placements.${f}.frame`);if(o(l.bezelText,`${u}.bezelText`),o(l.curvedText,`${u}.curvedText`),o(l.parkedCurvedText,`${u}.parkedCurvedText`),"backgroundFill"in l&&a(l.backgroundFill,`${u}.backgroundFill`),g(l.bezelGauge)){let f=`${u}.bezelGauge`;n(l.bezelGauge,k.bezelGauge,f),o(l.bezelGauge.value,`${f}.value`),o(l.bezelGauge.minLabel,`${f}.minLabel`),o(l.bezelGauge.maxLabel,`${f}.maxLabel`)}d(l.rules,`${u}.rules`)}}if(g(e.inline)&&(n(e.inline,k.inline,"$.inline"),o(e.inline.value,"$.inline.value"),Array.isArray(e.inline.parts)&&e.inline.parts.forEach((c,l)=>{n(c,k.inlinePart,`$.inline.parts[${l}]`),g(c)&&o(c.value,`$.inline.parts[${l}].value`)})),g(e.pages)&&n(e.pages,k.pages,"$.pages"),g(e.control)){n(e.control,k.control,"$.control");for(let c of["title","valueLabel","state","status"])c in e.control&&o(e.control[c],`$.control.${c}`);n(e.control.action,k.tapAction,"$.control.action")}return n(e.tapAction,k.tapAction,"$.tapAction"),t}function M(){let e=globalThis.crypto;if(e&&"randomUUID"in e)return e.randomUUID().toUpperCase();let t=()=>Math.floor(Math.random()*65536).toString(16).padStart(4,"0"),n=(8+Math.floor(Math.random()*4)).toString(16)+t().slice(1);return`${t()}${t()}-${t()}-4${t().slice(1)}-${n}-${t()}${t()}${t()}`.toUpperCase()}function gt(){return{placements:{},cornerBodyShape:"circle",borderWidth:2,rules:[]}}function lo(){return S("Text")}function Au(e){return e?.curvedText!==void 0?"curved":"canvas"}function Eu(e,t){t==="curved"?(e.curvedText===void 0&&(e.curvedText=e.parkedCurvedText??lo(),e.parkedCurvedColorHex!==void 0&&(e.curvedColorHex=e.parkedCurvedColorHex)),delete e.parkedCurvedText,delete e.parkedCurvedColorHex):e.curvedText!==void 0&&(e.parkedCurvedText=e.curvedText,e.curvedColorHex!==void 0?e.parkedCurvedColorHex=e.curvedColorHex:delete e.parkedCurvedColorHex,delete e.curvedText,delete e.curvedColorHex)}function Fu(e){return e!==void 0&&(e.curvedText!==void 0||e.bezelText!==void 0||e.bezelGauge!==void 0)}function vl(){return{value:S("50"),minValue:0,maxValue:100,colorHexes:["#34C759","#FFCC00","#FF3B30"]}}function co(e,t,n="rectangular"){let i=kl(e,t,n===null?[]:[n]),o=i.perFamily.corner;return o&&(o.curvedText=lo(),o.bezelGauge=vl(),i.schemaVersion=zt(i)),i}function kl(e,t,n){let i={};for(let a of H)n.includes(a)&&(i[a]=gt());let o={schemaVersion:4,id:M(),name:e,values:[],slotIndex:t,elements:[],supportedFamilies:Ie.filter(a=>n.includes(a)),perFamily:i,dataSources:[],refreshMinutes:0,tapAction:{type:"refresh"}};return n.includes("inline")&&(o.inline={value:S("Text")}),o.schemaVersion=zt(o),o}function Cl(e){let t=hs(e.tapAction.type)?structuredClone(e.tapAction):{type:"toggleEntity",entityId:"",displayName:"",domain:""};return{kind:"toggle",title:S(e.name.trim()||"Control"),symbol:Ni,coloring:"uniform",bands:[],action:t}}function Hu(e){return e.control===void 0}function Sl(e){return e.control!==void 0&&e.supportedFamilies.length===0}function Tl(e,t){if(!t){if(Sl(e))return;delete e.control;return}e.control===void 0&&(e.control=Cl(e))}function _u(e,t,n){let i=co(e,t,n??null);return Tl(i,!0),i}function N(e){let t=n=>({id:M(),colorSlot:{baseColorHex:n},rules:[],frame:{...di},isHidden:!1});switch(e){case"text":return{kind:e,payload:{...t("#FFFFFF"),value:S("Text"),fontSize:14,fontWeight:"regular"}};case"icon":return{kind:e,payload:{...t("#FFFFFF"),symbol:S("lightbulb"),size:14}};case"gauge":return{kind:e,payload:{...t("#FFFFFF"),value:S("50"),minValue:0,maxValue:100,style:"arc",lineWidth:4,trackColorHex:"#FFFFFF40",coloring:"uniform",bands:[],bandAboveColorHex:G,thresholdColorHex:qt}};case"chart":return{kind:e,payload:{...t("#FFFFFF"),value:S("13,14,16,17,19,22,24,28,30"),historyMinutes:gr,historyPoints:24,source:Bt,statPeriod:Gt,statType:Wt,style:"bars",curve:"smooth",fillStyle:"fade",limit:0,takeFromEnd:!1,scale:"auto",minValue:0,maxValue:100,baseline:"lowest",barGap:1.5,lineWidth:2,highlight:"none",highColorHex:xe,lowColorHex:be,marker:"none",coloring:"uniform",bands:[],bandAboveColorHex:G,fillBands:!1,thresholdColorHex:Xt,nowColorHex:Yt,timeLabelCount:ce,labelSize:X,labelColorHex:Y,labelsAbove:!1,hourCycle:ue,minutes:pe}};case"timeline":{let{colorSlot:n,...i}=t("#FFFFFF");return{kind:e,payload:{...i,value:S(""),historyMinutes:Lr,bands:[],otherColorHex:Hr,gap:0,cornerRadius:_r,timeLabelCount:vi,labelSize:X,labelColorHex:Y,labelsAbove:!1,hourCycle:ue,minutes:pe}}}case"shape":return{kind:e,payload:{...t("#FFFFFF33"),kind:"roundedRectangle",cornerRadius:6,thickness:1,borderWidth:1}};case"image":{let{colorSlot:n,...i}=t("#FFFFFF");return{kind:e,payload:{...i,entity:{entityId:"",displayName:"",domain:"camera"},source:"camera",contentMode:"fill",zoom:1,panX:0,panY:0,cornerRadius:Or,timestampCorner:"topLeading",timestampSize:ht}}}case"tap":{let{colorSlot:n,...i}=t("#FFFFFF");return{kind:e,payload:{...i,action:{type:"refresh"}}}}case"chartTimes":{let{colorSlot:n,...i}=t("#FFFFFF");return{kind:e,payload:{...i,chart:"",timeLabelCount:ce,labelSize:X,labelColorHex:Y,hourCycle:ue,minutes:pe}}}case"imageTime":{let{colorSlot:n,...i}=t("#FFFFFF");return{kind:e,payload:{...i,image:""}}}case"chartDots":{let{colorSlot:n,...i}=t("#FFFFFF");return{kind:e,payload:{...i,chart:"",dots:"auto"}}}case"chartGrid":{let{colorSlot:n,...i}=t("#FFFFFF");return{kind:e,payload:{...i,chart:"",lines:Ot,colorHex:at,thickness:$t}}}case"list":{let{colorSlot:n,...i}=t("#FFFFFF");return{kind:e,payload:{...i,source:{kind:"entities",scope:{kind:"filter",domains:[],areaIds:[],labelIds:[],floorIds:[]},sort:"name",descending:!1,attributes:[]},rows:an,direction:"down",columns:rn,gap:sn,template:[]}}}}}function S(e){return{kind:{kind:"literal",value:e}}}function uo(e){switch(e.kind){case"text":return e.payload.fontSize;case"icon":return e.payload.size;case"gauge":return e.payload.lineWidth;case"chart":return e.payload.lineWidth;case"timeline":return;case"shape":return;case"image":return;case"tap":return;case"chartTimes":return;case"chartDots":return;case"chartGrid":return;case"imageTime":return;case"list":return}}var Yn=["circular","corner"],Zn=Math.SQRT1_2;function Al(e){return e==="text"||e==="icon"?4:.5}function po(e,t,n,i){let o=structuredClone(e),a=L[t],r=L[n];if(t===n||!a||!r)return o;let d=Yn.includes(t),s=Yn.includes(n),h=d===s?1:s?Zn:1/Zn,p=Math.min(r.width/a.width,r.height/a.height)*h;if(h!==1){let c=o.frame,l=c.x+c.width/2,u=c.y+c.height/2;o.frame={...c,width:c.width*h,height:c.height*h,x:.5+(l-.5)*h-c.width*h/2,y:.5+(u-.5)*h-c.height*h/2}}return o.size!==void 0&&(o.size=Math.max(Al(i),Math.round(o.size*p*10)/10)),o}function El(e,t){if(!t)return e;let n={...e.payload,frame:t.frame,isHidden:t.isHidden};return t.size!==void 0&&(e.kind==="text"?n.fontSize=t.size:e.kind==="icon"?n.size=t.size:(e.kind==="gauge"||e.kind==="chart")&&(n.lineWidth=t.size)),{kind:e.kind,payload:n}}function Lu(e,t){let n=e.perFamily[t];return!n||Object.keys(n.placements).length===0?e.elements:e.elements.map(i=>El(i,n.placements[i.payload.id]))}function Ee(e){switch(e.kind){case"text":return e.payload.value;case"icon":return e.payload.symbol;case"gauge":return e.payload.value;case"chart":return e.payload.value;case"timeline":return e.payload.value;case"shape":return;case"image":return e.payload.source==="inline"?void 0:{kind:{kind:"entityState",...e.payload.entity}};case"tap":return;case"chartTimes":return;case"chartDots":return;case"chartGrid":return;case"imageTime":return;case"list":return}}function Be(e){let t=[],n=i=>{for(let o of i)o.value&&t.push(o.value)};for(let i of e){for(let o of i.cases){for(let a of o.when.tests)t.push(a.value),a.comparison.value&&t.push(a.comparison.value),a.comparison.upper&&t.push(a.comparison.upper);n(o.then)}i.otherwise&&n(i.otherwise)}return t}var Fl=["light","switch","fan","input_boolean","cover","lock","media_player","siren","humidifier","valve","automation","group"];function nt(e,t){let n,i=t;for(let o=0;i!==void 0&&o<4;o++){let a=i.kind;if(a.kind==="chartStat"){i=Ps(e,i)?.payload.value;continue}if("entityId"in a){if(a.entityId==="")return;let r={entityId:a.entityId,displayName:a.displayName,domain:a.domain};return n===void 0?{ref:r}:{ref:r,namedId:n}}if(a.kind!=="named")return;n=a.id.toUpperCase(),i=e.values.find(r=>r.id.toUpperCase()===n)?.value}}function Hl(e,t){return nt(e,Ee(t))?.ref}function _l(e,t){let n=Hl(e,t),i=n&&(n.domain||n.entityId.split(".")[0])||"";return n&&Fl.includes(i)?{type:"toggleEntity",...n,domain:i}:{type:"refresh"}}function Qn(e,t,n){if(Fi(t)||n.width<=0||n.height<=0)return{...e};let i=t,o=e.x-i.left/n.width,a=e.x+e.width+i.right/n.width,r=e.y-i.top/n.height,d=e.y+e.height+i.bottom/n.height;return a<o&&(o=a=(o+a)/2),d<r&&(r=d=(r+d)/2),o=W(o),a=W(a),r=W(r),d=W(d),{...e,x:o,y:r,width:Math.max(0,a-o),height:Math.max(0,d-r)}}function ho(e,t,n){let i=o=>Math.round(o*100)/100||0;return{left:i((e.x-t.x)*n.width),right:i((t.x+t.width-e.x-e.width)*n.width),top:i((e.y-t.y)*n.height),bottom:i((t.y+t.height-e.y-e.height)*n.height)}}function Mu(e,t,n,i){let o=e.elements.find(l=>l.payload.id===t);if(!o||o.kind!=="tap"||o.payload.attachedTo===void 0)return;let a=e.elements.find(l=>l.payload.id===o.payload.attachedTo);if(!a)return;let r=e.perFamily[n]?.placements[a.payload.id]?.frame??a.payload.frame,d=W(i.x),s=W(i.y),h=W(i.x+i.width),p=W(i.y+i.height),c={...i,x:d,y:s,width:Math.max(0,h-d),height:Math.max(0,p-s)};o.payload.outset=ho(r,c,L[n])}function Iu(e,t,n,i){let o=e.elements.find(s=>s.payload.id===t);if(!o)return;let a=e.perFamily[n];if(!a)return;let r=a.placements[t]?.frame??o.payload.frame,d=i??L[n];return{width:r.width*d.width,height:r.height*d.height}}function fe(e,t){return e.elements.filter(n=>n.kind==="tap"&&n.payload.attachedTo===t)}function R(e,t){return t.kind!=="tap"||t.payload.attachedTo===void 0?!1:e.elements.some(n=>n.payload.id===t.payload.attachedTo&&n.kind!=="tap")}function Ll(e,t){for(let n of e.elements)if(n.kind==="list"&&n.payload.template.some(i=>i.payload.id===t))return n}function Ru(e,t){let n=e.elements.find(i=>i.payload.id===t);if(!n)return Ll(e,t)?.payload.id;if(n.kind==="tap"&&n.payload.attachedTo!==void 0){let i=e.elements.find(o=>o.payload.id===n.payload.attachedTo);if(i)return i.payload.id}return n.payload.id}function Fe(e){let t=new Map(e.elements.map(o=>[o.payload.id,o])),n=new Map;for(let o of e.elements){if(o.kind!=="tap")continue;let a=o.payload.attachedTo;if(a===void 0)continue;let r=t.get(a);if(!r||r.kind==="tap"||a===o.payload.id){delete o.payload.attachedTo;continue}let d=n.get(a);d?d.push(o):n.set(a,[o])}if(n.size===0)return;for(let[o,a]of n){let r=t.get(o);for(let d of a){let s=d.payload;s.outset===void 0&&(s.outset=ho(r.payload.frame,s.frame,L.rectangular));let h=s.outset,p=!Fi(h);d.payload.frame=Qn(r.payload.frame,h,L.rectangular),d.payload.isHidden=r.payload.isHidden,r.payload.page===void 0?delete d.payload.page:d.payload.page=r.payload.page;let c=Dl(e,o);for(let l of H){let u=e.perFamily[l];if(!u)continue;let f=L[l],m=u.placements[o];l!==c||!m?delete u.placements[d.payload.id]:p?u.placements[d.payload.id]={frame:Qn(m.frame,h,f),isHidden:m.isHidden}:u.placements[d.payload.id]={frame:{...m.frame},isHidden:m.isHidden}}}}let i=[];for(let o of e.elements){if(o.kind==="tap"&&o.payload.attachedTo!==void 0)continue;i.push(o);let a=n.get(o.payload.id);a&&i.push(...a)}e.elements=i}function Pu(e,t,n){let i=e.elements.find(d=>d.payload.id===t);if(!i||i.kind==="tap")return;let o=fe(e,t)[0];if(o)return o.payload;let a=N("tap"),r=a.payload;return r.attachedTo=t,r.outset={...Wr},r.action=n??_l(e,i),e.elements.push(a),Fe(e),r}function Ml(e,t){let n=fe(e,t).map(i=>i.payload.id);if(n.length!==0){e.elements=e.elements.filter(i=>!n.includes(i.payload.id));for(let i of H)for(let o of n)delete e.perFamily[i]?.placements[o]}}function q(e,t){for(let a of Ui(e,t))q(e,a.payload.id);for(let a of $s(e,t))q(e,a.payload.id);for(let a of qs(e,t))q(e,a.payload.id);for(let a of Xs(e,t))q(e,a.payload.id);for(let a of Ws(e,t))q(e,a.payload.id);for(let a of ke(e,t))delete a.payload.chartAnchor;let n=e.elements.find(a=>a.payload.id===t),i=n?V(e,n.payload.groupId).map(a=>a.id):[];Ml(e,t),e.elements=e.elements.filter(a=>a.payload.id!==t);let o=n?.payload.chartAnchor;if(o&&(o.at==="threshold"||o.at==="now")&&!ke(e,o.layer).some(a=>a.payload.chartAnchor?.at===o.at)){let a=e.elements.find(r=>r.payload.id===o.layer);a?.kind==="chart"&&(o.at==="threshold"?(delete a.payload.thresholdValue,delete a.payload.drawsThreshold):(delete a.payload.nowIndex,delete a.payload.drawsNowLine))}for(let a of e.elements)a.kind==="chart"&&a.payload.scaleFrom===t&&delete a.payload.scaleFrom;for(let a of H)delete e.perFamily[a]?.placements[t];if(n?.kind==="list")for(let a of n.payload.template)for(let r of H)delete e.perFamily[r]?.placements[a.payload.id];Fe(e),B(e),n&&Rl(e,i.find(a=>P(e,a)!==void 0),Il(n))}function Il(e){if(e.payload.chartAnchor)return e.payload.chartAnchor.layer;switch(e.kind){case"text":{let t=e.payload.value.kind;return t.kind==="chartStat"||t.kind==="imageTime"?t.layer:void 0}case"chartTimes":return e.payload.chart;case"chartDots":return e.payload.chart;case"chartGrid":return e.payload.chart;case"imageTime":return e.payload.image;default:return}}function Rl(e,t,n){if(t===void 0||n===void 0||!e.groups?.some(o=>o.id===t))return;let i=Z(e,t);i.length===1&&i[0].payload.id===n&&xl(e,t)}function Nu(e,t){let n=e.elements.findIndex(s=>s.payload.id===t),i=e.elements[n];if(!i)return;let o=M(),a=structuredClone(i);a.payload.id=o,a.payload.frame={...a.payload.frame,x:Math.min(.9,a.payload.frame.x+.05),y:Math.min(.9,a.payload.frame.y+.05)};let r=[a],d=[[t,o]];for(let s of fe(e,t)){let h=structuredClone(s);h.payload.id=M(),h.payload.attachedTo=o,r.push(h),d.push([s.payload.id,h.payload.id])}e.elements.splice(n+1,0,...r);for(let s of H){let h=e.perFamily[s];if(h)for(let[p,c]of d){let l=h.placements[p];l&&(h.placements[c]=structuredClone(l))}}return Fe(e),o}function Pl(e,t){let n=/^(.*\S) \d+$/.exec(e)?.[1]??e,i=new Set(t),o=2;for(;i.has(`${n} ${o}`);)o++;return`${n} ${o}`}function Du(e,t,n){let i=e.elements.findIndex(d=>d.payload.id===t),o=e.elements[i];if(!o||o.kind!=="chart")return;let a=M(),r=structuredClone(o);r.payload.id=a,r.payload.scaleFrom=t,n&&(r.payload.name=Pl(n(o),e.elements.map(n))),e.elements.splice(i+1,0,r);for(let d of H){let s=e.perFamily[d],h=s?.placements[t];s&&h&&(s.placements[a]=structuredClone(h))}return a}function fo(e,t,n){let i=new Set,o=p=>{i.add(p);for(let c of fe(e,p))i.add(c.payload.id)};for(let p of t){o(p);for(let c of Ui(e,p))o(c.payload.id)}let a=e.elements.filter(p=>i.has(p.payload.id)).map(p=>structuredClone(p)),r=a.flatMap(p=>p.kind==="list"?[p.payload.id,...p.payload.template.map(c=>c.payload.id)]:[p.payload.id]),d={};for(let p of H){let c=e.perFamily[p];if(!c)continue;let l={};for(let u of r){let f=c.placements[u];f&&(l[u]=structuredClone(f))}Object.keys(l).length>0&&(d[p]=l)}let s=new Set;for(let p of a)for(let c of V(e,p.payload.groupId))s.add(c.id);let h=(e.groups??[]).filter(p=>s.has(p.id)).map(p=>structuredClone(p));return{elements:a,placements:d,groups:h,...n!==void 0?{family:n}:{}}}function zu(e,t,n){let i=t.family,o=i!==void 0&&i!==n&&$e(i);if(!$e(n))return it(e,t);let a=it(e,t,o?{nudge:!1}:{}),r=e.perFamily[n]??(e.perFamily[n]=gt());for(let d of a){let s=e.elements.find(l=>l.payload.id===d);if(!s)continue;let h=(i!==void 0?e.perFamily[i]?.placements[d]:void 0)??H.map(l=>e.perFamily[l]?.placements[d]).find(l=>l!==void 0),p=h?.size??uo(s),c={frame:{...h?.frame??s.payload.frame},isHidden:!1,...p!==void 0?{size:p}:{}};for(let l of H)l!==n&&delete e.perFamily[l]?.placements[d];r.placements[d]=o?po(c,i,n,s.kind):c}return go(e,n),a}function Nl(e,t){let n=new Map,i=new Set(e.map(r=>r.id)),o=new Set,a=r=>{if(o.has(r.id))return 0;o.add(r.id);let d=t.filter(s=>s.payload.groupId===r.id).length;for(let s of e)s.parentId===r.id&&(d+=a(s));return d>=2?(n.set(r.id,M()),1):d};for(let r of e)(r.parentId===void 0||!i.has(r.parentId))&&a(r);return n}function it(e,t,n={}){let i=new Map;for(let u of t.elements)if(i.set(u.payload.id,M()),u.kind==="list")for(let f of u.payload.template)i.set(f.payload.id,M());let o=new Set(e.elements.map(u=>u.payload.id)),a=n.nudge!==!1&&t.elements.some(u=>o.has(u.payload.id)),r=u=>a?{...u,x:Math.min(.9,u.x+.05),y:Math.min(.9,u.y+.05)}:u,d=[];for(let u of t.elements){let f=structuredClone(u);if(f.payload.id=i.get(u.payload.id),f.kind==="tap"&&f.payload.attachedTo!==void 0){let m=i.get(f.payload.attachedTo);m?f.payload.attachedTo=m:delete f.payload.attachedTo}if(f.kind==="chart"&&f.payload.scaleFrom!==void 0){let m=i.get(f.payload.scaleFrom);m?f.payload.scaleFrom=m:o.has(f.payload.scaleFrom)||delete f.payload.scaleFrom}if(f.kind==="text")for(let m of f.payload.parts??[]){let y=m.value.kind,C=y.kind==="chartStat"?i.get(y.layer):void 0;y.kind==="chartStat"&&C&&(y.layer=C)}if(f.kind==="text"&&f.payload.value.kind.kind==="chartStat"){let m=i.get(f.payload.value.kind.layer);if(m)f.payload.value.kind.layer=m;else if(!o.has(f.payload.value.kind.layer))continue}if(f.kind==="chartTimes"||f.kind==="chartDots"||f.kind==="chartGrid"){let m=i.get(f.payload.chart);if(m)f.payload.chart=m;else if(!o.has(f.payload.chart))continue}if(f.kind==="imageTime"){let m=i.get(f.payload.image);if(m)f.payload.image=m;else if(!o.has(f.payload.image))continue}if(jl(f,m=>{if(m.kind.kind!=="imageTime")return;let y=i.get(m.kind.layer);y&&(m.kind.layer=y)}),f.payload.chartAnchor!==void 0){let m=i.get(f.payload.chartAnchor.layer);m?f.payload.chartAnchor.layer=m:o.has(f.payload.chartAnchor.layer)||delete f.payload.chartAnchor}if(f.kind==="list")for(let m of f.payload.template){let y=i.get(m.payload.id);y&&(m.payload.id=y)}f.payload.frame=r(f.payload.frame),d.push(f)}let s=Nl(t.groups,d.filter(u=>!(u.kind==="tap"&&u.payload.attachedTo!==void 0))),h=new Map(t.groups.map(u=>[u.id,u])),p=u=>{let f=new Set,m=u===void 0?void 0:h.get(u);for(;m&&!f.has(m.id);){let y=s.get(m.id);if(y)return y;f.add(m.id),m=m.parentId===void 0?void 0:h.get(m.parentId)}};for(let u of t.groups){let f=s.get(u.id);if(!f)continue;let m={...structuredClone(u),id:f},y=p(u.parentId);y?m.parentId=y:delete m.parentId,(e.groups??=[]).push(m)}for(let u of d){if(u.payload.groupId===void 0)continue;let f=p(u.payload.groupId);f?u.payload.groupId=f:delete u.payload.groupId}e.elements.push(...d);let c=new Set(d.map(u=>u.payload.id)),l=new Set(d.flatMap(u=>u.kind==="list"?u.payload.template.map(f=>f.payload.id):[]));for(let u of H){let f=t.placements[u],m=e.perFamily[u];if(!(!f||!m))for(let[y,C]of Object.entries(f)){let _=i.get(y);_!==void 0&&(l.has(_)?m.placements[_]=structuredClone(C):c.has(_)&&(m.placements[_]={...structuredClone(C),frame:r(C.frame)}))}}return Fe(e),B(e),oe(e),d.filter(u=>!R(e,u)).map(u=>u.payload.id)}function mo(e,t,n){let i=e.perFamily[t],o=i?.placements[n.payload.id];return i&&Object.keys(i.placements).length>0&&o?!o.isHidden:!n.payload.isHidden}function Dl(e,t){let n=e.elements.find(a=>a.payload.id===t),o=(n&&n.kind==="tap"?n.payload.attachedTo:void 0)??t;return H.find(a=>e.supportedFamilies.includes(a)&&e.perFamily[a]?.placements[o]!==void 0)}function bn(e,t){let n=e.perFamily[t];return n?e.elements.filter(i=>{let o=i.kind==="tap"?i.payload.attachedTo:void 0;return n.placements[o??i.payload.id]!==void 0}):[]}function $u(e,t){let n=e.perFamily[t];return n?bn(e,t).filter(i=>!R(e,i)&&!n.placements[i.payload.id]?.isHidden).length:0}function go(e,t){let n=H.filter(d=>e.supportedFamilies.includes(d));if(n.length===0)return;let i=t!==void 0&&$e(t)&&n.includes(t)?t:n[0];for(let d of n)e.perFamily[d]||(e.perFamily[d]=gt());let o=()=>e.elements.filter(d=>!R(e,d)),a=new Map,r=new Set;if(t===void 0){let d=new Map(o().map(l=>[l.payload.id,n.filter(u=>mo(e,u,l))]));for(let[l,u]of d)u[0]&&a.set(l,u[0]);let s=new Map([...o().entries()].map(([l,u])=>[u.payload.id,l]));for(let l of n){let u=o().filter(y=>(d.get(y.payload.id)??[]).includes(l)&&a.get(y.payload.id)!==l).map(y=>y.payload.id);if(u.length===0)continue;let f=fo(e,u,l),m=it(e,f,{nudge:!1});m.forEach((y,C)=>{a.set(y,l);let _=m.length===u.length?u[C]:void 0;s.set(y,_!==void 0?s.get(_)??0:s.size)})}for(let l of o())a.has(l.payload.id)||r.add(l.payload.id);let h=l=>n.indexOf(a.get(l)??i),p=o().sort((l,u)=>h(l.payload.id)-h(u.payload.id)||(s.get(l.payload.id)??0)-(s.get(u.payload.id)??0)),c=[];for(let l of p)c.push(l),c.push(...fe(e,l.payload.id));e.elements=c}for(let d of o()){let s=d.payload.id,h=n.filter(u=>e.perFamily[u].placements[s]!==void 0),p=a.get(s)??h.find(u=>!e.perFamily[u].placements[s].isHidden)??h[0]??i,c=e.perFamily[p]?.placements[s],l={frame:{...c?.frame??d.payload.frame},isHidden:r.has(s)||c?.isHidden===!0,...c?.size!==void 0?{size:c.size}:{}};d.payload.isHidden=!0;for(let u of H){let f=e.perFamily[u];f&&(u===p?f.placements[s]=l:delete f.placements[s])}}}function zl(e,t,n){let i=e.perFamily[n]??(e.perFamily[n]=gt()),o=bn(e,t).filter(s=>!R(e,s));if(o.length===0)return;let a=fo(e,o.map(s=>s.payload.id),t),r=it(e,a,{nudge:!1}),d=e.perFamily[t];for(let s of r){let h=e.elements.find(u=>u.payload.id===s);if(!h)continue;let p=d?.placements[s],c=p?.size??uo(h),l={frame:{...p?.frame??h.payload.frame},isHidden:p?.isHidden??!1,...c!==void 0?{size:c}:{}};for(let u of H)u!==n&&delete e.perFamily[u]?.placements[s];i.placements[s]=po(l,t,n,h.kind)}go(e,n)}var $l={small:"circular",medium:"rectangular"};function Ol(e,t){let n=H.filter(a=>a!==t&&a!=="corner"&&e.supportedFamilies.includes(a)&&bn(e,a).some(r=>!R(e,r))),i=$e(t)?$l[t]:void 0;if(i!==void 0&&n.includes(i))return i;let o;for(let a of n)(o===void 0||L[a].width>L[o].width)&&(o=a);return o}function Ou(e,t){if(!$e(t)||!e.supportedFamilies.includes(t))return;let n=e.perFamily[t];if(n&&Object.keys(n.placements).length>0)return;let i=Ol(e,t);if(i!==void 0)return zl(e,i,t),i}function Vl(e,t){let n=e.elements.find(a=>a.payload.id===t);if(!n)return[];let i=[],o=nt(e,Ee(n));if(o){let a=n.kind==="icon"?"symbol":n.kind==="image"?"camera":"value";i.push(o.namedId===void 0?{where:a,ref:o.ref}:{where:a,ref:o.ref,namedId:o.namedId})}for(let a of fe(e,t)){let r=a.payload.action;!("entityId"in r)||r.entityId===""||i.push({where:"tap",ref:{entityId:r.entityId,displayName:r.displayName,domain:r.domain},tapId:a.payload.id})}for(let a of n.payload.rules)for(let r of a.cases)for(let d of r.when.tests){let s=nt(e,d.value);if(!s)continue;let h={where:"test",ref:s.ref,ruleId:a.id,caseId:r.id,testId:d.id};s.namedId!==void 0&&(h.namedId=s.namedId),i.push(h)}return i}function Bl(e,t){return Vl(e,t)[0]?.ref}function Me(e,t,n){if(!e)return;let i=e.kind;switch(i.kind){case"entityState":return{...e,kind:{kind:"entityState",...t}};case"entityAge":return{...e,kind:{kind:"entityAge",...t}};case"entityAttribute":return{...e,kind:{kind:"entityAttribute",...t,attribute:i.attribute}};case"literal":return n==="text"||n==="gauge"||n==="chart"||n==="timeline"?{...e,kind:{kind:"entityState",...t}}:void 0;default:return}}function Vu(e,t,n,i){let o=e.elements.find(d=>d.payload.id===t);if(!o||n.entityId==="")return;let a={...n,domain:n.domain||n.entityId.split(".")[0]||""},r=Bl(e,t)?.entityId;if(r!==void 0&&r!==a.entityId){let d=new Set;for(let s of o.payload.rules)for(let h of s.cases)for(let p of h.when.tests){let c=p.value.kind;if(c.kind==="named"){nt(e,p.value)?.ref.entityId===r&&d.add(c.id);continue}if(!("entityId"in c)||c.entityId!==r)continue;let l=Me(p.value,a,"icon");l&&(p.value=l)}for(let s of d){let h=e.values.find(c=>c.id.toUpperCase()===s.toUpperCase()),p=h?Me(h.value,a,"icon"):void 0;p&&Kl(e,s,p)}}if(o.kind==="timeline"){let d=o.payload.value.kind.kind==="entityState"?o.payload.value.kind.entityId:void 0,s=Me(o.payload.value,a,o.kind);s&&(o.payload.value=s),(o.payload.bands.length===0||d!==a.entityId)&&(o.payload.bands=o.payload.aggregate!==void 0?On(Ar):On(a.domain,i)),o.payload.aggregate!==void 0&&(o.payload.aggregate={...o.payload.aggregate,entities:o.payload.aggregate.entities.map((h,p)=>p===0?a.entityId:h)})}else if(o.kind==="image")o.payload.entity=a;else if(o.kind==="text"||o.kind==="gauge"||o.kind==="chart"){let d=Me(o.payload.value,a,o.kind);d&&(o.payload.value=d)}else if(o.kind==="icon"){let d=Me(o.payload.symbol,a,o.kind);d&&(o.payload.symbol=d)}for(let d of fe(e,t)){let s=d.payload;"entityId"in s.action&&(s.action={type:s.action.type,...a})}}var Gl={text:"text",icon:"icon",gauge:"gauge",chart:"chart",timeline:"timeline",shape:"shape",image:"picture",tap:"tap area",chartTimes:"clock times",chartDots:"chart dots",chartGrid:"chart grid",imageTime:"timestamp",list:"list"};function ei(e){return e.length===0?e:e[0].toUpperCase()+e.slice(1)}function ti(e){if(e.part==="template")return"Template text";if(e.part==="serviceData")return"Service data";let t=e.layerKind===void 0?"":Gl[e.layerKind],n=e.layerName?`${t} "${e.layerName}"`:t;if(e.part==="listSource")return`Items of ${n}`;if(e.part==="listRow")return n===""?"List row":`Row of ${n}`;switch(e.kind){case"named":return e.valueName?`Shared value "${e.valueName}"`:"Shared value";case"layer":case"image":return e.part==="total"?`Total on ${n}`:e.part==="gaugeMin"?`Min on ${n}`:e.part==="gaugeMax"?`Max on ${n}`:e.part==="nowIndex"?`Now marker on ${n}`:e.part==="level"?`Fill on ${n}`:e.part==="levelMin"?`Fill min on ${n}`:e.part==="levelMax"?`Fill max on ${n}`:e.part==="textPart"?`Part of ${n}`:e.part==="timelineGroup"?`Combined on ${n}`:`${ei(t)} layer${e.layerName?` "${e.layerName}"`:""}`;case"tap":return"Tap area";case"documentTap":return"Tap action";case"rule":return n===""?`Rule on the ${e.family??"shared"} shape`:`Rule on ${n}`;case"layout":{let i=ei(e.family??"");switch(e.part){case"curvedText":return`${i} curved text`;case"bezelGauge":return`${i} bezel gauge`;case"bezelGaugeMin":return`${i} bezel gauge low label`;case"bezelGaugeMax":return`${i} bezel gauge high label`;default:return`${i} bezel`}}case"inline":return"Inline";case"control":switch(e.part){case"controlValue":return"Control Center value line";case"controlState":return"Control Center state";case"controlStatus":return"Control Center status text";default:return"Control Center"}}}var yo=/(['"])([a-z0-9_]+\.[a-z0-9_]+)\1/g,Wl="{item.";function ni(e){return e.startsWith(Wl)}function wn(e){let t=[];for(let n of e.matchAll(yo))n[2]!==void 0&&t.push(n[2]);return t}function Bu(e,t){return t.size===0?e:e.replace(yo,(n,i,o)=>{let a=t.get(o);return a===void 0?n:`${i}${a}${i}`})}function ge(e){let t={entityId:e.entityId,displayName:e.displayName,domain:e.domain};return e.iconName!==void 0&&(t.iconName=e.iconName),t}function Ul(e,t){if(t.payload.name)return t.payload.name;if(t.kind==="shape")return t.payload.kind==="roundedRectangle"?"rounded rectangle":t.payload.kind;if(t.kind==="tap")return"";if(t.kind==="image")return t.payload.entity.displayName||t.payload.entity.entityId;let n=Ee(t)?.kind;if(n===void 0)return"";if(n.kind==="literal")return n.value;if("entityId"in n)return n.displayName||n.entityId;if(n.kind==="named"){let i=n.id.toUpperCase();return e.values.find(o=>o.id.toUpperCase()===i)?.name??""}return""}function ne(e,t){let n=(s,h)=>{t.value?.(s,h);let p=s.kind;if(p.kind==="jinja"){if(t.text){let l=t.text(p.value,{...h,part:"template"});l!==p.value&&(p.value=l)}return}if(p.kind==="aggregate"){let l=p.aggregate.scope;if(t.ref&&l.kind==="entities")for(let u=0;u<l.entities.length;u++){let f=t.ref(ge(l.entities[u]),h);f&&(l.entities[u]=f)}return}if(!t.ref||!("entityId"in p))return;let c=t.ref(ge(p),h);c&&(p.kind==="entityAttribute"?s.kind={kind:"entityAttribute",...c,attribute:p.attribute}:p.kind==="entityState"?s.kind={kind:"entityState",...c}:s.kind={kind:"entityAge",...c})},i=(s,h,p)=>{if(s.type==="callService"){if(t.ref&&s.target!==void 0&&!ni(s.target.entityId)&&s.target.entityId!==""){let l=t.ref(ge(s.target),h);l&&(s.target=l)}if(t.text&&s.serviceDataJSON!==void 0){let l=t.text(s.serviceDataJSON,{...h,part:"serviceData"});l!==s.serviceDataJSON&&(s.serviceDataJSON=l)}return}if(!t.ref||!("entityId"in s)||s.entityId===""||ni(s.entityId))return;let c=t.ref(ge(s),h);c&&p({type:s.type,...c})};for(let s of e.values)n(s.value,{kind:"named",valueId:s.id,valueName:s.name});let o=(s,h)=>{if(s.kind==="image"){if(t.ref){let c=t.ref(ge(s.payload.entity),{...h,kind:"image"});c&&(s.payload.entity=c)}}else if(s.kind==="tap"){let c=s.payload;i(c.action,{...h,kind:"tap"},l=>{c.action=l})}else{let c=Ee(s);if(c&&n(c,h),s.kind==="text")for(let l of s.payload.parts??[])n(l.value,{...h,part:"textPart"}),l.icon&&n(l.icon,{...h,part:"textPart"});if(s.kind==="gauge"&&s.payload.total&&n(s.payload.total,{...h,part:"total"}),s.kind==="gauge"&&s.payload.minSource&&n(s.payload.minSource,{...h,part:"gaugeMin"}),s.kind==="gauge"&&s.payload.maxSource&&n(s.payload.maxSource,{...h,part:"gaugeMax"}),s.kind==="chart"&&s.payload.nowIndex&&n(s.payload.nowIndex,{...h,part:"nowIndex"}),s.kind==="icon"||s.kind==="shape"){let l=s.payload.level;l&&(n(l.value,{...h,part:"level"}),l.minSource&&n(l.minSource,{...h,part:"levelMin"}),l.maxSource&&n(l.maxSource,{...h,part:"levelMax"}))}if(s.kind==="timeline"&&t.ref&&s.payload.aggregate!==void 0){let l=s.payload.aggregate.entities;for(let u=0;u<l.length;u++){let f=l[u]??"";if(f==="")continue;let m=t.ref({entityId:f,displayName:"",domain:f.split(".")[0]??""},{...h,part:"timelineGroup"});m&&(l[u]=m.entityId)}}if(s.kind==="list"){a(s.payload.source,{...h,part:"listSource"});let l={...h,part:"listRow"};for(let u of s.payload.template)o(u,l)}}let p={...h,kind:"rule"};for(let c of Be(s.payload.rules))n(c,p)},a=(s,h)=>{if(s.kind==="template"){if(t.text){let c=t.text(s.value,{...h,part:"template"});c!==s.value&&(s.value=c)}return}if(!t.ref)return;let p=(c,l)=>{if(c.entityId==="")return;let u=t.ref(ge(c),h);u&&l(u)};switch(s.kind){case"entities":if(s.scope.kind==="entities"){let c=s.scope.entities;for(let l=0;l<c.length;l++)p(c[l],u=>{c[l]=u})}return;case"calendar":case"todo":{let c=s.entities;for(let l=0;l<c.length;l++)p(c[l],u=>{c[l]=u});return}case"attribute":case"forecast":p(s,c=>{s.entityId=c.entityId,s.displayName=c.displayName,s.domain=c.domain,c.iconName!==void 0?s.iconName=c.iconName:delete s.iconName});return}};for(let s of e.elements)o(s,{kind:"layer",layerId:s.payload.id,layerKind:s.kind,layerName:Ul(e,s)});let r=Object.keys(e.perFamily).sort((s,h)=>{let p=Ie.indexOf(s),c=Ie.indexOf(h);return(p<0?Ie.length:p)-(c<0?Ie.length:c)});for(let s of r){let h=e.perFamily[s];if(!h)continue;let p={kind:"layout",family:s};h.bezelText&&n(h.bezelText,{...p,part:"bezelText"}),h.curvedText&&n(h.curvedText,{...p,part:"curvedText"});let c=h.bezelGauge;c&&(n(c.value,{...p,part:"bezelGauge"}),c.minLabel&&n(c.minLabel,{...p,part:"bezelGaugeMin"}),c.maxLabel&&n(c.maxLabel,{...p,part:"bezelGaugeMax"}));let l={kind:"rule",family:s};for(let u of Be(h.rules))n(u,l)}if(e.inline){n(e.inline.value,{kind:"inline"});for(let s of e.inline.parts??[])n(s.value,{kind:"inline",part:"textPart"})}let d=e.control;if(d){let s={kind:"control"};n(d.title,s),d.valueLabel&&n(d.valueLabel,{...s,part:"controlValue"}),d.state&&n(d.state,{...s,part:"controlState"}),d.status&&n(d.status,{...s,part:"controlStatus"}),i(d.action,s,h=>{d.action=h})}i(e.tapAction,{kind:"documentTap"},s=>{e.tapAction=s})}function ae(e,t){ne(e,{value:t})}function jl(e,t){let n=co("",0);n.elements=[e],ne(n,{value:t})}function yt(e,t){return e.kind.kind==="named"&&e.kind.id.toUpperCase()===t.toUpperCase()}function Gu(e,t){let n=new Set;return ae(e,(i,o)=>{yt(i,t)&&n.add(o.layerId??`${o.kind}:${o.valueId??""}:${o.family??""}:${o.part??""}`)}),n.size}function Kl(e,t,n){let i=e.values.find(l=>l.id.toUpperCase()===t.toUpperCase());if(!i)return;let a=(l=>"entityId"in l.kind&&l.kind.entityId!==""?l.kind.entityId:void 0)(i.value);i.value=n;let r="entityId"in n.kind?{entityId:n.kind.entityId,displayName:n.kind.displayName,domain:n.kind.domain}:void 0;if(a===void 0||r===void 0||r.entityId===""||r.entityId===a)return;let d=new Set;ae(e,(l,u)=>{u.layerId!==void 0&&yt(l,t)&&d.add(u.layerId)});let s=new Map(e.elements.map(l=>[l.payload.id,l])),h=l=>{let u=s.get(l);if(!u)return;let f=u.kind==="tap"&&u.payload.attachedTo!==void 0?s.get(u.payload.attachedTo)??u:u;return V(e,f.payload.groupId).at(-1)?.id},p=new Set;for(let l of d){let u=h(l);u!==void 0&&p.add(u)}let c=l=>{if(d.has(l))return!0;let u=s.get(l);if(u?.kind==="tap"&&u.payload.attachedTo!==void 0&&d.has(u.payload.attachedTo))return!0;let f=h(l);return f!==void 0&&p.has(f)};Xl(e,(l,u)=>{if(!(l.entityId!==a||u.kind==="named"||u.layerId===void 0||!c(u.layerId)))return{...r,domain:r.domain||r.entityId.split(".")[0]||""}})}function Wu(e,t){let n=new Set;return ae(e,(i,o)=>{o.layerId!==void 0&&yt(i,t)&&n.add(o.layerId)}),e.elements.map(i=>i.payload.id).filter(i=>n.has(i))}function Jl(e,t){let n=new Set(e.values.map(o=>o.name.trim().toLowerCase())),i=t.trim()||"Value";if(!n.has(i.toLowerCase()))return i;for(let o=2;;o++){let a=`${i} ${o}`;if(!n.has(a.toLowerCase()))return a}}function Uu(e,t,n){let i={id:M(),name:Jl(e,n),value:{kind:structuredClone(t.kind)}},o={kind:{kind:"named",id:i.id}};return t.format&&!ve(t.format)&&(o.format=structuredClone(t.format)),{named:i,ref:o}}function ql(e,t){if(t.kind.kind!=="named")return;let n=t.kind.id,i=e.values.find(r=>r.id.toUpperCase()===n.toUpperCase());if(!i)return;let o=t.format&&!ve(t.format)?t.format:i.value.format,a={kind:structuredClone(i.value.kind)};return o&&!ve(o)&&(a.format=structuredClone(o)),a}function ju(e,t){ae(e,n=>{if(!yt(n,t))return;let i=ql(e,n);i&&(n.kind=i.kind,i.format?n.format=i.format:delete n.format)}),e.values=e.values.filter(n=>n.id.toUpperCase()!==t.toUpperCase())}function Xl(e,t){ne(e,{ref:t})}function Ku(e,t){ne(e,{text:t})}function Ju(e,t){let n=[],i={ref:(o,a)=>{o.entityId!==""&&n.push({entityId:o.entityId,ref:o,where:ti(a)})}};return t&&(i.text=(o,a)=>{for(let r of wn(o)){let d=r.split(".")[0]??"";t(r,d)&&n.push({entityId:r,ref:{entityId:r,displayName:"",domain:d},where:ti(a)})}return o}),ne(e,i),n}function qu(e,t,n){let i=l=>{switch(l.kind){case"control":return t.kind==="control";case"layer":case"image":case"tap":{if(t.kind!=="family")return!1;let u=e.elements.find(m=>m.payload.id===l.layerId);if(!u)return!1;let f=u.kind==="tap"&&u.payload.attachedTo!==void 0?e.elements.find(m=>m.payload.id===u.payload.attachedTo)??u:u;return mo(e,t.family,f)}case"layout":case"rule":return t.kind==="family"&&l.family===t.family;case"documentTap":case"inline":return t.kind==="family";case"named":return!1}},o=new Set,a={value:(l,u)=>{l.kind.kind==="named"&&(i(u)||u.kind==="named"&&u.valueId!==void 0&&o.has(u.valueId))&&o.add(l.kind.id)}},r=-1;for(let l=0;l<4&&r!==o.size;l++)r=o.size,ne(e,a);let d=l=>i(l)||l.kind==="named"&&l.valueId!==void 0&&o.has(l.valueId),s=[],h=new Set,p=l=>{l===""||h.has(l)||(h.add(l),s.push(l))},c={ref:(l,u)=>{d(u)&&p(l.entityId)}};return n&&(c.text=(l,u)=>{if(d(u))for(let f of wn(l))n(f,f.split(".")[0]??"")&&p(f);return l}),ne(e,c),{entityIds:s,namedIds:[...o]}}function Xu(e,t,n,i=!0){let o=new Set,a=new Set,r=s=>{s.kind==="named"&&s.valueId!==void 0?a.add(s.valueId.toUpperCase()):s.layerId!==void 0&&o.add(s.layerId)},d={ref:(s,h)=>{s.entityId===t&&r(h)}};n&&(d.text=(s,h)=>{for(let p of wn(s))p===t&&n(p,p.split(".")[0]??"")&&r(h);return s}),ne(e,d);for(let s=i&&a.size>0;s;)s=!1,ae(e,(h,p)=>{if(!(h.kind.kind!=="named"||!a.has(h.kind.id.toUpperCase())))if(p.kind==="named"&&p.valueId!==void 0){let c=p.valueId.toUpperCase();a.has(c)||(a.add(c),s=!0)}else p.layerId!==void 0&&o.add(p.layerId)});return xo(e,o)}function Yu(e,t){let n=new Set([t.toUpperCase()]),i=new Set;for(let o=!0;o;)o=!1,ae(e,(a,r)=>{if(!(a.kind.kind!=="named"||!n.has(a.kind.id.toUpperCase())))if(r.kind==="named"&&r.valueId!==void 0){let d=r.valueId.toUpperCase();n.has(d)||(n.add(d),o=!0)}else r.layerId!==void 0&&i.add(r.layerId)});return xo(e,i)}function xo(e,t){let n=new Set;for(let i of e.elements)t.has(i.payload.id)&&n.add(R(e,i)&&i.kind==="tap"?i.payload.attachedTo:i.payload.id);return e.elements.map(i=>i.payload.id).filter(i=>n.has(i))}var bo={text:["color","opacity","text","fontSize","fontWeight","fontDesign","fontWidth","italic","rotation","visibility"],icon:["color","opacity","icon","fontSize","rotation","visibility"],gauge:["color","opacity","gaugeValue","gaugeMin","gaugeMax","rotation","visibility"],chart:["color","opacity","rotation","visibility"],timeline:["opacity","rotation","visibility"],shape:["color","opacity","borderColor","borderWidth","rotation","visibility"],image:["opacity","rotation","visibility"],tap:["visibility"],chartTimes:["opacity","rotation","visibility"],chartDots:["opacity","visibility"],chartGrid:["opacity","visibility"],imageTime:["opacity","rotation","visibility"],list:["opacity","rotation","visibility"],layout:["backgroundColor","borderColor","borderWidth","text"]};function Yl(e){let t=e.trim();return/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t)?t:void 0}function Zl(e){switch(e){case"isOn":case"isOff":case"isUnavailable":case"isStale":case"isEmpty":return"none";case"between":return"between";case"timeBetween":return"times";case"matchesRegex":return"pattern";case"isOneOf":return"options";default:return"value"}}function Ql(e){switch(e){case"hide":case"show":return"none";case"setFontWeight":return"weight";case"setFontDesign":return"design";case"setFontWidth":return"width";case"setItalic":return"italic";case"setOpacity":case"setFontSize":case"setRotation":case"setGaugeMin":case"setGaugeMax":case"setBorderWidth":return"number";default:return"value"}}function ed(){return{id:M(),value:S(""),comparison:{kind:"isOn"}}}function td(){return{id:M(),when:{join:"all",tests:[ed()]},then:[]}}function Zu(){return{id:M(),cases:[td()]}}function ii(e,t){return e&&(e.kind.kind!=="literal"||Yl(e.kind.value)!==void 0)?e:S(t)}function Qu(e,t){let n={kind:t};switch(Zl(t)){case"value":n.value=e.value??S("");break;case"between":n.value=e.value??S(""),n.upper=e.upper??S("");break;case"times":n.value=ii(e.value,"22:00"),n.upper=ii(e.upper,"06:00");break;case"pattern":n.pattern=e.pattern??"";break;case"options":n.options=e.options??[];break;case"none":break}return n}function ep(e){let t={kind:e};switch(Ql(e)){case"value":t.value=S(e==="setColor"||e==="setBorderColor"||e==="setBackgroundColor"?"#FF453A":e==="setIcon"?"exclamationmark.triangle":e==="setGaugeValue"?"50":"Text");break;case"number":t.number=e==="setOpacity"?.5:e==="setFontSize"?14:e==="setBorderWidth"?2:e==="setGaugeMax"?100:0;break;case"weight":t.weight="bold";break;case"design":t.design="rounded";break;case"width":t.width="condensed";break;case"italic":t.italic=!0;break;case"none":break}return t}function xt(e){let t=new TextEncoder().encode(e),n=0xcbf29ce484222325n,i=0x100000001b3n,o=0xffffffffffffffffn;for(let a of t)n^=BigInt(a),n=n*i&o;return n.toString(16)}function vo(e){return new Map(e.map(t=>[t.id.toUpperCase(),t.value]))}function wo(e){return e.kind==="entityAttribute"||e.kind==="entityAge"||e.kind==="aggregate"||e.kind==="time"||e.kind==="jinja"}function nd(e,t,n=0){let i=t instanceof Map?t:vo(t),o=e.kind;if(o.kind==="named"){if(n>8)return;let r=i.get(o.id.toUpperCase());return r?r.kind.kind==="named"?nd(r,i,n+1):wo(r.kind)?"n_"+o.id.toLowerCase().replace(/-/g,""):void 0:void 0}if(!wo(o))return;let a=vn(o);if(a!==void 0)return"e_"+xt(a)}function z(e){return"'"+e.replace(/\\/g,"\\\\").replace(/'/g,"\\'")+"'"}function ko(e){let t;if(e.scope.kind==="entities")t=`expand([${e.scope.entities.map(n=>z(n.entityId)).join(", ")}])`;else{let{domains:n,areaIds:i,labelIds:o,floorIds:a}=e.scope;if(!(i.length+o.length+a.length>0))t=n.length===0?"[]":"("+n.map(d=>`(states.${d} | list)`).join(" + ")+")";else{let d=[];for(let s of i)d.push(`area_entities(${z(s)})`);for(let s of o)d.push(`label_entities(${z(s)})`);a.length>0&&d.push(`((${a.map(s=>`floor_areas(${z(s)})`).join(" + ")}) | map('area_entities') | sum(start=[]))`),t=`(expand(${d.join(" + ")})`,n.length>0&&(t+=` | selectattr('domain', 'in', [${n.map(z).join(", ")}])`),t+=")"}}return t}function Co(e){return e?e.kind==="isOn"?" | selectattr('state', 'eq', 'on')":e.kind==="isOff"?" | selectattr('state', 'eq', 'off')":e.kind==="equals"?` | selectattr('state', 'eq', ${z(e.value)})`:` | rejectattr('state', 'eq', ${z(e.value)})`:""}function id(e){let t=ko(e)+Co(e.stateFilter);if(e.function==="count")return`(${t} | list | count)`;let n=e.attribute?`attributes.${e.attribute}`:"state",i=`${t} | map(attribute=${z(n)}) | map('float', 0) | list`;switch(e.function){case"sum":return`(${i} | sum)`;case"average":return`(${i} | average(0))`;case"min":return`(${i} | min(default=0))`;case"max":return`(${i} | max(default=0))`}}var od=" | rejectattr('state', 'in', ['unavailable', 'unknown'])";function So(e,t){let n=Se(t);switch(e.kind){case"entities":{let i=e.stateFilter,o=i?.kind==="equals"&&(i.value==="unavailable"||i.value==="unknown"),a=(e.deviceClass??"").trim(),r=a===""?"":` | selectattr('attributes.device_class', 'eq', ${z(a)})`,d=`(${ko(e)})${o?"":od}${r}${Co(i)}`,s=e.attributes.map(c=>`, 'attr.${c}': s.attributes.get(${z(c)})`).join(""),h=e.descending?"true":"false",p=e.sort==="state"?`((ns.items | rejectattr('n', 'none') | sort(attribute='n', reverse=${h}) | list) + (ns.items | selectattr('n', 'none') | sort(attribute='state', reverse=${h}) | list))`:`(ns.items | sort(attribute='${e.sort==="lastChanged"?"lastChanged":"name"}', reverse=${h}) | list)`;return`{% set ns = namespace(items=[]) %}{% for s in ${d} %}{% set ns.items = ns.items + [{'entityId': s.entity_id, 'name': s.name[:120], 'state': s.state[:120], 'unit': s.attributes.get('unit_of_measurement'), 'domain': s.domain, 'deviceClass': s.attributes.get('device_class'), 'area': area_name(s.entity_id), 'lastChanged': (as_timestamp(s.last_changed) | round(0)), 'n': (s.state | float(none))${s}}] %}{% endfor %}{% set sorted = ${p} %}{{ {'items': sorted[:${n}], 'total': (sorted | count)} | to_json }}`}case"attribute":return`{% set a = state_attr(${z(e.entityId)}, ${z(e.attribute)}) %}{% if a is string or a is mapping or a is not iterable %}{% set a = [] %}{% endif %}{% set a = a | list %}{{ {'items': a[:${n}], 'total': (a | count)} | to_json }}`;case"template":{let i=e.value.trim();return i.length===0?void 0:i}default:return}}function ip(e,t){let n=So(e,t);return n===void 0?void 0:"e_"+xt(n)}function ad(e){let t=n=>n.map(i=>i.entityId).filter(i=>i!=="");switch(e.kind){case"calendar":{let n=t(e.entities);return n.length===0?void 0:`calendar|${n.join(",")}|${e.hours}`}case"todo":{let n=t(e.entities);return n.length===0?void 0:`todo|${n.join(",")}|${e.status}|${e.sort}`}case"forecast":return e.entityId===""?void 0:`forecast|${e.entityId}|${e.type}`;default:return}}function rd(e,t){let n=Se(t),i=o=>o.map(a=>a.entityId).filter(a=>a!=="");switch(e.kind){case"calendar":{let o=i(e.entities);return o.length===0?void 0:{source:"calendar",entities:o,hours:e.hours,limit:n}}case"todo":{let o=i(e.entities);return o.length===0?void 0:{source:"todo",entities:o,status:e.status,sort:e.sort,limit:n}}case"forecast":return e.entityId===""?void 0:{source:"forecast",entity_id:e.entityId,type:e.type,limit:n};default:return}}function sd(e){let t=[];for(let n of e.elements)n.kind==="list"&&t.push(n.payload);return t}function kn(e){let t=new Map;for(let n of sd(e)){let i=ad(n.source),o=rd(n.source,n.rows);if(i===void 0||o===void 0)continue;let a=t.get(i);a===void 0?t.set(i,o):o.limit>a.limit&&t.set(i,{...a,limit:o.limit})}return new Map([...t.entries()].sort(([n],[i])=>n<i?-1:n>i?1:0))}function vn(e){switch(e.kind){case"entityAttribute":return`state_attr(${z(e.entityId)}, ${z(e.attribute)})`;case"entityAge":{let t=z(e.entityId);return`(((now() - states[${t}].last_changed).total_seconds() if states[${t}] is not none else 0) | round(0))`}case"time":switch(e.timeField){case"now":return"now().strftime('%H:%M')";case"hour":return"now().hour";case"minute":return"now().minute";case"day":return"now().day";case"month":return"now().month";case"weekday":return"now().weekday()";case"timestamp":return"(as_timestamp(now()) | round(0))"}return;case"jinja":return e.value.trim().length===0?void 0:e.value;case"aggregate":return id(e.aggregate);default:return}}function To(e){let t=new Map,n=new Map,i=vo(e),o=(r,d=0)=>{let s=r.kind;switch(s.kind){case"literal":case"dataAge":case"chartStat":case"item":case"listStat":case"imageTime":return;case"entityState":t.set(s.entityId,s);return;case"named":{if(d>8)return;let h=i.get(s.id.toUpperCase());if(!h)return;if(h.kind.kind==="named"){o(h,d+1);return}if(h.kind.kind==="entityState"){t.set(h.kind.entityId,h.kind);return}let p=vn(h.kind);if(p===void 0)return;n.set("n_"+s.id.toLowerCase().replace(/-/g,""),p);return}default:{let h=vn(s);if(h===void 0)return;n.set("e_"+xt(h),h)}}},a=r=>{let d=Ee(r);if(d&&o(d),r.kind==="text")for(let s of r.payload.parts??[])o(s.value),s.icon&&o(s.icon);if(r.kind==="gauge"&&r.payload.total&&o(r.payload.total),r.kind==="gauge"&&r.payload.minSource&&o(r.payload.minSource),r.kind==="gauge"&&r.payload.maxSource&&o(r.payload.maxSource),r.kind==="chart"&&r.payload.nowIndex&&o(r.payload.nowIndex),r.kind==="icon"||r.kind==="shape"){let s=r.payload.level;s&&(o(s.value),s.minSource&&o(s.minSource),s.maxSource&&o(s.maxSource))}if(r.kind==="list"){let s=So(r.payload.source,r.payload.rows);s!==void 0&&n.set("e_"+xt(s),s);for(let h of r.payload.template)a(h)}for(let s of Be(r.payload.rules))o(s)};return{entities:t,expressions:n,visit:o,visitElement:a}}function op(e,t){let n=To(t);return n.visitElement(e),new Set(n.expressions.keys())}function ld(e){let{entities:t,expressions:n,visit:i,visitElement:o}=To(e.values);for(let d of e.values)i({kind:{kind:"named",id:d.id}});for(let d of e.elements)o(d);for(let d of H){if(!e.supportedFamilies.includes(d))continue;let s=e.perFamily[d];if(s){s.bezelText&&i(s.bezelText),s.curvedText&&i(s.curvedText),s.bezelGauge&&(i(s.bezelGauge.value),s.bezelGauge.minLabel&&i(s.bezelGauge.minLabel),s.bezelGauge.maxLabel&&i(s.bezelGauge.maxLabel));for(let h of Be(s.rules))i(h)}}e.supportedFamilies.includes("inline")&&e.inline&&i(e.inline.value);let a=e.control;a&&(i(a.title),a.valueLabel&&i(a.valueLabel),a.state&&i(a.state),a.status&&i(a.status));let r={entities:t,expressions:n};return n.size>0&&(r.document=Ao(n)),r}function Ao(e){let t=[...e.keys()].sort(),n=[];for(let o of t){let a=e.get(o);a.includes("{{")||a.includes("{%")?n.push(`{% set v_${o} %}${a}{% endset %}`):n.push(`{% set v_${o} = ${a} %}`)}let i=t.map(o=>`"${o}": v_${o}`).join(", ");return n.push(`{{ { ${i} } | to_json }}`),n.join(`
`)}function ap(e){let t={};for(let[n,i]of e)t[n]=Ao(new Map([[n,i]]));return t}function rp(e){let t=new Map,n=new Map;for(let i of Object.keys(e).sort()){let o=e[i];if(!o.ok){n.set(i,o.error);continue}let a=dd(o.value),r=a?.values.get(i);r!==void 0?t.set(i,r):a||n.set(i,"Did not render to a value")}return{values:t,errors:n}}function dd(e){let t;try{t=JSON.parse(e)}catch{return}if(typeof t!="object"||t===null||Array.isArray(t))return;let n=new Map,i=new Set;for(let[o,a]of Object.entries(t))a===null?i.add(o):n.set(o,cd(a));return{values:n,nullKeys:i}}function cd(e){return typeof e=="string"?e:typeof e=="boolean"?e?"true":"false":typeof e=="number"?(Number.isInteger(e)&&Math.abs(e)<1e15,String(e)):JSON.stringify(e)}function sp(e){let t=ld(e),n=[...t.entities.entries()].sort(([i],[o])=>i<o?-1:i>o?1:0).map(([,i])=>({kind:"entity",entityId:i.entityId,displayName:i.displayName,domain:i.domain,...i.iconName!==void 0?{iconName:i.iconName}:{}}));t.document&&n.push({kind:"template",value:t.document});for(let i of kn(e).values())n.push({kind:"list",...i});return n}var I="wrist_assistant/complications";async function pp(e){return e.connection.sendMessagePromise({type:"wrist_assistant/gallery_key"})}async function hp(e){return e.connection.sendMessagePromise({type:`${I}/parts_list`})}async function fp(e,t,n,i){let o={type:`${I}/parts_save`,name:t,text:n};return i!==void 0&&(o.part_id=i),e.connection.sendMessagePromise(o)}async function mp(e,t){return e.connection.sendMessagePromise({type:`${I}/parts_delete`,part_id:t})}async function gp(e,t,n,i={}){return e.connection.sendMessagePromise({type:"call_service",domain:t,service:n,service_data:i})}async function yp(e){let t=await e.connection.sendMessagePromise({type:`${I}/owners`});return En(t),t}async function xp(e,t){return e.connection.sendMessagePromise({type:`${I}/list`,owner_watch_id:t})}async function bp(e,t,n,i,o,a){return e.connection.sendMessagePromise({type:`${I}/preview_save`,owner_watch_id:t,complication_id:n,revision:i,png:o,meta:a})}async function wp(e,t,n,i){return e.connection.sendMessagePromise({type:`${I}/preview_get`,owner_watch_id:t,complication_id:n,revision:i})}async function vp(e,t){return e.connection.sendMessagePromise({type:`${I}/nudge`,owner_watch_id:t})}async function kp(e,t){return e.connection.sendMessagePromise({type:`${I}/watch_status`,owner_watch_id:t})}async function Cp(e,t,n){await e.connection.sendMessagePromise({type:"wrist_assistant/devices/rename",watch_id:t,name:n})}async function Sp(e,t){return e.connection.sendMessagePromise({type:"wrist_assistant/devices/addresses",watch_id:t})}async function Tp(e,t,n){return e.connection.sendMessagePromise({type:"wrist_assistant/devices/set_addresses",watch_id:t,...n})}async function Ap(e,t){return e.connection.sendMessagePromise({type:"wrist_assistant/devices/forget",watch_id:t,force:!0})}async function Ep(e,t){return e.connection.sendMessagePromise({type:"wrist_assistant/devices/end_move_wait",watch_id:t})}async function Fp(e,t,n,i){return e.connection.sendMessagePromise({type:`${I}/save`,owner_watch_id:t,document:n,base_revision:i})}async function Hp(e,t,n,i){return e.connection.sendMessagePromise({type:`${I}/delete`,owner_watch_id:t,complication_id:n,base_revision:i})}async function _p(e,t,n){return e.connection.sendMessagePromise({type:`${I}/history`,owner_watch_id:t,complication_id:n})}async function Lp(e,t,n,i){return e.connection.sendMessagePromise({type:`${I}/history_get`,owner_watch_id:t,complication_id:n,revision:i})}async function Mp(e,t,n,i,o){return e.connection.sendMessagePromise({type:`${I}/history_restore`,owner_watch_id:t,complication_id:n,revision:i,base_revision:o})}var Ge="wrist_assistant/pair";async function Ip(e){return e.connection.sendMessagePromise({type:"config/auth/list"})}async function Rp(e,t){return e.connection.sendMessagePromise({type:`${Ge}/lookup`,code:t})}async function Pp(e,t,n,i={}){return e.connection.sendMessagePromise({type:`${Ge}/confirm`,code:t,...n===void 0?{}:{user_id:n},...i.replace===!0?{replace:!0}:{},...i.allowRemote===!0?{allow_remote:!0}:{}})}async function Np(e,t,n=!1){return e.connection.sendMessagePromise({type:`${Ge}/offer`,...t===void 0?{}:{user_id:t},...n?{replace:!0}:{}})}async function Dp(e,t){return e.connection.sendMessagePromise({type:`${Ge}/offer_status`,offer_id:t})}async function zp(e,t){return e.connection.sendMessagePromise({type:`${Ge}/offer_cancel`,offer_id:t})}var Cn="wrist_assistant/client_certificate";function Sn(e){return e===void 0?{}:{user_id:e}}async function $p(e,t){return e.connection.sendMessagePromise({type:`${Cn}/status`,...Sn(t)})}async function Op(e,t,n,i){return e.connection.sendMessagePromise({type:`${Cn}/put`,pkcs12:t,passphrase:n,...Sn(i)})}async function Vp(e,t){return e.connection.sendMessagePromise({type:`${Cn}/delete`,...Sn(t)})}var re="wrist_assistant/watch_config";async function Bp(e,t,n){return e.connection.sendMessagePromise({type:`${re}/get`,owner_watch_id:t,kind:n})}async function Gp(e){return e.connection.sendMessagePromise({type:`${re}/summary`})}async function Wp(e,t,n,i,o){return e.connection.sendMessagePromise({type:`${re}/save`,owner_watch_id:t,kind:n,base_revision:i,document:o})}var Eo="wrist_assistant/watch_pages";async function Up(e,t,n,i,o,a=!1){return e.connection.sendMessagePromise({type:`${Eo}/link`,source_id:n,targets:[...o],kind:t,units:[...i],replace:a})}async function jp(e){return e.connection.sendMessagePromise({type:`${Eo}/places`})}async function Kp(e,t,n){return e.connection.sendMessagePromise({type:`${re}/history`,owner_watch_id:t,kind:n})}async function Jp(e,t,n,i){return e.connection.sendMessagePromise({type:`${re}/history_entry`,owner_watch_id:t,kind:n,revision:i})}async function qp(e,t,n,i,o){return e.connection.sendMessagePromise({type:`${re}/restore`,owner_watch_id:t,kind:n,revision:i,base_revision:o})}function Xp(e,t,n){return e.connection.subscribeMessage(n,{type:`${re}/subscribe`,owner_watch_id:t})}function Yp(e,t){return e.connection.subscribeMessage(t,{type:`${re}/subscribe_delivery`})}var Tn="wrist_assistant/http_actions";async function Zp(e){return e.connection.sendMessagePromise({type:`${Tn}/get`})}async function Qp(e,t,n){return e.connection.sendMessagePromise({type:`${Tn}/save`,base_revision:t,document:n})}async function eh(e,t,n,i){return e.connection.sendMessagePromise({type:`${Tn}/test`,action:t,global_variables:n,values:i})}var An="wrist_assistant/cameras";async function th(e){return e.connection.sendMessagePromise({type:`${An}/list`})}async function nh(e,t){return e.connection.sendMessagePromise({type:`${An}/save`,...t})}async function ih(e,t,n,i,o){return e.connection.sendMessagePromise({type:`${An}/test`,camera:t,...n===void 0?{}:{title:n},...i===void 0?{}:{message:i},...o===void 0?{}:{devices:[...o]}})}async function oh(e,t){return e.connection.sendMessagePromise({type:"wrist_assistant/watch_voices/get",watch_id:t})}var bt="wrist_assistant/page_images";async function ah(e){return e.connection.sendMessagePromise({type:`${bt}/list`})}async function rh(e,t){return e.connection.sendMessagePromise({type:`${bt}/get`,image_id:t})}async function sh(e,t,n={}){return e.connection.sendMessagePromise({type:`${bt}/upload`,data:t,...n.kind===void 0?{}:{kind:n.kind},...n.label===void 0?{}:{label:n.label},...n.entity_id===void 0?{}:{entity_id:n.entity_id}})}async function lh(e,t){return e.connection.sendMessagePromise({type:`${bt}/delete`,image_id:t})}var We="wrist_assistant/home_map";async function dh(e){return e.connection.sendMessagePromise({type:`${We}/get`})}async function ch(e,t){let n=await e.connection.sendMessagePromise({type:`${We}/get`,rev:t});return n?.not_modified===!0?void 0:n}async function uh(e,t){return e.connection.subscribeMessage(n=>{typeof n?.rev=="number"&&t(n.rev)},{type:`${We}/subscribe`})}async function ph(e,t,n){return e.connection.sendMessagePromise({type:`${We}/save`,doc:t,base_rev:n})}async function hh(e){return e.connection.sendMessagePromise({type:`${We}/scans`})}async function fh(e,t,n){return e.connection.sendMessagePromise({type:`${I}/move_owner`,source_owner_watch_id:t,target_owner_watch_id:n})}function mh(e,t,n){let i={type:`${I}/subscribe`};return t&&(i.owner_watch_id=t),e.connection.subscribeMessage(n,i)}async function gh(e,t){return Object.keys(t).length===0?{}:(await e.connection.sendMessagePromise({type:`${I}/render_values`,templates:t})).results}async function yh(e,t){return e.connection.sendMessagePromise({type:"config_entries/get",domain:t})}async function xh(e){return e.connection.sendMessagePromise({type:"cloud/status"})}async function bh(e,t){return Object.keys(t).length===0?{}:(await e.connection.sendMessagePromise({type:`${I}/history_series`,requests:t})).results}function ud(e){return{entity_id:e.entityId,minutes:e.minutes,points:e.points,...e.mode==="states"?{mode:"states"}:{},...e.gaps?{gaps:!0}:{},...e.entities!==void 0&&e.entities.length>0?{entities:[...e.entities],combine:e.combine??"any"}:{}}}function pd(e){return{entity_id:e.entityId,minutes:e.minutes,period:e.period,type:e.type,...e.gaps?{gaps:!0}:{}}}function wh(e){let t=new Map,n=new Map;for(let[i,o]of Object.entries(e))o.ok&&(t.set(i,o.series),typeof o.readings=="number"&&n.set(i,{readings:o.readings,averaged:o.averaged===!0}));return{series:t,readings:n}}async function vh(e,t){return Object.keys(t).length===0?{}:(await e.connection.sendMessagePromise({type:`${I}/statistics_series`,requests:t})).results}async function kh(e,t){return Object.keys(t).length===0?{}:(await e.connection.sendMessagePromise({type:`${I}/list_items`,requests:t})).results}function Ch(e){let t={};for(let[n,i]of kn(e))t[n]=i;return{requests:t,signature:JSON.stringify(t)}}function Sh(e){let t=new Map;for(let[n,i]of Object.entries(e))i.ok&&t.set(n,JSON.stringify({items:i.items,total:i.total}));return t}function Th(e,t=()=>!0){let n={};for(let o of tn(e))t(o.entityId)&&(n[o.key]=ud(o));let i={};for(let o of nn(e))t(o.entityId)&&(i[o.key]=pd(o));return{history:n,statistics:i,signature:JSON.stringify([n,i])}}function hd(e){switch(e){case"text":return x`<path d="M5 6H19M12 6V19M9 19H15" />`;case"icon":return x`<path d="M12 3.5L14.6 9L20.5 9.7L16.1 13.8L17.3 19.7L12 16.8L6.7 19.7L7.9 13.8L3.5 9.7L9.4 9Z" />`;case"gauge":return x`<path d="M5 17A8 8 0 1 1 19 17" /><path d="M12 13L15.5 9.5" /><circle cx="12" cy="13" r="1.4" />`;case"chart":return x`<path d="M5 19V13" /><path d="M9.7 19V9" /><path d="M14.3 19V15" /><path d="M19 19V5" />`;case"timeline":return x`<rect x="3" y="9" width="6" height="6" rx="1.5" /><rect x="10.5" y="9" width="3.5" height="6" rx="1.5" /><rect x="15.5" y="9" width="5.5" height="6" rx="1.5" />`;case"shape":return x`<rect x="4" y="5" width="16" height="14" rx="3" />`;case"image":return x`<rect x="3.5" y="5" width="17" height="14" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="M20.5 15.5L15.5 11L7 19" />`;case"tap":return x`<path d="M10 12V5.5a1.8 1.8 0 0 1 3.6 0V12" /><path d="M13.6 10.5a1.8 1.8 0 0 1 3.6 0V13" /><path d="M10 11.5a1.8 1.8 0 0 0-3.6 0v3.5a6.6 6.6 0 0 0 13.2 0v-1.5" />`;case"content":return x`<rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="M7 9.5H17M7 13H13" />`;case"look":return x`<circle cx="12" cy="12" r="8.5" /><circle cx="8.5" cy="10.5" r="1.1" /><circle cx="12" cy="8" r="1.1" /><circle cx="15.5" cy="10.5" r="1.1" /><path d="M12 20.5a2.5 2.5 0 0 0 0-5h-1a1.8 1.8 0 0 1 0-3.6" />`;case"list":return x`<circle cx="5.5" cy="7" r="1.6" /><circle cx="5.5" cy="12" r="1.6" /><circle cx="5.5" cy="17" r="1.6" /><path d="M10 7H19M10 12H19M10 17H19" />`;case"chartDots":return x`<path d="M4 16L10 10L14 13L20 7" /><circle cx="4" cy="16" r="1.8" /><circle cx="10" cy="10" r="1.8" /><circle cx="14" cy="13" r="1.8" /><circle cx="20" cy="7" r="1.8" />`;case"chartGrid":case"menu":return x`<path d="M4 7H20M4 12H20M4 17H20" />`;case"pencil":return x`<path d="M15.5 4.5L19.5 8.5L9 19H5V15Z" /><path d="M13 7L17 11" />`;case"note":return x`<path d="M14 3.5H7A2 2 0 0 0 5 5.5V18.5A2 2 0 0 0 7 20.5H17A2 2 0 0 0 19 18.5V8.5Z" /><path d="M14 3.5V8.5H19" /><path d="M8.5 13H15.5M8.5 16.5H13" />`;case"chartTimes":case"imageTime":case"clock":return x`<circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12L15 14" />`;case"states":return x`<path d="M6 4V9.5A2.5 2.5 0 0 0 8.5 12H15.5A2.5 2.5 0 0 1 18 14.5V20" /><circle cx="6" cy="4" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M6 20V14" />`;case"place":return x`<path d="M12 3V6.5M12 17.5V21M3 12H6.5M17.5 12H21" /><circle cx="12" cy="12" r="4.5" />`;case"layers":return x`<path d="M12 4L20 8.5L12 13L4 8.5Z" /><path d="M4 12.5L12 17L20 12.5" /><path d="M4 16.5L12 21L20 16.5" />`;case"radial":return x`<circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="4.5" r="1.8" /><circle cx="19.5" cy="12" r="1.8" /><circle cx="12" cy="19.5" r="1.8" /><circle cx="4.5" cy="12" r="1.8" /><circle cx="17.3" cy="6.7" r="1.4" /><circle cx="6.7" cy="17.3" r="1.4" />`;case"pages":return x`<rect x="3" y="7" width="12" height="13" rx="2" /><path d="M8 4h11a2 2 0 0 1 2 2v11" />`;case"grip":return x`<circle cx="9" cy="6" r="1.3" /><circle cx="15" cy="6" r="1.3" /><circle cx="9" cy="12" r="1.3" /><circle cx="15" cy="12" r="1.3" /><circle cx="9" cy="18" r="1.3" /><circle cx="15" cy="18" r="1.3" />`;case"chevron":return x`<path d="M6 9L12 15L18 9" />`;case"plus":return x`<path d="M12 5V19M5 12H19" />`;case"braces":return x`<path d="M9 4.5C6.9 4.5 6.3 5.55 6.3 7.5v2.4c0 1.2-.75 2.1-2.1 2.1 1.35 0 2.1.9 2.1 2.1v2.4c0 1.95.6 3 2.7 3" /><path d="M15 4.5c2.1 0 2.7 1.05 2.7 3v2.4c0 1.2.75 2.1 2.1 2.1-1.35 0-2.1.9-2.1 2.1v2.4c0 1.95-.6 3-2.7 3" />`;case"link":return x`<path d="M10.2 13.8L13.8 10.2" /><path d="M10.8 6.9l1.35-1.35a3.6 3.6 0 0 1 5.1 5.1l-1.35 1.35" /><path d="M13.2 17.1l-1.35 1.35a3.6 3.6 0 0 1-5.1-5.1l1.35-1.35" />`;case"info":return x`<circle cx="12" cy="12" r="8.5" /><path d="M12 11V16.5" /><path d="M12 7.6V7.8" />`;case"globe":return x`<circle cx="12" cy="12" r="8.5" /><path d="M3.5 12H20.5" /><path d="M12 3.5c2.5 3 2.5 14 0 17M12 3.5c-2.5 3-2.5 14 0 17" />`;case"download":return x`<path d="M12 4V15" /><path d="M7 10L12 15L17 10" /><path d="M5 20H19" />`;case"check":return x`<path d="M5 12.5L9.5 17L19 7.5" />`;case"arrow":return x`<path d="M5 12H19" /><path d="M13 6L19 12L13 18" />`;case"guides":return x`<path d="M12 3V21" /><rect x="4" y="6" width="8" height="4.5" rx="1.3" /><rect x="12" y="13.5" width="8" height="4.5" rx="1.3" />`;case"paste":return x`<rect x="6" y="4.5" width="12" height="16" rx="2" /><path d="M9 4.5V3.5H15V4.5" /><path d="M9 11H15M9 15H13" />`;case"watch":return x`<rect x="6" y="6.5" width="12" height="11" rx="3" /><path d="M9 6.5L9.6 3H14.4L15 6.5M9 17.5L9.6 21H14.4L15 17.5" />`;case"phone":return x`<rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M10.5 5.5H13.5" />`;case"qr":return x`<rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14H16.5V16.5M20 14V14.01M14 20H14.01M17.5 20H20V17.5" />`;case"keyboard":return x`<rect x="2.5" y="6" width="19" height="12" rx="2.5" /><path d="M6.5 10H6.51M10 10H10.01M14 10H14.01M17.5 10H17.51M8 14.5H16" />`;case"foldAll":return x`<path d="M4 12H20M8.5 3.5L12 7L15.5 3.5M8.5 20.5L12 17L15.5 20.5" />`;case"unfoldAll":return x`<path d="M4 12H20M8.5 7L12 3.5L15.5 7M8.5 17L12 20.5L15.5 17" />`;case"compact":return x`<path d="M4 6.5H20M4 12H20M4 17.5H20" />`;case"expanded":return x`<rect x="3.5" y="4" width="17" height="7" rx="1.8" /><rect x="3.5" y="13" width="17" height="7" rx="1.8" /><path d="M6.5 8H13M6.5 17H13" />`;case"grid":return x`<rect x="3.5" y="4" width="7.5" height="7" rx="1.6" /><rect x="13" y="4" width="7.5" height="7" rx="1.6" /><rect x="3.5" y="13" width="7.5" height="7" rx="1.6" /><rect x="13" y="13" width="7.5" height="7" rx="1.6" />`;case"lock":return x`<rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7.5a4 4 0 0 1 8 0V11" />`;case"unlock":return x`<rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7" />`;case"folder":return x`<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5H9.5L11.5 7.5H18.5A2 2 0 0 1 20.5 9.5V17A2 2 0 0 1 18.5 19H5.5A2 2 0 0 1 3.5 17Z" />`;case"ungroup":return x`<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5H9.5L11.5 7.5H18.5A2 2 0 0 1 20.5 9.5V17A2 2 0 0 1 18.5 19H5.5A2 2 0 0 1 3.5 17Z" /><path d="M9 13.5H15" />`;case"up":return x`<path d="M6 14L12 8L18 14" />`;case"down":return x`<path d="M6 10L12 16L18 10" />`;case"left":return x`<path d="M14 6L8 12L14 18" />`;case"right":return x`<path d="M10 6L16 12L10 18" />`;case"show":return x`<path d="M2.5 12C5.5 7 8.7 5.5 12 5.5C15.3 5.5 18.5 7 21.5 12C18.5 17 15.3 18.5 12 18.5C8.7 18.5 5.5 17 2.5 12Z" />
        <circle cx="12" cy="12" r="2.8" />`;case"hide":return x`<path d="M2.5 12C5.5 7 8.7 5.5 12 5.5C15.3 5.5 18.5 7 21.5 12C18.5 17 15.3 18.5 12 18.5C8.7 18.5 5.5 17 2.5 12Z" />
        <circle cx="12" cy="12" r="2.8" />
        <path d="M4 20L20 4" />`;case"duplicate":return x`<rect x="9" y="9" width="12" height="12" rx="2.5" />
        <path d="M15 9V5.5A2.5 2.5 0 0 0 12.5 3H5.5A2.5 2.5 0 0 0 3 5.5V12.5A2.5 2.5 0 0 0 5.5 15H9" />`;case"delete":return x`<path d="M4.5 7H19.5" />
        <path d="M9.5 7V4.5H14.5V7" />
        <path d="M6.5 7L7.4 19.6A1.5 1.5 0 0 0 8.9 21H15.1A1.5 1.5 0 0 0 16.6 19.6L17.5 7" />
        <path d="M10.2 11V17M13.8 11V17" />`;case"close":return x`<path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" />`;case"reset":return x`<path d="M4.5 12A7.5 7.5 0 1 0 7 6.4" />
        <path d="M4 3.5V7H7.5" />`;case"search":return x`<circle cx="10.8" cy="10.8" r="6.3" /><path d="M15.4 15.4L20 20" />`;case"undo":return x`<path d="M9 14L4 9L9 4" /><path d="M4 9H15A5 5 0 0 1 15 19H12" />`;case"redo":return x`<path d="M15 14L20 9L15 4" /><path d="M20 9H9A5 5 0 0 0 9 19H12" />`;case"expand":return x`<path d="M15 3H21V9M9 21H3V15M21 3L14 10M3 21L10 14" />`;case"checklist":return x`<rect x="3" y="4" width="7" height="7" rx="1.8" /><path d="M4.9 7.4L6.3 8.8L8.4 6.4" />
        <rect x="3" y="13" width="7" height="7" rx="1.8" /><path d="M4.9 16.4L6.3 17.8L8.4 15.4" />
        <path d="M13.5 7.5H21M13.5 16.5H21" />`;case"home":return x`<path d="M4 11.5L12 4.5L20 11.5" /><path d="M6.5 9.5V19.5H17.5V9.5" /><path d="M10.2 19.5V14.8H13.8V19.5" />`;case"thumbSmall":return x`<rect x="3" y="9" width="6" height="6" rx="1.5" /><path d="M12.5 12H21" />`;case"thumbMedium":return x`<rect x="3" y="6.5" width="10" height="11" rx="2" /><path d="M16.5 12H21" />`;case"thumbLarge":return x`<rect x="3" y="4" width="14" height="16" rx="2.5" /><path d="M19.5 12H21" />`;case"alignLeft":return x`<path d="M4 3V21" /><rect x="8" y="6" width="11" height="4" rx="1" /><rect x="8" y="14" width="6" height="4" rx="1" />`;case"alignCenterX":return x`<path d="M12 3V6M12 10V14M12 18V21" /><rect x="5" y="6" width="14" height="4" rx="1" /><rect x="8" y="14" width="8" height="4" rx="1" />`;case"alignRight":return x`<path d="M20 3V21" /><rect x="5" y="6" width="11" height="4" rx="1" /><rect x="10" y="14" width="6" height="4" rx="1" />`;case"alignTop":return x`<path d="M3 4H21" /><rect x="6" y="8" width="4" height="11" rx="1" /><rect x="14" y="8" width="4" height="6" rx="1" />`;case"alignCenterY":return x`<path d="M3 12H6M10 12H14M18 12H21" /><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="8" width="4" height="8" rx="1" />`;case"alignBottom":return x`<path d="M3 20H21" /><rect x="6" y="5" width="4" height="11" rx="1" /><rect x="14" y="10" width="4" height="6" rx="1" />`;case"alignCenter":return x`<rect x="7" y="7" width="10" height="10" rx="1.5" /><path d="M12 3V7M12 17V21M3 12H7M17 12H21" />`;case"mic":return x`<rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" /><path d="M12 18V20.5" />`;case"sliders":return x`<path d="M4 8H11M15 8H20M4 16H7M11 16H20" /><circle cx="13" cy="8" r="2" /><circle cx="9" cy="16" r="2" />`;case"share":return x`<path d="M12 15V3M7.5 7.5L12 3L16.5 7.5" /><path d="M5 12V19.5H19V12" />`;case"more":return x`<circle cx="6" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="18" cy="12" r="1.3" />`}}function Fo(e){return Q`<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${hd(e)}</svg>`}var Ho=T`
      background:
        linear-gradient(var(--lo-fill), var(--lo-fill)) padding-box,
        linear-gradient(140deg, var(--c) 0%, color-mix(in srgb, var(--c) 33%, transparent) 30%,
          var(--lo-mid) 62%, color-mix(in srgb, var(--c) 25%, transparent) 100%) border-box;
      border: 1.5px solid transparent;
`,Ue=T`
      background: var(--lo-fill);
      border: 1px solid color-mix(in srgb, var(--c) 60%, var(--wa-card));
`,_o=T`
    /* The header is a bar of its own: a step darker than the cards, one
       hairline under it, and a small gap before the columns. */
    header, .wa-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 8px;
      min-height: 46px;
      background: var(--wa-top);
      color: var(--wa-ink);
      flex-wrap: wrap;
      position: relative;
      flex: none;
      z-index: 20;
    }
    header .spacer, .wa-bar .spacer { flex: 1; }
    .toolbar { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
    /* Top bar: the way back and what is open at the left, then the save
       status, Save, Share, ··· and the editor switches. */
    header, .wa-bar { gap: 6px; min-height: 46px; border-bottom: 1px solid var(--wa-line); margin-bottom: 6px; }
    .picker > button.tb-browse {
      --c: var(--wa-hue-blue); --lo-fill: var(--wa-card); --lo-mid: var(--wa-go-mid);
      min-width: 0; max-width: none; height: 28px; gap: 7px; padding: 0 9px 0 10px; font-size: 13px; font-weight: 600;
      border-radius: 999px; box-shadow: none;
      ${Ue}
    }
    .picker > button.tb-browse:hover { --lo-fill: var(--wa-hover); box-shadow: none; }
    .picker > button.tb-browse:focus-visible { box-shadow: var(--wa-ring); }
    .picker > button.tb-browse svg { width: 14px; height: 14px; }
    .tb-browse .tb-browse-l { color: var(--wa-ink); }
    /* The hairline between Browse and the buttons that make a new one. */
    .tb-div { width: 1px; height: 18px; margin: 0 4px; flex: none; background: var(--wa-line-strong); }
    .tb-name {
      display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 8px; min-width: 0;
      border-radius: 7px; border: 1px solid transparent; cursor: text;
    }
    .tb-name:hover { border-color: var(--wa-line); }
    .tb-name:focus-within { border-color: var(--wa-accent); box-shadow: var(--wa-ring); }
    .tb-name > input.tb-name-input[type=text],
    .tb-name > input.tb-name-input[type=text]:hover,
    .tb-name > input.tb-name-input[type=text]:focus-visible {
      font: inherit; font-family: var(--wa-head-font, inherit); font-size: 17px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.01em; color: var(--wa-ink); min-height: 0; padding: 0;
      border: 0; background: transparent; box-shadow: none; outline: none;
      field-sizing: content; min-width: 7ch; max-width: 280px;
    }
    .tb-name > input.tb-name-input:disabled { opacity: 1; cursor: default; }
    .tb-pen { font-size: 11px; color: var(--wa-muted); opacity: .6; }
    .tb-pill {
      display: inline-flex; align-items: center; height: 22px; padding: 0 9px; border-radius: 999px; min-width: 0; max-width: 300px;
      font-size: 11.5px; font-weight: 500; color: var(--wa-muted); background: var(--wa-panel);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    header button.icon.tb-icon, .wa-bar button.icon.tb-icon { width: 30px; height: 30px; }
    header button.icon.tb-icon svg.ui-icon, .wa-bar button.icon.tb-icon svg.ui-icon { width: 16px; height: 16px; }
    /* Where the home has got to: a dot and its words in the dot's color,
       with no pill round them. */
    .tb-sync {
      display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 4px; min-width: 0; max-width: 380px;
      border-radius: 6px; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; border: 0; background: none;
    }
    .tb-sync .tb-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: currentColor; }
    .tb-sync-l { overflow: hidden; text-overflow: ellipsis; }
    .tb-sync-n { flex: none; font-weight: 500; color: var(--wa-muted); }
    .tb-sync.ok { color: var(--wa-green); }
    .tb-sync.warn { color: var(--wa-amber); }
    .tb-sync.err { color: var(--wa-need, var(--error-color, #db4437)); }
    .tb-sync.quiet { color: var(--wa-muted); }
    .tb-sync.sending .tb-dot { animation: wa-pulse 1.2s ease-in-out infinite; }
    @keyframes wa-pulse { 50% { opacity: .3; } }
    @media (prefers-reduced-motion: reduce) { .tb-sync.sending .tb-dot { animation: none; } }
    button.tb-btn {
      font: inherit; font-size: 13px; font-weight: 600; height: 28px; padding: 0 11px; border-radius: 999px; cursor: pointer; flex: none;
      border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-ink); white-space: nowrap;
    }
    button.tb-btn:hover:not(:disabled) { background: var(--wa-hover); border-color: color-mix(in srgb, var(--wa-ink) 34%, var(--wa-card)); }
    button.tb-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.tb-btn.tb-more { padding: 0 9px; letter-spacing: .08em; }
    /* Whether the work is saved, the one place it is said: muted once saved,
       amber with a dot while there are changes (or Save refuses them), red
       with a dot for an error. */
    .tb-saved {
      display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 300px;
      font-size: 12px; color: var(--wa-muted); white-space: nowrap; padding: 0 4px;
    }
    .tb-saved-l { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .tb-saved-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; background: currentColor; }
    .tb-saved.warn { color: var(--wa-amber); font-weight: 500; }
    .tb-saved.err { color: var(--error-color, #db4437); font-weight: 500; }
    /* After a save: where it has got to, one line. Amber when the reader has
       to do something (open the watch app). It stays when the bar stacks,
       on the second row, since on a phone it is the only place it is said. */
    .tb-after {
      font-size: 12px; color: var(--wa-muted); white-space: nowrap; padding: 0 4px;
      min-width: 0; max-width: 340px; overflow: hidden; text-overflow: ellipsis;
    }
    .tb-after.warn { color: var(--wa-amber); font-weight: 500; }
    header.stacked > .tb-after, .wa-bar.stacked > .tb-after { order: 2; }
    /* Stacked, "Saved 3 min ago" gives way, but changes and errors keep
       their line on the second row: it is the only place they are said. */
    header.stacked .tb-saved:not(.warn):not(.err), header.stacked .tb-pen, header.stacked > .tb-div,
    .wa-bar.stacked .tb-saved:not(.warn):not(.err), .wa-bar.stacked .tb-pen, .wa-bar.stacked > .tb-div { display: none; }
    header.stacked > .tb-saved, .wa-bar.stacked > .tb-saved { order: 2; }
    /* Stacked (a phone, or a narrow window), the bar is two tidy rows rather
       than three ragged ones: what is done to the draft on top (Browse, undo,
       redo, Save, help), and where it has got to underneath (the sync pill,
       Share, ···). The pill keeps its words whole. The empty ::after is the line break: a full
       width item of no height, so the rows carry their own margins instead
       of a row gap that would count it twice. */
    header.stacked, .wa-bar.stacked { row-gap: 0; padding-block: 4px; }
    /* A dialog drawn in the bar keeps the margin that centres it. */
    header.stacked > :not(dialog), .wa-bar.stacked > :not(dialog) { margin-block: 4px; }
    header.stacked::after, .wa-bar.stacked::after { content: ""; order: 1; flex: 0 0 100%; height: 0; margin: 0; }
    header.stacked > .tb-sync, header.stacked > button.tb-btn:not(.tb-more), header.stacked > .side-menu,
    .wa-bar.stacked > .tb-sync, .wa-bar.stacked > button.tb-btn:not(.tb-more) { order: 2; }
    /* A watch screen's bar keeps its buttons together on top (···, Save and
       the help) and puts the words under them: where the copy has got to, or
       why Save is grey, wrapping whole across the row rather than cut. Left
       on the lower row alone, ··· read as a stray. */
    .wa-bar.stacked > :is(.tb-why, .nw-why, .tb-after) {
      order: 2; flex: 1 1 100%; max-width: none; white-space: normal; overflow: visible; overflow-wrap: anywhere;
    }
    /* The pill never shrinks under its words: when the row is too full it
       takes a row of its own, and only past a whole row is its note cut. */
    header.stacked > .tb-sync, .wa-bar.stacked > .tb-sync { flex: 1 0 auto; max-width: 100%; }
    header.stacked .tb-sync-l, .wa-bar.stacked .tb-sync-l { flex: none; }
    header.stacked .tb-sync-n, .wa-bar.stacked .tb-sync-n { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    /* Home Assistant's own menu, which a phone hides behind this button. */
    header button.icon.tb-menu, .wa-bar button.icon.tb-menu { margin-left: -6px; }
    /* The buttons that move between the editors (Pages, Menus, Watch, and
       Back to complications): an icon and a word. The hooks that draw them
       carry the same two rules; these are here so an editor's own bar gets
       them without the hook's sheet. */
    button.tb-btn.tb-pages, button.tb-btn.tb-menus, button.tb-btn.tb-watch, button.tb-btn.tb-back {
      display: inline-flex; align-items: center; gap: 6px; padding: 0 11px 0 9px;
    }
    button.tb-btn.tb-pages svg.ui-icon, button.tb-btn.tb-menus svg.ui-icon,
    button.tb-btn.tb-watch svg.ui-icon, button.tb-btn.tb-back svg.ui-icon { width: 14px; height: 14px; }
`,Lo=T`
    .picker { position: relative; }
    .picker > button {
      display: inline-flex; align-items: center; gap: 10px; font: inherit; font-size: 13px; font-weight: 700;
      height: 34px; padding: 0 10px 0 8px; border-radius: 999px; cursor: pointer; color: var(--wa-ink);
      border: 0; box-shadow: 0 0 0 1px var(--wa-line-strong); background: var(--wa-card); min-width: 250px; max-width: 380px;
      transition: box-shadow .12s ease-out, background-color .12s ease-out;
    }
    .picker > button:hover { box-shadow: 0 0 0 1px var(--wa-ink); }
    .picker > button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .picker > button svg { width: 16px; height: 16px; opacity: .7; }
`,Mo=T`
    button.help {
      font: inherit; font-size: 13px; font-weight: 600; width: 28px; height: 28px; border-radius: 50%; cursor: pointer;
      display: inline-grid; place-items: center; padding: 0;
      border: 0; background: var(--wa-card); color: var(--wa-ink);
      transition: background-color .12s ease-out, color .12s ease-out;
    }
    button.help:hover { background: var(--wa-hover); color: var(--wa-ink); }
    button.help:focus-visible { outline: none; box-shadow: var(--wa-ring); }
`,Io=T`
    /* Three columns with a draggable gutter between each pair. The side widths
       come in as custom properties already fitted to the measured panel width
       (see columnFit), and every track can shrink to zero here, so the grid
       itself can never be wider than the panel and clip a column. */
    .layout {
      display: grid;
      grid-template-columns: var(--wa-left, 300px) 8px minmax(0, 1fr) 8px var(--wa-right, 360px);
      /* The 8px drag gutters are the space between the columns, with no gap
         beside them: an 8px gap on each side as well left about 24px between
         cards, which read as three loose panels rather than one editor
         (Jesse, 2026-09-24). The cards stand on the page ground itself. */
      column-gap: 0;
      row-gap: 6px;
      padding: 0 6px;
      /* The editor is exactly one viewport tall: the grid takes whatever the
         header and the footer leave, and each column scrolls inside it. A long
         inspector used to stretch the page, which pushed the two lists under
         the canvas below the fold in every other column. */
      flex: 1 1 0;
      min-height: 0;
      overflow: hidden;
    }
    .gutter {
      align-self: stretch; cursor: col-resize; border-radius: 4px;
      background: transparent; position: relative; touch-action: none;
    }
    .gutter::after {
      content: ""; position: absolute; inset: 0 3px; border-radius: 2px;
      background: var(--wa-line); opacity: 0; transition: opacity .12s ease-out;
    }
    .gutter:hover::after, .gutter.dragging::after { background: var(--wa-accent); opacity: 1; }
    .layout.cols-2 {
      grid-template-columns: var(--wa-left, 300px) 8px minmax(0, 1fr);
      overflow: auto;
    }
    .layout.cols-2 > .column.inspector { grid-column: 1 / -1; }
    .layout.cols-2 > .gutter.right { display: none; }
    .layout.bare { grid-template-columns: minmax(0, 1fr); overflow: auto; }
    /* The Complications list starts where Pages, Status pages and Menus do. */
    .layout.bare:has(.cl-page) { padding-left: 0; padding-right: 0; }
    .layout.cols-1 { grid-template-columns: minmax(0, 1fr); overflow: auto; }
    .layout.cols-1 > .column { grid-column: auto; }
    .layout.cols-1 > .gutter { display: none; }
    .column { min-height: 0; overflow-y: auto; overflow-x: hidden; scrollbar-width: thin; scrollbar-gutter: stable; }
    /* A scroll box says when there is more behind its edges: a short fade in
       the box's own ground, drawn by a sticky pseudo-element that cancels its
       own height with a negative margin, so nothing shifts when it appears.
       The attributes are set by the ScrollFades helper on scroll and on
       resize; in the stacked modes the boxes never scroll, so they never
       arrive and the fades never draw. */
    .column.inspector { --wa-fade: var(--wa-bg); --wa-fade-gap: 0px; }
    /* The fade gap is the list's own row gap, so the two zero-height fade
       pieces take up no room at either end. At 2px against a 4px gap they
       left a 2px strip over the Background tray. */
    .layers { --wa-fade: var(--wa-card); --wa-fade-gap: 4px; }
    /* A corner with curved text on: the layers stay editable, but read as off. */
    .layers.skipped { opacity: .45; }
    /* A corner's Bezel and Curved text rows, over its layers: the bezel is the
       outermost part of the corner and the curved text sits in front. */
    .corner-set { flex: none; display: flex; flex-direction: column; gap: 4px; padding: 4px 10px 0; }
    .corner-set .layer .grip { cursor: default; }
    .corner-set .thumb svg, .corner-split .thumb svg { width: 100%; height: 100%; display: block; }
    /* What fills the inside of a corner, under a hairline below the Bezel row:
       Curved text on the left, Layers on the right, "or" on the line between.
       The watch shows one and never both; the side not picked is dimmed. */
    .corner-split {
      display: grid; grid-template-columns: minmax(0, 1fr) 22px minmax(0, 1fr);
      margin: 8px 10px 0; padding-top: 8px; border-top: 1px solid var(--wa-line); flex: 0 1 auto; min-height: 0;
    }
    .cs-why { grid-column: 1 / -1; margin: 0 4px 8px; font-size: 11px; line-height: 1.45; color: var(--wa-muted); }
    .cs-col { display: flex; flex-direction: column; gap: 4px; min-width: 0; min-height: 0; }
    .cs-col.off > :not(.cs-head) { opacity: .45; }
    .cs-col > .layers { padding: 0; }
    .cs-or { position: relative; display: flex; align-items: center; justify-content: center; }
    .cs-or::before { content: ""; position: absolute; top: 0; bottom: 0; left: 50%; border-left: 1px solid var(--wa-line); }
    .cs-or span { position: relative; padding: 3px 0; background: var(--wa-card); font-size: 10px; color: var(--wa-muted); }
    .cs-head {
      display: flex; align-items: center; gap: 6px; padding: 2px 4px 4px; border: 0; background: none;
      font: inherit; font-size: 12px; font-weight: 600; color: var(--wa-muted); text-align: left; cursor: pointer;
    }
    .cs-head:hover:not(:disabled):not(.on) { color: var(--wa-ink); }
    .cs-head:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }
    .cs-head.on { color: var(--wa-ink); cursor: default; }
    .cs-dot { flex: none; box-sizing: border-box; width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid currentColor; }
    .cs-head.on .cs-dot { border-color: var(--wa-ink); background: radial-gradient(circle, var(--wa-ink) 0 2.5px, transparent 3px); }
    .cs-empty {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-height: 72px; padding: 8px;
      border: 1px dashed var(--wa-line-strong); border-radius: var(--wa-r-sm); background: none;
      font: inherit; font-size: 11px; color: var(--wa-muted); text-align: center; cursor: pointer;
    }
    .cs-empty:hover:not(:disabled) { color: var(--wa-ink); border-color: var(--wa-ink); }
    .cs-empty:disabled { cursor: default; }
    .cs-pic { display: block; width: 40px; height: 30px; }
    .cs-pic svg { display: block; width: 100%; height: 100%; }
    .cs-pic.bulb { width: 26px; height: 26px; }
    .column.canvas { --wa-fade: var(--wa-bg); --wa-fade-gap: 8px; }
    /* No scroll bar is ever drawn between the canvas and the inspector. The
       canvas column still scrolls (wheel, trackpad, keys) when a short window
       leaves it less room than its card's floor, and the edge fades above say
       so; the bar itself sat in the gap beside the inspector's own. The
       stage inside it gets the same treatment in the canvas sheet. */
    .column.canvas { scrollbar-width: none; }
    .column.canvas::-webkit-scrollbar { display: none; width: 0; height: 0; }
    .column.inspector::before, .column.inspector::after,
    .layers::before, .layers::after,
    .column.canvas::before, .column.canvas::after {
      content: ""; display: block; flex: none; height: 0; z-index: 4; pointer-events: none;
    }
    .column.inspector::before, .layers::before, .column.canvas::before {
      position: sticky; top: 0; margin-bottom: calc(-1 * var(--wa-fade-gap));
    }
    .column.inspector::after, .layers::after, .column.canvas::after {
      position: sticky; bottom: 0; margin-top: calc(-1 * var(--wa-fade-gap));
    }
    [data-more-above]::before {
      height: 28px; margin-bottom: calc(-28px - var(--wa-fade-gap));
      background: linear-gradient(to bottom, var(--wa-fade), transparent);
    }
    [data-more-below]::after {
      height: 28px; margin-top: calc(-28px - var(--wa-fade-gap));
      background: linear-gradient(to top, var(--wa-fade), transparent);
    }
    /* Stacked, the whole layout scrolls as one page again, so a column that
       owns its own scrollbar in three columns must give it up here. */
    .layout.cols-1 .column.left, .layout.cols-1 .column.canvas, .layout.cols-1 .column.inspector,
    .layout.cols-2 .column.inspector { overflow: visible; min-height: auto; }
    .layout.cols-1 .column.left .card.layers-card { flex: none; }
    .layout.cols-1 .layers { overflow: visible; }
    /* Stacked, the three columns become one page, and the page is read top to
       bottom rather than left to right. In column order that page opened with
       Add a layer, and the face the whole editor is about came 1730px down,
       past Pages, past every layer row: two and a half phone screens of
       scrolling before you could see what you were drawing. Reported by a
       user on Discord, "Layout on mobile", 2026-09-20.
       The order here is the order of the question being asked: what am I
       drawing and where does it land, what does the thing I just picked do,
       and only then the lists that feed it. */
    .layout.cols-1 > .column.canvas { order: 1; }
    .layout.cols-1 > .column.inspector { order: 2; }
    .layout.cols-1 > .column.left { order: 3; }
`,Ro=T`
    /* One card shape everywhere: white paper, the skin's middle corner, a
       hairline drawn as a ring rather than a border, so nothing inside has
       to account for a border box, and the soft shadow a card rests on. */
    .card {
      background: var(--wa-card);
      border: 0;
      border-radius: var(--wa-r-md);
      box-shadow: 0 0 0 1px var(--wa-line), var(--wa-shadow-card, 0 0 transparent);
      padding: 10px 12px 12px;
    }
`,Po=T`
    /* Layers: one row per layer, colored by kind, the shape pinned last.
       The picture size is a variable on the list, set by the S/M/L control in
       the card's title bar, so one change resizes every row's picture and the
       column that holds it. */
    /* Only as tall as its rows, so the shape row sits right under the last
       layer; it shrinks and scrolls once the card runs out of room. */
    .layers {
      display: flex; flex-direction: column; gap: 4px; flex: 0 1 auto; min-height: 0;
      overflow-y: auto; overflow-x: hidden; scrollbar-width: thin;
    }
    /* Every row is its own box: a field-grey ground one step off the card,
       with no edge. The gap between rows is what parts them, and the
       selection speaks louder, in its own blue. */
    .layer {
      display: grid; grid-template-columns: 0 var(--thumb-w) minmax(0, 1fr) auto; align-items: center; gap: 8px;
      min-height: 44px; padding: 0 6px 0 4px; border-radius: var(--wa-r-sm);
      /* The list is a scrolling flex column: without this, expanded rows
         shrink to their minimum and their lines pile on top of each other. */
      flex: none;
      border: 0 solid transparent; background-clip: padding-box;
      background: var(--wa-field);
      box-shadow: none;
      cursor: pointer; user-select: none; position: relative; font-size: 13px;
      /* Hover and selection change at once; only the drop slot animates. */
      transition: border-top-width .1s ease-out, border-bottom-width .1s ease-out;
    }
    /* A group's members wear the same ground as every other row: the group's
       box already says they are nested (Jesse, 2026-09-24). */
    .layer:hover { background: var(--wa-hover); box-shadow: none; }
    /* The row under the pointer, which the preview is showing: the picked
       outline only. The fill stays for the real selection below. */
    .layer.peek { box-shadow: inset 0 0 0 1px var(--wa-pick-line); }
    /* The face hover's row: one ring for the whole list, sliding from row to
       row and fading out where it stands when the hover ends. */
    .layers { position: relative; }
    .face-ring {
      position: absolute; top: 0; left: 0; z-index: 3; pointer-events: none; opacity: 0;
      box-shadow: inset 0 0 0 1.5px var(--wa-pick-line), 0 0 0 3px color-mix(in srgb, var(--wa-pick-line) 18%, transparent);
      transition: transform .16s cubic-bezier(.2, .8, .2, 1), width .16s cubic-bezier(.2, .8, .2, 1), height .16s cubic-bezier(.2, .8, .2, 1), opacity .22s ease-out;
    }
    .face-ring.on { opacity: 1; transition-duration: .16s, .16s, .16s, .1s; }
    .face-ring.jump { transition: none; }
    @media (prefers-reduced-motion: reduce) { .face-ring { transition: opacity .1s linear; } }
    /* The selected row: a deep blue ground, a thin blue edge, ink text and
       pale blue row buttons, the same wherever a row is selected, so the
       kinds' colors and the group boxes never fight the selection. */
    .layer.hl {
      background: var(--wa-pick-bg); color: var(--wa-ink);
      box-shadow: inset 0 0 0 1px var(--wa-pick-line);
    }
    .layer.hl .name b { font-weight: 700; }
    .layer.hl .name small { color: var(--wa-ink); }
    .layer.hl .acts button.icon { color: var(--wa-pick-ink); opacity: 1; }
    .layer:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .layer.lit { background: var(--wa-sel-bg); box-shadow: inset 0 0 0 1px var(--wa-pick-line); }
    /* A member of the selected group: a faint wash of the selection, without
       its edge, so the group reads as one block. */
    .layer.held { background: color-mix(in srgb, var(--wa-pick-bg) 55%, var(--wa-field)); }
    /* The drag grips are gone: the whole row drags, and one line under the
       Layers header says so. The grip keeps a zero-width column so the rest
       of the row's grid stays as it was. */
    .layer .grip { visibility: hidden; overflow: hidden; width: 0; }
    /* The layer's own picture, cropped to it, on the black face. The rounded
       black well is the picture's frame, so an empty thumb still reads as a
       slot rather than a hole. */
    .layer .thumb {
      width: var(--thumb-w); height: var(--thumb-h); border-radius: 5px; overflow: hidden; flex: none;
      background: #000; border: 0; box-sizing: border-box; display: block;
    }
    .layer .thumb svg { display: block; width: 100%; height: 100%; }
    /* The whole-complication tap row draws nothing, so it keeps the column the
       other rows line up on and shows no black tile where a picture would be. */
    .layer .thumb.blank { background: none; }
    /* A see-through Background: the checkerboard design apps use for "no
       fill", so the row does not read as a picture that failed to draw. The
       picture on top leaves the face unpainted (clearFace) and draws only a
       border, if there is one. */
    .layer .thumb.clear {
      background: repeating-conic-gradient(var(--wa-dark-check-a, #d8d8de) 0% 25%, var(--wa-dark-check-b, #f2f2f5) 0% 50%) 0 0 / 10px 10px;
    }
    /* The picture inside is an <svg class="thumb">, so the black well above
       lands on it too and would cover the checkerboard. */
    .layer .thumb.clear > svg { background: none; }
    .layer.dim .thumb { opacity: .6; }
    .layer .name { display: flex; flex-direction: column; min-width: 0; gap: 1px; }
    .layer .name b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 6px; }
    .layer .name .glyph { display: inline-grid; place-items: center; width: 18px; height: 18px; flex: none; }
    .layer .name .glyph svg { width: 16px; height: 16px; display: block; }
    .layer .name small { color: var(--wa-muted); font-size: 12px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .layer .name small .val-tok { color: var(--wa-val); }
    .layer .kind { font-size: 12px; font-weight: 500; letter-spacing: 0; text-transform: none; color: var(--wa-muted); }
    .layer.dim .name b { opacity: .55; }
    .layer .right { display: flex; align-items: center; gap: 2px; }
    .layer .badges { display: inline-flex; gap: 4px; }
    .badge {
      display: inline-flex; align-items: center; height: 20px; padding: 0 7px; border-radius: 6px;
      font-size: 11px; font-weight: 600; letter-spacing: 0; white-space: nowrap;
      background: color-mix(in srgb, var(--wa-ink) 8%, transparent); color: var(--wa-muted);
    }
    .badge.tap { color: var(--wa-hue-red); background: color-mix(in srgb, var(--wa-hue-red) 14%, transparent); }
    /* A layer with rules: the Rules card's yellow as a quiet fill with yellow
       words and no outline, the same shape as the tap badge. */
    .badge.states { color: var(--wa-hue-yellow); background: color-mix(in srgb, var(--wa-hue-yellow) 14%, transparent); }
    .badge.template-error { color: #fff; background: var(--error-color, #db4437); }
    /* Outlined, so it never reads as one more filled tag beside tap and
       states: it is a job, and a click opens it. */
    .badge.need {
      font-family: inherit; line-height: 1; border: 1px solid var(--wa-need); color: var(--wa-need);
      background: color-mix(in srgb, var(--wa-need) 12%, transparent);
    }
    button.badge.need { cursor: pointer; }
    button.badge.need:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-need) 24%, transparent); }
    button.badge.need:disabled { cursor: default; }
`,No=T`
    /* Beside the name rather than with the other badges, which give way to
       the buttons under the pointer: this one has to stay clickable there. */
    .layer .name b .nm-t { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .layer .name b .badge.need { flex: none; height: 16px; padding: 0 5px; }
    /* A layer's attached tap: the bottom part of the layer's own row, under
       a hairline. The row grows a little so the strip fits; the strip sits
       2px inside the row's edge so the row's ring (1px, 2px when selected)
       still shows around it. With the tap selected (tapsel) the strip wears
       the selection in pink and the top part goes back to rest. */
    .layer.with-tap {
      grid-template-rows: minmax(44px, auto) auto; row-gap: 0; padding-bottom: 0;
    }
    .tap-strip {
      --tp: var(--wa-hue-red);
      grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; min-width: 0;
      height: 24px; margin: 0 -6px 0 -4px; padding: 0 6px 0 9px;
      border-top: 0;
      border-radius: 0 0 var(--wa-r-sm) var(--wa-r-sm);
      font-size: 13px; font-weight: 600; color: var(--tp);
      background: color-mix(in srgb, var(--tp) 9%, var(--wa-field));
    }
    /* The strip runs to the row's edges, so its hit area is the strip. */
    .tap-strip { position: relative; }
    .tap-strip::after { content: ""; position: absolute; inset: 0; }
    .tap-strip:hover { background: color-mix(in srgb, var(--tp) 16%, var(--wa-field)); }
    .tap-strip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .layer.tapsel {
      background: var(--wa-field);
      box-shadow: none;
    }
    .layer.tapsel .tap-strip {
      background: var(--wa-pick-bg);
      box-shadow: inset 0 0 0 1px var(--wa-pick-line); border-top-color: transparent;
    }
    .layer.dim .tap-strip { opacity: .55; }
    /* The layer selected, not its tap: only the top part wears the selection.
       The row itself goes back to rest and a layer behind the content (the
       isolation keeps it above the row's own ground) draws the ground and
       edge down to the top of the strip, which is 24px tall. */
    .layer.with-tap { isolation: isolate; }
    .layer.with-tap.hl:not(.tapsel) {
      background: var(--wa-field);
      box-shadow: none;
    }
    .layer.with-tap.hl:not(.tapsel)::before {
      content: ""; position: absolute; left: 0; right: 0; top: 0; bottom: 24px; z-index: -1; pointer-events: none;
      border-radius: var(--wa-r-sm) var(--wa-r-sm) 0 0;
      background: var(--wa-pick-bg);
      box-shadow: inset 0 0 0 1px var(--wa-pick-line);
    }
    .tap-strip .tap-glyph { display: grid; place-items: center; flex: none; }
    .tap-strip .tap-glyph svg { width: 13px; height: 13px; }
    .tap-strip .tap-words { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tap-strip .tap-where { margin-left: auto; flex: none; white-space: nowrap; opacity: .85; }
    /* The strip's trash waits for the pointer, like the row's own buttons.
       Hidden rather than taken out, so the strip keeps its width. */
    /* Positioned so it paints above the strip's ::after hit area, which
       otherwise swallowed the trash's click and selected the tap instead. */
    .tap-strip .tap-del { position: relative; z-index: 1; margin-left: auto; width: 22px; height: 20px; flex: none; color: var(--tp); opacity: .7; visibility: hidden; }
    .tap-strip:hover .tap-del, .tap-strip:focus-visible .tap-del, .tap-strip .tap-del:focus-visible { visibility: visible; }
    .tap-strip .tap-where + .tap-del { margin-left: 4px; }
    .tap-strip .tap-del:hover { opacity: 1; }
    .tap-strip .tap-del svg.ui-icon { width: 14px; height: 14px; }
    /* The right end of a row holds one thing at a time: the badges at rest,
       the buttons under the pointer. They trade places rather than stand side
       by side, so the badges keep the right edge and the row keeps its width.
       The selected row used to keep its buttons out too, which put five icons
       over a long name for as long as the row was selected; now only the
       pointer brings them, and keyboard focus (focus-visible, so a click that
       focuses the row does not count).

       The :has(.acts) guard is what keeps the swap honest. A pinned row and a
       read-only document carry badges and no buttons, and without it hovering
       one hid the badge and put nothing in its place. */
    .layer .acts { display: none; gap: 0; }
    .layer:hover .acts, .layer:focus-visible .acts, .layer:has(.acts :focus-visible) .acts { display: inline-flex; }
    .layer:hover:has(.acts) .badges,
    .layer:focus-visible:has(.acts) .badges,
    .layer:has(.acts :focus-visible) .badges { display: none; }
    .layer .acts button.icon { width: 26px; height: 26px; border-radius: 50%; }
    .layer .acts svg.ui-icon { width: 15px; height: 15px; }
    /* The row being dragged leaves the list. The slot opening under the
       pointer already says where the layer is going, so a ghost of it left
       behind in its old place is one thing too many to read.

       Collapsed, not removed: taking the drag source out of the document
       cancels the drag. The negative margin eats the second of the two 6px
       gaps a zero-height row would otherwise sit between. */
    .layer.dragging, .group-kids.dragging, .group-box.dragging {
      height: 0; min-height: 0; margin-top: -1px; margin-bottom: -1px;
      padding-top: 0; padding-bottom: 0; border-top-width: 0; border-bottom-width: 0;
      opacity: 0; overflow: hidden;
    }
    /* The row that is not a layer: Background, the shape under everything and
       what a tap anywhere else does. It cannot be dragged, grouped or
       deleted, so it sits below one hairline, where nothing can be dropped
       past it. The row itself looks like every other row, tap strip and all:
       the darker full-bleed tray it used to sit in read as a different kind
       of thing from the layers (Jesse, 2026-09-24). */
    .pinned-set {
      flex: none; margin: 6px 10px 0; padding: 6px 0 10px; border-top: 1px solid var(--wa-line);
      display: flex; flex-direction: column; gap: 4px;
    }
    /* Inline has no stack above its rows, so they sit at the foot of the card,
       where a canvas shape's own rows end up. */
    .inline-layers .pinned-set { margin-top: auto; }
    .layer.pinned .grip { cursor: default; }
`,Do=T`
    /* Left column cards: Pages, Layers and Shared values. Each wears its hue
       in three places only: the lit outline, the filled chip behind its title
       glyph, and nothing else in it. The fill is the plain card. */
    .card.lc {
      --c: var(--wa-accent); --lo-fill: var(--wa-card); --lo-mid: var(--wa-card-mid);
      padding: 0; border-radius: var(--wa-lc-r); box-shadow: none;
      ${Ho}
    }
    .card.pages-card { --c: var(--wa-lc-pages); }
    .card.layers-card { --c: var(--wa-lc-layers); }
    .card.sv-card { --c: var(--wa-lc-values); }
    .lc-head .swatch {
      width: 18px; height: 18px; border-radius: 5px; border: 0; flex: none; display: grid; place-items: center;
      background: var(--c); color: var(--wa-chip-ink);
    }
    .lc-head .swatch svg.ui-icon { width: 11px; height: 11px; stroke-width: 2.6; }
    .lc-head {
      display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; min-height: 40px; padding: 6px 8px 6px 10px;
    }
    .lc-head .spacer { flex: 1; }
    /* A card's title: small capitals, the same as the inspector's. */
    .lc-title { font-size: 12px; font-weight: 500; letter-spacing: .09em; text-transform: uppercase; color: var(--wa-ink); }
    .lc-sub { font-size: 12px; font-weight: 400; color: var(--wa-muted); white-space: nowrap; }
    .lc-sub b { color: var(--wa-ink); font-weight: 600; }
    /* The Pages line never wraps: the page buttons, + and ··· keep their row
       and the note beside the title gives way first. */
    .pages-card .lc-head { flex-wrap: nowrap; }
    .pages-card .lc-title { flex: none; }
    .pages-card .lc-sub { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .pages-card .lc-head .spacer { min-width: 0; }
    button.lc-btn, button.lc-ghost {
      font: inherit; font-size: 13px; font-weight: 600; line-height: 1; cursor: pointer; flex: none; white-space: nowrap;
      display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px; border-radius: 999px;
      border: 1px solid var(--wa-line); background: var(--wa-panel); color: var(--wa-ink);
    }
    button.lc-btn svg.ui-icon, button.lc-ghost svg.ui-icon { width: 13px; height: 13px; }
    /* A card's button (Add, Add a page, Done): the lit outline in green with
       no fill of color, on the field grey. The card's own hue stays on the
       card. */
    button.lc-btn, button.lc-btn.pri {
      --c: var(--wa-hue-green); --lo-fill: var(--wa-field); --lo-mid: var(--wa-go-mid);
      height: 24px; color: var(--wa-ink);
      ${Ue}
    }
    button.lc-btn:hover:not(:disabled) { --lo-fill: var(--wa-hover); ${Ue} }
    button.lc-ghost { background: transparent; border-color: var(--wa-line-strong); color: var(--wa-muted); padding: 0 7px; letter-spacing: .04em; }
    button.lc-ghost.sm { height: 24px; font-size: 11px; }
    /* The Rows and Pictures buttons: a glyph showing the view on, and the
       setting's name in small type under it. The word never changes, so the
       buttons keep their width as the views step round. */
    button.lc-ghost.lc-view { flex-direction: column; justify-content: center; gap: 2px; height: 32px; padding: 0 5px; }
    button.lc-ghost.lc-view svg.ui-icon { width: 14px; height: 14px; }
    button.lc-ghost.lc-view .lc-view-word { font-size: 9px; font-weight: 600; letter-spacing: .02em; line-height: 1; }
    /* A ghost that still reads as a button: Save to parts sits on a line of
       plain text, where a bare label was easy to miss. */
    button.lc-ghost.outline { border-color: var(--wa-line-strong); color: var(--wa-ink); }
    button.lc-ghost:hover:not(:disabled) { background: var(--wa-panel); color: var(--wa-ink); border-color: color-mix(in srgb, var(--wa-ink) 34%, var(--wa-card)); }
    button.lc-ghost[aria-pressed="true"], button.lc-ghost[aria-expanded="true"] { color: var(--wa-ink); background: var(--wa-raise); }
    button.lc-btn:focus-visible, button.lc-ghost:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.lc-btn:disabled, button.lc-ghost:disabled { opacity: .45; cursor: default; }
    /* The page tiles under the Pages header: one per page, the one showing
       raised in neutral grey, each with its own trash can. */
    .page-tiles { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 10px 2px; }
    .page-tile {
      display: inline-flex; align-items: stretch; height: 40px; flex: 1 1 96px; min-width: 96px; max-width: 170px;
      border-radius: 7px; overflow: hidden; background: var(--wa-field); box-shadow: none;
    }
    .page-tile.on { background: var(--wa-raise); box-shadow: none; }
    .page-tile .page-pick {
      flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 1px;
      padding: 0 10px; border: 0; background: transparent; color: var(--wa-muted); font: inherit; cursor: pointer; text-align: left;
    }
    .page-tile .page-pick b { font-size: 12px; font-weight: 650; color: var(--wa-ink); white-space: nowrap; }
    .page-tile .page-pick span { font-size: 10.5px; white-space: nowrap; }
    .page-tile .page-pick:hover { background: color-mix(in srgb, var(--wa-ink) 5%, transparent); }
    .page-tile .page-pick:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--wa-accent); }
    .page-tile .page-trash {
      flex: none; width: 26px; border: 0; border-left: 1px solid color-mix(in srgb, var(--wa-line) 70%, transparent);
      background: transparent; color: var(--wa-muted); opacity: .7; cursor: pointer; display: grid; place-items: center; font: inherit;
    }
    .page-tile .page-trash svg.ui-icon { width: 13px; height: 13px; }
    .page-tile .page-trash:hover, .page-tile .page-trash:focus-visible { opacity: 1; color: #FF453A; background: color-mix(in srgb, #FF453A 14%, transparent); outline: none; }
    .page-tile .page-trash.armed { width: auto; padding: 0 8px; opacity: 1; font-size: 10.5px; font-weight: 700; background: #FF453A; color: #fff; }
    .page-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 4px; padding: 4px 8px 8px; }
    /* The ? beside a card's title: the help for that card. */
    button.lc-help {
      width: 18px; height: 18px; margin-left: -2px; padding: 0; border: 1px solid var(--wa-line); border-radius: 50%; cursor: pointer; flex: none;
      font: inherit; font-size: 10.5px; font-weight: 700; line-height: 1; background: transparent; color: var(--wa-muted);
    }
    button.lc-help:hover { color: var(--wa-ink); border-color: var(--wa-line-strong); background: var(--wa-panel); }
    button.lc-help:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    /* The one line under the Pages header while nothing can turn a page. */
    .lc-note { display: flex; align-items: center; gap: 6px; margin: 0 10px 8px; padding: 5px 10px; border-radius: 7px; font-size: 11.5px; }
    .lc-note.warn { color: var(--wa-amber); background: var(--wa-amber-bg); box-shadow: inset 0 0 0 1px var(--wa-amber-line); }
    .lc-note button.link { margin-left: auto; font-weight: 700; color: inherit; text-decoration: underline; }
    .lc-note span { line-height: 1.4; }
    .lc-note b { font-weight: 700; }
    /* One page: a quiet line over the Layers card, not a card of its own. */
    .pages-slim {
      display: flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 2px 0 10px;
      font-size: 12px; color: var(--wa-muted);
    }
    .pages-slim .spacer { flex: 1; }
    .pages-slim-ic { display: inline-grid; place-items: center; flex: none; }
    .pages-slim-ic svg.ui-icon { width: 13px; height: 13px; }
    .pages-slim button.lc-ghost { border-color: transparent; letter-spacing: 0; font-weight: 500; }
    .pages-slim button.lc-ghost:hover:not(:disabled) { border-color: var(--wa-line-strong); }
    .pages-card .lc-note { margin: 8px 12px 0; }
    .pages-card .page-tour-bar { margin: 0 12px 10px; }
    /* The Layers card's filter line, and the rows under it. */
    .lc-filter { display: flex; align-items: center; gap: 6px; min-height: 30px; padding: 0 10px; }
    .lc-filter .lc-sub { white-space: normal; }
    .lc-filter button.lc-ghost { margin-left: auto; }
    .lc-filter button.lc-ghost + button.lc-ghost { margin-left: 0; }
`,zo=T`
    .lc-filter .lc-drag { font-size: 12px; color: var(--wa-muted); white-space: nowrap; }
    .lc-filter .lc-sub + .lc-drag::before { content: "·"; margin-right: 6px; }
    /* The card is a column whose list takes what is left. Its header and its
       count line keep their own height, however many rows they wrap to in a
       narrow column, or the list would squash them and draw over them. */
    .layers-card > :is(.lc-head, .lc-filter, .group-cta) { flex: none; }
    .lc-filter .lc-sub { white-space: nowrap; }
    /* A narrow column: the notes go, so the buttons keep one row longer. */
    @container layers (max-width: 380px) {
      .layers-card > .lc-head .lc-sub, .lc-filter .lc-drag { display: none; }
    }
    .layers-card > .group-cta { margin: 6px 10px 0; }
    .layers-card > .hint { margin: 6px 10px 0; }
    .layers-card > .lc-empty { margin: 0; padding: 24px 16px; text-align: center; font-size: 12px; line-height: 1.5; color: var(--wa-muted); }
    .layers-card > .layers { padding: 4px 10px 0; }
    .layers-sec {
      flex: none; margin: 6px 2px 0; font-size: 11px; font-weight: 500; letter-spacing: .09em; text-transform: uppercase; color: var(--wa-muted);
    }
    .layers-sec:first-child { margin-top: 0; }
`,$o=T`
    /* Background: its caption where a layer's badges sit. */
    .layer.pinned .ground-cap { font-size: 11px; color: var(--wa-muted); white-space: nowrap; }
    .layer.pinned.ground .grip { visibility: hidden; }
`,Oo=T`
    /* Expanded rows say more: a third line about what the layer is made of,
       its meta free to wrap, and the badges kept beside the buttons rather
       than swapped for them. */
    .layer.rich .name small { white-space: normal; overflow: visible; text-overflow: clip; }
    .layer.rich .facts { display: flex; flex-wrap: wrap; gap: 2px 8px; margin-top: 2px; font-size: 11.5px; color: var(--wa-muted); }
    .layer.rich .facts .fact { white-space: nowrap; }
    .layer.rich .facts .fact b { font-weight: 600; color: var(--wa-ink); opacity: .75; }
    /* An expanded row swaps its badges for its buttons, the same as a compact
       one. It used to keep both, with the buttons held in the layout and only
       turned invisible, so that arriving they could not widen the right end
       and wrap the facts onto another line. That reserved width sat to the
       right of the badges and pushed them off the edge every other row lines
       up on, so at rest the badges read as crooked. The right end still never
       wraps. */
    .layer.rich .right { flex-wrap: nowrap; justify-content: flex-end; gap: 4px; }
`,Vo=T`
    /* The canvas column: one card holding the bar, the big preview and the
       strip of things about the whole complication. */
    /* The canvas column is three blocks stacked: what the whole complication
       is, the face itself, and the two lists of values under it. */
    /* No reserved scrollbar gutter: the canvas fills its column and almost
       never scrolls, and the 11px it kept free doubled the gap before the
       inspector. A window short enough to scroll it gets the bar then. */
    .column.canvas { display: flex; flex-direction: column; gap: 6px; scrollbar-gutter: auto; }
    /* The bar and the two lists keep their own height; the face takes what is
       left, so the lists under it are on screen without scrolling. The card
       is the canvas well: a step darker than the page's cards, with a faint
       dot grid, so the face reads as sitting on a drawing surface. */
    .column.canvas > .card.canvas-card {
      padding: 0; overflow: hidden; flex: 1 1 auto; min-height: 260px;
      display: flex; flex-direction: column;
      border-radius: var(--wa-lc-r);
      background: radial-gradient(var(--wa-well-dot) 1px, transparent 1.2px) 0 0 / 14px 14px, var(--wa-well);
      box-shadow: inset 0 0 0 1px var(--wa-well-line);
    }
`,Bo=T`
    /* The preview bar's own menus (grid size, Preview as), in place of native
       selects, whose closing menu made Chrome on macOS hold the next click. */
    .pop-menu {
      position: absolute; top: calc(100% + 6px); right: 0; z-index: 50; min-width: 84px; max-width: calc(100vw - 16px);
      background: var(--wa-card); color: var(--wa-ink); border: 1px solid var(--wa-line-strong);
      border-radius: var(--wa-r-md); box-shadow: var(--wa-shadow-pop); padding: 4px;
      display: flex; flex-direction: column; gap: 1px;
    }
    .pop-menu .row {
      font: inherit; font-size: 12.5px; font-weight: 600; text-align: left; font-variant-numeric: tabular-nums; white-space: nowrap;
      background: transparent; border: 0; color: inherit; padding: 6px 10px; border-radius: 7px; cursor: pointer;
    }
    .pop-menu .row:hover { background: var(--wa-panel); }
    .pop-menu .row[aria-selected="true"] { background: color-mix(in srgb, var(--wa-accent) 18%, transparent); }
    .pop-menu .row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
`,Go=T`
    .tint-dot {
      display: inline-block; flex: none; width: 11px; height: 11px; border-radius: 50%; margin-right: 6px; vertical-align: -1px;
      background: var(--sw); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 45%, transparent);
    }
    button.case-pick .tint-dot { margin-right: 0; }
    .tint-dot.full { background: conic-gradient(#FF453A 0 25%, #FFD60A 0 50%, #30D158 0 75%, #0A84FF 0); }
`,Wo=T`
    /* A row: a tile for the kind of source, the name over what it reads, the
       value it reads now, and how many layers read it. The same ground and
       hairline as a Layers row. */
    .values-list .datum.svr {
      display: grid; grid-template-columns: 22px minmax(0, 1fr) auto auto; align-items: center; gap: 10px;
      min-height: 40px; padding: 4px 6px 4px 10px; border-radius: var(--wa-r-sm);
      background: var(--wa-field); box-shadow: none;
      transition: box-shadow .12s ease-out, background-color .12s ease-out;
    }
    .values-list .datum.svr:hover { background: var(--wa-hover); box-shadow: none; }
    /* Open, and read by the selected layer: the picked row's blue, filled
       for the one read by the selection and an edge for the open one. Read
       by the layer the pointer rests on over the face: an edge only. */
    .values-list .datum.hl { box-shadow: inset 0 0 0 1px var(--wa-pick-line); background: var(--wa-field); }
    .values-list .datum.sel { background: var(--wa-pick-bg); box-shadow: inset 0 0 0 1px var(--wa-pick-line); }
    .values-list .datum.peek:not(.sel):not(.hl) { box-shadow: inset 0 0 0 1px var(--wa-pick-line); }
    .svr-ico {
      width: 22px; height: 28px; display: grid; place-items: center;
      background: none; color: var(--c);
    }
    .svr-ico svg { width: 18px; height: 18px; }
    .svr-ico.need { background: color-mix(in srgb, var(--wa-need) 14%, transparent); color: var(--wa-need); }
    .svr-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .svr-text .nm { font-size: 13px; font-weight: 600; color: var(--wa-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .svr-src { display: flex; align-items: baseline; gap: 6px; min-width: 0; font-size: 11px; color: var(--wa-muted); overflow: hidden; white-space: nowrap; }
    .svr-src > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .svr-src .svr-ent { flex: 0 1 auto; color: color-mix(in srgb, var(--wa-ink) 75%, var(--wa-muted)); }
    .svr-src .svr-id { flex: 0 1000 auto; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; }
    .svr-src .svr-need { flex: none; color: var(--wa-need); font-weight: 600; }
    .svr-now {
      max-width: 120px; padding: 2px 0; overflow: hidden; text-overflow: ellipsis; white-space: pre;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; font-weight: 500;
      color: var(--wa-val); background: none;
    }
    .svr-now.none { font-family: inherit; font-weight: 500; font-style: italic; color: var(--wa-muted); background: transparent; }
    .svr-uses {
      min-width: 22px; height: 22px; padding: 0 6px; border-radius: 14px; display: grid; place-items: center;
      font-size: 12px; font-weight: 500; color: var(--wa-ink); background: var(--wa-raise);
    }
    .svr-end { display: grid; place-items: center; min-width: 28px; }
    .svr-end > * { grid-area: 1 / 1; }
    .values-list .datum.svr .svr-end button.icon { opacity: 0; pointer-events: none; }
    .values-list .datum.svr:is(:hover, :focus-within) .svr-end:has(button.icon) .svr-uses { opacity: 0; }
    .values-list .datum.svr:is(:hover, :focus-within) .svr-end button.icon { opacity: .7; pointer-events: auto; }
    .values-list .datum.svr .svr-end button.icon:hover:not(:disabled), .values-list .datum.svr .svr-end button.icon:focus-visible { opacity: 1; }
    /* The Shared values card: one line under the Layers card, the list
       unfolding under it. The list is as tall as its rows, up to a third
       of the window, and scrolls past that. A drag of the top edge sets its
       height until another complication opens. */
    .sv-card { position: relative; }
    .sv-card .lc-sub { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .sv-card button.lc-help.on { color: var(--wa-ink); border-color: var(--wa-line-strong); background: var(--wa-raise); }
    .sv-body {
      max-height: 33vh; overflow-y: auto; padding: 0 10px 10px; display: flex; flex-direction: column; gap: 6px;
      scrollbar-width: thin; scrollbar-color: var(--wa-line-strong) transparent;
    }
    .sv-none { font-size: 12px; color: var(--wa-muted); padding: 2px 4px; }
    /* The resize edge: the gap above the card. A short bar shows on hover. */
    .sv-grip { position: absolute; left: 0; right: 0; top: -7px; height: 10px; cursor: row-resize; z-index: 5; touch-action: none; }
    .sv-grip::after {
      content: ""; position: absolute; left: 50%; top: 3px; width: 36px; height: 4px; margin-left: -18px; border-radius: 2px;
      background: var(--wa-accent); opacity: 0; transition: opacity .12s ease-out;
    }
    .sv-grip:hover::after, .sv-grip.dragging::after { opacity: .8; }
    .layout.cols-1 .sv-body { max-height: none; overflow: visible; }
`,Mh=T`
      /* A see-through Background's checkerboard (.layer .thumb.clear). */
      --wa-dark-check-a: #2a2a2e;
      --wa-dark-check-b: #1a1a1d;
`,Ih=T`
    /* Canvas column: quiet header, tool strip, zoomable stage, values bar, first run. */
    /* The left cards' hues: Pages blue, Layers green, Shared values red
       (LEFT_CARD_COLOR in kinds.ts), from the palette the panel sets. */
    :host, .wa-chrome {
      --wa-lc-pages: ${je(Ke.pages)};
      --wa-lc-layers: ${je(Ke.layers)};
      --wa-lc-values: ${je(Ke.values)};
    }
    .wa-chrome, .canvas-card {
      --wa-float-bg: var(--wa-card);
      --wa-float-line: var(--wa-line);
      --wa-float-shadow: none;
      --wa-float-sep: var(--wa-line-strong);
      --wa-hint: var(--wa-muted);
      --wa-live: var(--wa-hue-green);
      --wa-testing: var(--wa-hue-orange);
      /* On the black face, in either skin. */
      --wa-face-muted: #8e8e93;
    }
`,Uo=T`
    .column.canvas > .card.canvas-card { min-height: 440px; container: cvcard / inline-size; }
    /* The head wraps rather than squeezes. It used to be one fixed 48px line
       with every part allowed to shrink, so in a middling width the shape's
       name was cut to nothing with no sign anything was missing. Now each
       part (the name, the device part where an editor has one, the shape,
       the actions) keeps its natural width, and a part that does not fit
       moves down to a second line whole, slash and all. The actions keep to
       the right edge of whichever line they land on. */
    .cv-head {
      display: flex; flex-wrap: wrap; align-items: center; column-gap: 10px; row-gap: 6px;
      min-height: 44px; padding: 7px 10px; box-sizing: border-box; flex: none; min-width: 0;
      /* A container of its own, the same as the inspector's head. */
      margin: 6px 6px 0; background: var(--wa-card); border: 1px solid var(--wa-frame); border-radius: var(--wa-lc-r);
    }
    .cv-part { display: inline-flex; align-items: center; gap: 10px; flex: 0 1 auto; min-width: 0; }
    .cv-acts { display: inline-flex; align-items: center; gap: 6px; flex: none; margin-left: auto; }
    .cv-head .tb-name { flex: 0 1 auto; margin-left: -8px; }
    .cv-slash { flex: none; color: var(--wa-line-strong); }
    /* The whole-document actions: quiet buttons that read as one set. Delete
       goes red, and while it is armed the choices stand in its place. */
    button.cv-act {
      display: inline-flex; align-items: center; gap: 4px; flex: none; height: 26px; padding: 0 10px; border-radius: 999px; cursor: pointer;
      font: inherit; font-size: 13px; font-weight: 500; white-space: nowrap;
      border: 0; background: var(--wa-card); color: var(--wa-ink);
    }
    button.cv-act:hover:not(:disabled), button.cv-act[aria-expanded="true"] { background: var(--wa-hover); }
    button.cv-act:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.cv-act:disabled { opacity: .45; cursor: default; }
    button.cv-act.danger { color: var(--wa-hue-red); }
    button.cv-act.danger:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-hue-red) 14%, var(--wa-card)); }
`,jo=T`
    button.cv-act.icon { width: 26px; padding: 0; justify-content: center; }
    button.cv-act.icon svg.ui-icon { width: 15px; height: 15px; }
    /* Undo and redo are ink while there is a step to take, and faint when
       there is none. */
    button.cv-act.undo:disabled { opacity: 1; color: var(--wa-faint); }
    .cv-del { display: inline-flex; align-items: center; gap: 6px; flex: none; }
    /* Hairlines part the head's groups: Undo and Redo, Duplicate, and
       Delete. */
    .cv-div { width: 1px; height: 20px; flex: none; background: var(--wa-line); }
    .cv-shape {
      display: inline-flex; align-items: center; gap: 6px; flex: 0 4 auto; min-width: 0;
      font-size: 12px; color: var(--wa-muted); white-space: nowrap;
    }
    .cv-shape .fam { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .cv-shape small { font-size: 11px; }
    .cv-shape .warn { display: inline-flex; color: var(--wa-val); }
    .cv-shape .warn svg { width: 14px; height: 14px; }
    .cv-head .shape-seg { padding: 2px; gap: 2px; border-radius: 999px; flex-wrap: nowrap; }
    .cv-head .shape-seg button.tab { height: 26px; padding: 0 10px; font-size: 12px; }
    /* A narrow canvas (a phone, or a column dragged in) cannot hold the head
       on one line: the parts were drawn over the shape's name and the
       Duplicate button. It folds instead: the name with the whole-document
       actions, then its shape, then the device part in the editors whose
       head has one. The ::after is the line break, a full width item of no
       height. */
    @container cvcard (max-width: 560px) {
      .cv-head { padding: 6px 12px 8px; column-gap: 8px; }
      .cv-head::after { content: ""; order: 3; flex: 0 0 100%; height: 0; }
      .cv-head .cv-slash { display: none; }
      /* The name keeps its own width (a zero basis let the typed name spill
         over the facts beside it), the actions stay at its right, and the
         facts take the next line. */
      .cv-head .tb-name { order: 0; flex: 1 1 auto; }
      .cv-head .tb-name > input.tb-name-input[type=text] { max-width: 100%; }
      .cv-head .cv-acts { order: 1; gap: 8px; }
      .cv-head .cv-what { order: 2; flex: 1 1 100%; }
      .cv-head .cv-what .cv-shape { white-space: normal; }
      .cv-head .cv-what .fam { overflow: visible; overflow-wrap: anywhere; }
      .cv-head .cv-where { order: 4; flex: 0 1 auto; }
    }
`,Ko=T`
    /* The stage: the dotted surface, the zoomable face on it, and the values
       bar at its foot. The face's Fit size comes from the stage-wrap's own
       box, through container units, so no script measures anything. */
    /* The dot grid is the canvas card's own, so the stage adds nothing. */
    .stage-area {
      flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column;
      background: none;
    }
    .stage-wrap { position: relative; flex: 1 1 auto; min-height: 300px; container-type: size; }
    .stage-wrap.first-run { min-height: 540px; }
    .stage-wrap > .stage {
      position: absolute; inset: 0; display: flex; flex-direction: column; align-items: stretch; gap: 12px;
      padding: 2px 24px 16px; overflow: auto; background: none; container-type: normal;
      /* A face zoomed past the stage still pans with the wheel and the
         trackpad, but no bar is drawn: the stage's right edge is the card's,
         and a bar there stood between the canvas and the inspector. At Fit
         the face no longer overruns the stage (stageReserve counts the hint's
         three lines and the gap over it). */
      scrollbar-width: none;
    }
    .stage-wrap > .stage::-webkit-scrollbar { display: none; width: 0; height: 0; }
    .stage-wrap > .stage.control-stage { align-items: center; justify-content: center; padding-top: 24px; }
    .stage-wrap .row-strip { align-self: center; flex: none; }
    /* Auto margins centre the face both ways and never push it past the
       stage's top or left edge, so a face zoomed past the stage scrolls from
       its own corner. */
    .stage-face { margin: auto; display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .stage-face > .preview { width: auto; }
    .stage-wrap .stage-face > .preview > svg {
      width: calc(max(120px, min(100cqw - 48px, (100cqh - var(--wa-reserve, 124px)) * var(--wa-ratio, 1))) * var(--wa-zoom, 1));
      max-width: none;
    }
    /* What is selected, named just over the face's top left corner, the way a
       drawing app names a frame. Left, not centred, so it stays clear of the
       floating toolbar when the face reaches the top of the stage. */
    .face-label {
      position: absolute; left: 0; bottom: calc(100% + 6px); max-width: 100%; z-index: 2;
      display: flex; align-items: center; gap: 8px; font-size: 12px; line-height: 18px;
      color: var(--wa-hint); white-space: nowrap; overflow: hidden; pointer-events: none;
    }
    /* The kind as a neutral pill: what it is matters, not a color for it. */
    .face-label .fl-kind {
      flex: none; padding: 0 8px; border-radius: 6px; font-size: 11px; font-weight: 600;
      color: var(--wa-soft); background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong);
    }
    .face-label .fl-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--wa-ink); font-weight: 600; }
    .face-label .fl-group { min-width: 0; flex: 0 1 auto; display: inline-flex; align-items: center; gap: 3px; overflow: hidden; text-overflow: ellipsis; }
    .face-label .fl-sep { flex: none; opacity: .6; }
    .face-label .fl-lock { display: inline-flex; flex: none; font-size: 10px; }
    .face-label .fl-lock svg { width: 10px; height: 10px; }
    /* Three lines tall whatever it says, the most any hint wraps to, and read
       from the top. The face is centred together with the hint, so a hint that
       grew from one line to two when a layer was selected pushed the face up. */
    .stage-face > .under {
      max-width: 460px; font-size: 12px; font-weight: 400; color: var(--wa-label, var(--wa-muted));
      line-height: 15px; min-height: 45px; align-items: flex-start; align-content: flex-start;
    }
    .stage-page { position: absolute; top: 25px; left: 16px; z-index: 3; font-size: 11px; color: var(--wa-hint); pointer-events: none; }
    .stage-tools {
      /* It rides in the face's own column, just over the face. The margin
         keeps it clear of the selection's name over the face's corner. */
      position: sticky; top: 0; left: 0; right: 0; z-index: 5; flex: none; box-sizing: border-box; margin-bottom: 16px;
      display: flex; align-items: center; gap: 2px; height: 34px; padding: 0 4px; max-width: calc(100cqw - 24px);
      border-radius: 10px; background: var(--wa-float-bg); border: 1px solid var(--wa-line-strong); box-shadow: var(--wa-float-shadow);
    }
    button.tb {
      display: inline-flex; align-items: center; gap: 7px; flex: none; height: 26px; padding: 0 10px; border-radius: 999px;
      border: 1px solid transparent; background: transparent; color: var(--wa-ink); cursor: pointer;
      font: inherit; font-size: 13px; font-weight: 500; white-space: nowrap;
    }
    button.tb:hover:not(:disabled) { background: var(--wa-hover); }
    button.tb:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.tb:disabled { opacity: .4; cursor: default; }
    /* A tool that is on: ink on paper, the loudest thing in the strip. */
    button.tb.on, button.tb.on:hover:not(:disabled) { background: var(--wa-on-bg); color: var(--wa-on-ink); border-color: transparent; font-weight: 600; }
    button.tb.lit { color: var(--wa-ink); font-weight: 600; }
`,Jo=T`
    button.tb .tb-glyph { width: 13px; height: 13px; flex: none; }
    button.tb > svg.ui-icon { width: 14px; height: 14px; flex: none; }
    button.tb .caret { display: inline-flex; margin-left: -3px; color: var(--wa-hint); }
    button.tb .caret svg { width: 11px; height: 11px; }
    /* The Preview menu joins the case and the color on one button: the case
       size, then the color as a dot. The menu under it has the two lists
       under small headings. */
    button.tb .tint-dot { margin: 0 1px; }
    .pop-menu.preview-menu { min-width: 190px; }
    /* The canvas card clips, so a menu off the toolbar must fit the stage it
       hangs in (the stage wrap is a size container). On a phone the stage is
       half the screen and Preview as ran past it with its last tints cut
       off; it scrolls instead. */
    .stage-tools .pop-menu { max-height: calc(100cqh - 64px); overflow-y: auto; overscroll-behavior: contain; }
`,qo=T`
    .pop-menu .pop-title { padding: 7px 10px 6px; margin-bottom: 3px; font-size: 12.5px; font-weight: 700; color: var(--wa-ink); border-bottom: 1px solid var(--wa-line); }
    .pop-menu .pop-head { padding: 6px 10px 3px; font-size: 10.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--wa-muted); }
    .preview-menu .row[aria-checked="true"] { background: color-mix(in srgb, var(--wa-accent) 18%, transparent); }
    button.tb .tint-dot { margin-right: 0; }
    .tb-dot { width: 5px; height: 5px; margin-left: -4px; border-radius: 50%; background: currentColor; flex: none; }
    button.tb.icon { padding: 0 7px; font-size: 14px; }
    button.tb.pct { min-width: 42px; padding: 0 4px; justify-content: center; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
    .tb-sep { width: 1px; height: 18px; margin: 0 6px; background: var(--wa-float-sep); flex: none; }
    .tb-zoom { display: inline-flex; align-items: center; }
    .stage-tools .case-tool .pop-menu { left: 0; }
    @container (max-width: 680px) {
      .stage-tools .word:not(.keep) { display: none; }
      .stage-tools button.tb { gap: 4px; padding: 0 6px; }
      .stage-tools .tb-sep { margin: 0 3px; }
    }
    /* A phone-width stage: the toolbar takes two rows rather than losing the
       zoom off its end, and the face starts under both. */
    @container (max-width: 460px) {
      .stage-tools { flex-wrap: wrap; justify-content: center; height: auto; padding: 4px; row-gap: 2px; width: max-content; }
      .stage-tools .tb-sep { display: none; }
      .stage-page { top: auto; bottom: 8px; }
    }
    .snap-menu { min-width: 220px; }
    .pop-menu .row.snap-row { display: flex; align-items: center; gap: 10px; }
    .snap-row .tog {
      position: relative; display: inline-block; flex: none; width: 26px; height: 14px; border-radius: 7px; background: var(--wa-switch-off);
    }
    .snap-row .tog.on { background: var(--wa-switch-on); }
    .snap-row .tog i { position: absolute; top: 2px; left: 2px; width: 10px; height: 10px; border-radius: 5px; background: #fff; transition: left .12s ease-out; }
    .snap-row .tog.on i { left: 14px; }
    .snap-steps { display: flex; gap: 2px; margin: 0 6px 4px 46px; padding: 2px; border-radius: 8px; background: var(--wa-field); }
    .snap-steps button {
      flex: 1; padding: 3px 6px; border: 0; border-radius: 5px; background: transparent; color: var(--wa-muted); cursor: pointer;
      font: inherit; font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums;
    }
    .snap-steps button.on { background: var(--wa-seg-on); color: var(--wa-ink); }
    .snap-steps button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
`,fd=T`
    /* A dark fall from the top to the foot, and a one pixel edge lit from
       the top left in the screen's hue. */
    .column.canvas > .card.canvas-card.lit {
      border-radius: 22px; border: 1px solid transparent;
      background:
        linear-gradient(180deg, var(--wa-stage-top) 0%, var(--wa-stage-bottom) 100%) padding-box,
        linear-gradient(140deg, var(--wa-stage-hue, var(--wa-line-strong)) 0%, color-mix(in srgb, var(--wa-stage-hue, var(--wa-line-strong)) 25%, transparent) 32%,
          var(--wa-card-mid, var(--wa-line)) 64%, color-mix(in srgb, var(--wa-stage-hue, var(--wa-line-strong)) 15%, transparent) 100%) border-box;
      box-shadow: inset 0 1px 0 color-mix(in srgb, var(--wa-ink) 7%, transparent);
    }
    .canvas-card.lit > .cv-head { border-radius: 16px; }
    /* The light falls on the watch from the top centre of the stage, under
       the head and the page's strip, and is a fixed depth, so a long page's
       stage is not lit all the way down. The floor: a faint band at the
       stage's foot under a hairline, where the hint and the tool pill sit.
       All drawn as the stage's background, so always under the watch. */
    .canvas-card.lit .stage-area {
      padding: 20px 12px 18px; gap: 10px;
      background:
        radial-gradient(48% 420px at 50% 0%, var(--wa-stage-light) 0%, transparent 80%) no-repeat,
        linear-gradient(color-mix(in srgb, var(--wa-ink) 5%, transparent), color-mix(in srgb, var(--wa-ink) 5%, transparent)) left 0 bottom 120px / 100% 1px no-repeat,
        linear-gradient(180deg, color-mix(in srgb, var(--wa-ink) 3%, transparent), transparent) left 0 bottom 0 / 100% 120px no-repeat;
    }
    /* The watch gives back a faint reflection of its lowest edge only, so a
       tall page's reflection is as short as a small one's. */
    .canvas-card.lit .stage-area .wa-watch {
      -webkit-box-reflect: below 6px linear-gradient(transparent calc(100% - 32px), var(--wa-stage-reflect));
    }
    /* Each editor's box round the watch scrolls sideways, so it clips: room
       in its foot for the reflection, the hint under it starting about where
       the reflection fades. */
    .canvas-card.lit .stage-area > :is(.pe-stage-body, .me-stage-body, .sp-stage-body, .ve-stage-body) {
      padding-bottom: 42px; margin-bottom: -10px;
    }
    /* The tools: a floating pill centred at the stage's foot, under the
       watch and its hint. It stays in the flow (moved last by order) rather
       than floating over the stage, so however it wraps on a narrow stage
       the stage grows to hold it and it never covers the watch. */
    .canvas-card.lit .stage-area > .stage-tools {
      order: 9; align-self: center; position: relative; top: auto; z-index: 8;
      margin: 8px 0 0; height: auto; min-height: 40px; width: max-content; max-width: calc(100% - 8px);
      display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px; row-gap: 4px; padding: 4px;
      border-radius: 14px; background: var(--wa-card); border: 1px solid var(--wa-line-strong);
      box-shadow: var(--wa-shadow-float, var(--wa-shadow-pop));
    }
    /* Neutral 30px controls, each with its own one pixel outline. */
    .canvas-card.lit .stage-tools button.tb {
      height: 30px; gap: 7px; padding: 0 10px; border-radius: 999px; font-size: 12px;
      color: var(--wa-label, var(--wa-ink)); background: transparent; border: 1px solid var(--wa-line-strong);
    }
    .canvas-card.lit .stage-tools button.tb.icon { width: 30px; padding: 0; justify-content: center; font-size: 15px; }
    .canvas-card.lit .stage-tools button.tb.pct { min-width: 52px; padding: 0 6px; color: var(--wa-label, var(--wa-ink)); }
    .canvas-card.lit .stage-tools button.tb:hover:not(:disabled) { background: var(--wa-hover); color: var(--wa-ink); }
    /* The watch's size is a fact, not a button. */
    .canvas-card.lit .stage-tools button.tb[aria-disabled="true"] { cursor: default; }
    .canvas-card.lit .stage-tools button.tb[aria-disabled="true"]:hover { background: transparent; color: var(--wa-label, var(--wa-ink)); }
    .canvas-card.lit .stage-tools button.tb.lit { color: var(--wa-ink); border-color: var(--wa-pick-line); }
    .canvas-card.lit .stage-tools .tb-zoom { gap: 4px; }
    .canvas-card.lit .stage-tools .tb-sep { height: 18px; margin: 0 2px; background: var(--wa-line-strong); }
`,Xo=T`
    /* The values bar, the same floating family as the toolbar. */
    .values-foot {
      display: flex; flex: none; min-width: 0; padding: 0 12px 12px; container: vfoot / inline-size;
    }
    /* A head row over one value per row: the name on the left, its control
       on the right. The head is Live (a green dot and the word) or Testing
       (an amber dot, the value tried, what the device still shows, and Reset
       to live at the far end), never both at once. */
    .values-bar {
      display: flex; flex: 1; flex-direction: column; gap: 6px; min-width: 0; padding: 8px 10px;
      border-radius: 9px; background: var(--wa-float-bg); border: 1px solid var(--wa-float-line); box-shadow: var(--wa-float-shadow);
    }
    .vb-head { display: flex; align-items: center; gap: 8px; min-width: 0; min-height: 24px; padding-left: 6px; }
    .vb-state {
      display: inline-flex; align-items: center; gap: 8px; flex: none; max-width: 60%; min-width: 0; white-space: nowrap;
      font-size: 12px; font-weight: 700; color: var(--wa-muted);
    }
    .vb-state .vb-words { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .vb-dot { flex: none; width: 8px; height: 8px; border-radius: 4px; background: var(--wa-live); }
    .values-bar.testing .vb-state { color: var(--wa-testing); }
    .values-bar.testing .vb-dot { background: var(--wa-testing); }
    .vb-note { flex: 1 1 auto; min-width: 0; font-size: 12px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .vb-head > button.vb-live { margin-left: auto; }
    .vb-empty { min-width: 0; padding: 0 6px; font-size: 11.5px; color: var(--wa-muted); }
    /* Past seven rows (30 px each, 4 px gaps), or 40% of the window, the rest
       scrolls down. */
    .vb-pills {
      display: flex; flex-direction: column; align-items: stretch; gap: 4px; min-width: 0;
      max-height: min(40vh, 236px); overflow-y: auto; scrollbar-width: thin;
    }
    .vchip.vpill {
      display: flex; align-items: center; gap: 8px; flex: none; width: auto; height: 28px; padding: 0 10px; border-radius: 8px;
      background: var(--wa-field); border: 1px solid var(--wa-line-strong); font-size: 13px; color: var(--wa-ink); cursor: default;
      /* The slider's knob ring is the row it sits on. */
      --wa-range-ring: var(--wa-field);
    }
    .vpill .vp-icon { display: inline-flex; flex: none; color: var(--k); }
    .vpill .vp-icon svg { width: 13px; height: 13px; }
    .vpill b { flex: 1; font-weight: 500; }
    /* Every control sits in one column of the same width, so the sliders,
       pickers and readings line up down the rows. */
    .vchip.vpill .test-ctl { flex: none; width: 260px; justify-content: flex-end; gap: 10px; }
    .vchip.vpill .test-ctl input[type=range] { flex: 1 1 auto; min-width: 64px; height: 18px; --wa-range-track: var(--wa-raise); }
    .vchip.vpill.testing .test-ctl input[type=range] { --wa-range-fill: var(--wa-testing); }
    .vpill .test-ctl .val, .vpill .test-ctl input[type=text] { order: -1; }
    .vchip.vpill button.val {
      flex: none; min-width: 64px; text-align: right; color: var(--wa-ink); font-family: inherit; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums;
    }
    .vchip.vpill.testing { box-shadow: none; border-color: var(--wa-testing); }
    .vchip.vpill.testing button.val { color: var(--wa-testing); }
    /* A picker drawn like the pill it sits in, not the black input well: a
       faint tint and hairline, brighter on hover. */
    .vchip.vpill .test-ctl select {
      width: 100%; height: 22px; min-height: 22px; padding: 0 24px 0 8px; font-size: 11.5px; font-weight: 600;
      border-color: color-mix(in srgb, var(--wa-ink) 12%, transparent); background-color: color-mix(in srgb, var(--wa-ink) 6%, transparent);
      background-position: right 6px center; background-size: 12px;
    }
    .vchip.vpill .test-ctl select:hover { background-color: color-mix(in srgb, var(--wa-ink) 11%, transparent); }
    .vchip.vpill .test-ctl select option { background: var(--wa-panel); color: var(--wa-ink); }
    .vchip.vpill.testing .test-ctl select { color: var(--wa-testing); border-color: color-mix(in srgb, var(--wa-testing) 45%, transparent); }
    .vchip.vpill input[type=text] { width: 80px; min-height: 22px; font-size: 11.5px; }
    .vchip.vpill .vtag { flex: none; background: transparent; border: 1px solid var(--wa-float-sep); font-size: 9.5px; line-height: 14px; padding: 0 4px; }
    .vpill button.live-reset { display: inline-flex; flex: none; padding: 0; border: 0; background: transparent; color: var(--wa-muted); cursor: pointer; }
    .vpill button.live-reset:hover { color: var(--wa-ink); }
    .vpill button.live-reset svg { width: 13px; height: 13px; }
    .vpill .live-reset-slot { flex: none; width: 13px; }
    button.vb-live {
      flex: none; height: 22px; padding: 0 9px; border: 1px solid var(--wa-line-strong); border-radius: 999px; cursor: pointer;
      font: inherit; font-size: 12px; font-weight: 600; white-space: nowrap; background: var(--wa-field); color: var(--wa-ink);
    }
    button.vb-live:hover:not(:disabled) { color: var(--wa-ink); background: var(--wa-hover); }
    button.vb-live:disabled { opacity: .45; cursor: default; }
    button.vb-live:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    /* A phone-width stage has no room for a name beside a control: Live or
       Testing, the values and Reset to live share one row that scrolls
       sideways. The line about what the device still shows goes; the amber
       head and the amber values already say a value is being tried. */
    @container vfoot (max-width: 520px) {
      .values-bar { flex-direction: row; align-items: center; gap: 10px; padding: 4px 8px 4px 14px; }
      .vb-head { display: contents; }
      .vb-state { order: 0; }
      .vb-note { display: none; }
      .vb-pills, .vb-empty { order: 1; }
      button.vb-live { order: 2; }
      .vb-pills { flex: 1; flex-direction: row; max-height: none; padding: 2px 0; overflow-x: auto; overflow-y: hidden; }
      .vchip.vpill { height: 28px; }
      .vpill b { flex: none; max-width: 160px; }
      .vchip.vpill .test-ctl { width: auto; gap: 8px; }
      .vchip.vpill .test-ctl input[type=range] { flex: none; width: 64px; }
      .vchip.vpill button.val { min-width: 0; }
      .vchip.vpill .test-ctl select { width: auto; }
      .vpill .live-reset-slot { display: none; }
    }
`,Yo=T`
    /* The inspector: the head in a card of its own, then one card per
       section of the thing selected, each standing on the page ground. */
    /* The column is a flex column so the body can take what is left. It has
       no card of its own and no side padding: the cards are its edges. */
    .column.inspector { padding: 0; container: insp / inline-size; display: flex; flex-direction: column; }
    .column.inspector.card { background: none; box-shadow: none; border-radius: 0; }
    .column.inspector > .insp-body { flex: 1 0 auto; }
    /* The head: the breadcrumb, the kind and the name, and one quiet button,
       in a card with a grey edge. It sticks to the top of the column, and its
       outline in the page color covers the gap under it, so the cards scroll
       away under a clean edge. */
    .insp-head {
      display: flex; align-items: center; gap: 8px; min-height: 36px; margin: 0; padding: 4px 6px 4px 10px;
      position: sticky; top: 0; z-index: 5; font-size: 13px;
      background: var(--wa-card); border: 1px solid var(--wa-frame); border-radius: var(--wa-lc-r);
      outline: 6px solid var(--wa-bg);
    }
    /* The breadcrumb stays one line: the complication's name gives way first,
       then the layer's name, and the kind chip never does. */
    .crumbs { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--wa-muted); white-space: nowrap; }
    .crumbs button { font: inherit; font-size: 13px; font-weight: 400; background: transparent; border: 0; padding: 3px 4px; margin: 0 -2px; border-radius: 5px; color: var(--wa-muted); cursor: pointer; min-width: 0; flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .crumbs button:hover { background: var(--wa-panel); color: var(--wa-ink); }
    .crumbs .sep { opacity: .6; flex: none; }
    .crumbs .nm { min-width: 0; flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; font-weight: 600; color: var(--wa-ink); }
    /* The kind as a neutral pill, the same one that names it over the face. */
    .crumbs .kchip {
      flex: none; display: inline-flex; align-items: center; height: 20px; padding: 0 8px; border-radius: 8px;
      font-size: 11px; font-weight: 600; letter-spacing: 0; text-transform: none;
      background: var(--wa-field); color: var(--wa-soft); box-shadow: inset 0 0 0 1px var(--wa-line-strong);
    }
    .insp-head .expand {
      flex: none; margin-left: auto; font: inherit; font-size: 13px; font-weight: 400; color: var(--wa-muted); cursor: pointer;
      background: transparent; border: 0; padding: 0 6px; min-height: 24px; border-radius: 6px;
    }
    .insp-head .expand:hover { background: var(--wa-panel); color: var(--wa-ink); }
    .insp-body { padding: 0 0 12px; }
`,Zo=T`
    /* One card per subject, each wearing its section's hue in three places
       only: the lit outline, the filled chip behind the title glyph, and the
       changed dot. The fill is the plain card and everything in the body is
       neutral: the body sets --c back to the neutral accent, and keeps the
       hue under --wa-sec for the changed dots beside its rows. A 36px header,
       then a body of label-left rows. The header's hover runs to the box's
       edges while the rows keep the box's padding. */
    .sec {
      --c: var(--wa-accent); --lo-fill: var(--wa-card); --lo-mid: var(--wa-card-mid);
      --wa-sec: var(--c);
      margin: 6px 0 0; padding: 0 10px; border-radius: var(--wa-lc-r); overflow: hidden;
      ${Ho}
      box-shadow: none;
    }
    .sec-b { --c: var(--wa-accent); }
    /* A card lit for a moment: where the panel has just sent the eye. */
    .sec.lit { animation: wa-sec-lit 1.6s ease-out 2; }
    @keyframes wa-sec-lit {
      0%, 100% { box-shadow: 0 0 0 0 transparent; }
      30% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 35%, transparent); }
    }
    @media (prefers-reduced-motion: reduce) { .sec.lit { animation: none; box-shadow: 0 0 0 2px color-mix(in srgb, var(--c) 45%, transparent); } }
    .sec-h {
      display: flex; align-items: center; gap: 8px; height: 36px; margin: 0 -10px; padding: 0 6px 0 10px;
      cursor: pointer; user-select: none; transition: background-color .12s ease-out;
    }
    .sec-h:hover { background: color-mix(in srgb, var(--wa-ink) 4%, transparent); }
    .sec-h.pinned { cursor: default; }
    .sec-h.pinned:hover { background: transparent; }
    .sec-h:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--wa-accent); }
    :is(.sec-h, .xfer-callout) .swatch {
      width: 18px; height: 18px; border-radius: 5px; border: 0; flex: none; display: grid; place-items: center;
      background: var(--c); color: var(--wa-chip-ink);
    }
    :is(.sec-h, .xfer-callout) .swatch svg { width: 11px; height: 11px; stroke-width: 2.6; }
    /* Title and summary on one line: the summary is what the card says while
       it is shut, so it belongs beside the title, not under it. The title is
       set in small capitals. */
    .sec-h .tt { display: flex; flex-direction: row; align-items: center; gap: 8px; min-width: 0; flex: 1; }
    .sec-h h4 {
      margin: 0; flex: none; font-size: 12px; font-weight: 500; letter-spacing: .09em; text-transform: uppercase;
      display: flex; align-items: center; gap: 8px; white-space: nowrap;
    }
    .sec-h .sum { margin-left: auto; min-width: 0; color: var(--wa-muted); font-size: 12px; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    /* An open card shows its rows, so the summary would only repeat them. A
       pinned card is always open and keeps its summary as a subtitle. */
    .sec[data-open="true"] .sec-h:not(.pinned) .sum { display: none; }
    .sec-h .chev { color: var(--wa-muted); opacity: .6; flex: none; transition: transform .15s ease-out; }
    .sec-h .chev svg { width: 14px; height: 14px; }
    .sec[data-open="true"] .sec-h .chev { transform: rotate(180deg); }
    .sec-b { padding: 0 0 10px; }
    .sec-b > .hint { margin: 2px 0 6px; }
    /* Rows that belong together (a bar's border settings, its scale) sit in a
       hairline box. The box reaches 8px out into the card's padding, so its rows
       keep the same title and control edges as the rows outside it, and a
       changed-setting dot moves in so it stays inside the line. */
    .fgroup {
      margin: 6px -8px; padding: 3px 8px; border-radius: 8px;
      background: color-mix(in srgb, var(--c, var(--wa-accent)) 3%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c, var(--wa-accent)) 20%, transparent);
    }
    /* A group that holds one row has nothing to hold together (a switch that
       is off, a choice set to None), so it draws no box and sits as a plain row. */
    .fgroup:not(:has(> * + *)) { margin-top: 0; margin-bottom: 0; padding-top: 0; padding-bottom: 0; background: none; box-shadow: none; }
    .fgroup > .hint { margin: 2px 0 6px; }
    .fgroup > .hint:last-child { margin-bottom: 4px; }
    .fgroup button.reset-dot { left: -6px; }
    .sec-b > :is(.adders, .chart-numbers, details.sub),
    .src-editor > details.sub { margin-top: 6px; }
    .sec-b > :is(button.small, button.link) { margin: 4px 0; }
    /* Anything in a card that is not a row (help, a note, a strip of buttons)
       starts where the controls start, so the titles keep one clean edge down
       the left. Boxes that hold rows of their own keep the full width, and
       the Advanced editor's rule and case boxes keep their own left edge. */
    :is(.sec-b, .sec-b :is(.fgroup, .grid2, .grid4, .value-editor, .src-editor, .states, .rich-parts, .part-editor))
      > :is(.hint, .rich-note, .rich-confirm, .adders, .chips, .states-foot, .span-parts, button.small, button.link, details.sub):not(.value-pop *) {
      margin-left: var(--wa-col);
    }
    /* A row whose control is a list or a strip of buttons that can wrap: the
       title stays level with the first line. */
    .field.list-field { align-items: start; }
    .field.list-field > span:first-child { padding-top: 6px; }
    .field.list-field > :not(:first-child) { grid-column: 2; }
    .field.list-field > :is(.adders, .chart-numbers, .states-foot) { margin: 0; }
    .row-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
    /* A line to read rather than change, with a title like any other row:
       what a chart reads, how big a tap is, which layers a group holds. */
    .field.readout { align-items: start; }
    .field.readout > span:first-child { padding-top: 6px; }
    .readout-v { min-width: 0; padding: 6px 0 5px; font-size: 11.5px; line-height: 1.4; color: var(--wa-muted); overflow-wrap: anywhere; }
    .field.list-field > .readout-v { padding-bottom: 2px; }
    .readout-v.template-error { color: var(--error-color, #db4437); }
    .readout-v.template-error b { font-weight: 600; }
`,Qo=T`
    /* The changed dot beside a card's title wears the card's hue: one of the
       three places it shows. */
    .sec-h h4 button.reset-dot { position: relative; left: auto; top: auto; width: 7px; height: 7px; background: var(--c); }
    /* The changed mark sectionCard() draws in a title: the reset dot's look,
       for a card that has no reset to offer. */
    .sec-h h4 .sec-dot { display: block; width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
    /* A layer's name: one header row with the input in place of the summary,
       in a plain card with a grey edge rather than a lit one, since a name
       is not a section. The title never wraps and the input takes what
       width is left, down to nothing, so the row stays one line in the
       narrowest column. */
    .sec.name-sec { background: var(--wa-card); border: 1px solid var(--wa-line); }
    .name-sec .sec-h { gap: 10px; height: 42px; }
    .name-sec .sec-h .swatch { display: none; }
    .name-sec .sec-h input[type=text] {
      flex: 1 1 auto; width: 0; min-width: 0; height: 28px; min-height: 28px; padding: 0 10px; font-size: 13px;
      border-radius: 8px; border-color: var(--wa-line-strong); background-color: var(--wa-field);
    }
    .name-sec .sec-h input[type=text]:focus-visible { border-color: var(--wa-accent); box-shadow: var(--wa-ring); }
    /* An empty name shows the automatic title, which is the layer's real name
       until one is typed, so it reads as a name and not as a grey hint. */
    .name-sec .sec-h input[type=text]::placeholder { color: var(--wa-ink); opacity: 1; }
    /* Each card's "?": quiet until the header is hovered, lit while its help
       is showing. A touch screen has no hover, so there it always shows. */
    button.sec-help {
      flex: none; width: 20px; height: 20px; padding: 0; border-radius: 50%; cursor: pointer;
      font: inherit; font-size: 11px; font-weight: 700; line-height: 1; display: grid; place-items: center;
      border: 1px solid var(--wa-line-strong); background: transparent; color: var(--wa-muted);
      opacity: 0; transition: opacity .12s ease-out, color .12s ease-out, border-color .12s ease-out;
    }
    .sec-h:hover button.sec-help, button.sec-help:focus-visible, button.sec-help.on { opacity: 1; }
    button.sec-help:hover { color: var(--wa-ink); border-color: var(--wa-muted); }
    button.sec-help:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.sec-help.on { color: var(--wa-ink); background: var(--wa-raise); border-color: transparent; }
    @media (hover: none) { button.sec-help { opacity: 1; } }
    /* A card's ··· menu, for its rare actions. The card clips its corners,
       so it lets the menu out while the menu is open. */
    .sec.menu-open { overflow: visible; }
    .sec-menu { position: relative; flex: none; display: inline-flex; }
    button.sec-more {
      height: 20px; padding: 0 5px; border-radius: 999px; cursor: pointer;
      font: inherit; font-size: 12px; font-weight: 700; line-height: 1; letter-spacing: .04em;
      border: 1px solid transparent; background: transparent; color: var(--wa-muted);
    }
    button.sec-more:hover, button.sec-more.on { color: var(--wa-ink); border-color: var(--wa-line-strong); }
    button.sec-more:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .sec-menu .pop-menu { min-width: 160px; cursor: default; }
    .sec-menu .pop-menu .row:disabled { opacity: .45; cursor: default; background: transparent; }
    /* Help text waits behind that "?". A plain hint shows only while its
       card's help is on; a warning, an error, or a hint marked keep (a status,
       an empty state, a step that is required) always shows. A value popover
       keeps its hints, since it has no "?" of its own to ask with. */
    .sec[data-help="off"] > .sec-b .hint:not(.warn):not(.err):not(.keep):not(.value-pop .hint) { display: none; }
    /* Shown help is quiet text, not a box: italic and muted, so a card with a
       sentence under every row still reads as one form (Jesse, 2026-09-16). */
    .sec[data-help="on"] > .sec-b .hint:not(.warn):not(.err):not(.keep):not(.value-pop .hint) {
      padding: 0 2px; font-style: italic; color: var(--wa-muted);
    }
    /* An open card with no help text in it has nothing for its "?" to show. */
    .sec[data-open="true"][data-help="off"]:not(:has(> .sec-b .hint:not(.warn):not(.err):not(.keep):not(.value-pop .hint))) button.sec-help { display: none; }
    /* Inspector: header Add, a card's less used rows, paired rows, how-to card, footer. */
    /* A shut card's Add, such as Rules': it makes something, so it wears the
       green lit outline every Add button does. */
    .sec-h button.sec-act {
      --c: var(--wa-hue-green); --lo-fill: var(--wa-card); --lo-mid: var(--wa-go-mid);
      flex: none; min-height: 22px; padding: 0 8px 0 6px; font-size: 12px; gap: 3px; border-radius: 999px;
      ${Ue}
    }
    .sec-h button.sec-act:hover:not(:disabled) { --lo-fill: var(--wa-hover); ${Ue} }
    .sec-h button.sec-act svg.ui-icon { width: 11px; height: 11px; }
    .more-fold { margin: 6px -10px 0; padding: 0 10px; border-top: 1px solid var(--wa-line); }
    .more-body { padding-top: 6px; }
    .more-body > .hint { margin: 2px 0 6px var(--wa-col); }
    /* The Position card's align buttons: a head line ("Align" at one end,
       what they line up to at the other) over one row of small glyph
       buttons, a thin rule between the across group and the up and down
       one. The buttons share the row evenly, so seven still fit a 328px
       inspector at about 34px each. */
    .align-field { display: flex; flex-direction: column; gap: 6px; padding: 3px 0; min-width: 0; }
    .align-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--wa-label, var(--wa-muted)); }
    .align-head .align-to { color: var(--wa-muted); }
    .align-head .align-to { white-space: nowrap; }
    .align-row { display: flex; align-items: stretch; gap: 4px; min-width: 0; margin-left: var(--wa-col); }
    .align-row button.align {
      flex: 0 1 34px; min-width: 0; height: 28px; padding: 0; border: 1px solid var(--wa-line-strong); border-radius: 999px; cursor: pointer;
      display: grid; place-items: center; background: var(--wa-field); color: var(--wa-ink);
      transition: background-color .12s ease-out, border-color .12s ease-out;
    }
    .align-row button.align:hover:not(:disabled) { background: var(--wa-hover); border-color: color-mix(in srgb, var(--wa-ink) 34%, var(--wa-card)); }
    .align-row button.align:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .align-row button.align svg.ui-icon { width: 17px; height: 17px; }
    .align-row .align-sep { flex: none; width: 1px; margin: 4px 5px; background: var(--wa-line-strong); }
`,Rh={topBar:_o,picker:Lo,helpButton:Mo,columns:Io,card:Ro,rows:Po,rowsTail:No,leftCards:Do,leftCardsTail:zo,groundCap:$o,richRows:Oo,canvasColumn:Vo,popMenu:Bo,tintDot:Go,sharedValueRows:Wo,canvasHead:Uo,canvasHeadTail:jo,stage:Ko,stageTools:Jo,stageToolsTail:qo,valuesFoot:Xo,inspectorHead:Yo,sectionCard:Zo,sectionCardTail:Qo},Ph=T`${_o}${Lo}${Mo}`,Nh=T`${Io}${Ro}`,Dh=T`${Do}${zo}${Bo}`,zh=T`${Po}${No}${$o}${Oo}${Wo}`,$h=T`${Vo}${Go}${Uo}${jo}${Ko}${Jo}${qo}${Xo}${fd}`,Oh=T`${Yo}${Zo}${Qo}`;function Vh(e,t){let{open:n,onToggle:i}=e;return Q`<section class="sec" data-sec=${e.id??se} data-open=${n?"true":"false"} data-help="on" style=${`--c:${e.color}`}>
    <div class="sec-h" role="button" tabindex="0" aria-expanded=${n?"true":"false"} @click=${i}
      @keydown=${o=>{o.target===o.currentTarget&&(o.key==="Enter"||o.key===" ")&&(o.preventDefault(),i())}}>
      <span class="swatch">${e.icon}</span>
      <span class="tt"><h4>${e.title}${e.tag??se}${e.dot?Q`<span class="sec-dot" aria-hidden="true"></span>`:se}</h4>${e.summary?Q`<span class="sum">${e.summary}</span>`:se}</span>
      <span class="chev">${Fo("chevron")}</span>
    </div>
    ${n?Q`<div class="sec-b">${e.help?Q`<p class="hint">${e.help}</p>`:se}${t}</div>`:se}
  </section>`}export{vt as a,md as b,na as c,ia as d,gd as e,yd as f,xd as g,bd as h,wd as i,vd as j,kd as k,Cd as l,Dt as m,H as n,$e as o,L as p,oa as q,Ad as r,Ed as s,zt as t,sa as u,Oe as v,la as w,at as x,Tt as y,ye as z,Pe as A,ri as B,$t as C,Ot as D,ya as E,xa as F,si as G,li as H,Vt as I,Ft as J,Ht as K,_t as L,Fd as M,va as N,ka as O,Gt as P,Wt as Q,Ca as R,Sa as S,Hd as T,_d as U,di as V,Ta as W,Ld as X,Aa as Y,Md as Z,La as _,Ma as $,Id as aa,Rd as ba,Ra as ca,Ut as da,jt as ea,Kt as fa,Pd as ga,Nd as ha,Dd as ia,za as ja,$a as ka,zd as la,Oa as ma,Va as na,Ze as oa,Ba as pa,Ga as qa,Ua as ra,ja as sa,ci as ta,Ja as ua,Rn as va,ui as wa,$d as xa,qa as ya,Pn as za,Xa as Aa,Od as Ba,pi as Ca,hi as Da,fi as Ea,Vd as Fa,Ya as Ga,Bd as Ha,Gd as Ia,Wd as Ja,qt as Ka,rt as La,st as Ma,nr as Na,ir as Oa,lt as Pa,dt as Qa,or as Ra,ar as Sa,Ud as Ta,jd as Ua,Kd as Va,mi as Wa,gi as Xa,Lt as Ya,Jd as Za,pr as _a,zn as $a,qd as ab,Xd as bb,xe as cb,be as db,hr as eb,G as fb,Yd as gb,fr as hb,Zd as ib,Qd as jb,ec as kb,mr as lb,gr as mb,yr as nb,tc as ob,nc as pb,xr as qb,br as rb,wr as sb,vr as tb,kr as ub,Cr as vb,ic as wb,Sr as xb,Tr as yb,ct as zb,Ar as Ab,oc as Bb,ac as Cb,rc as Db,sc as Eb,we as Fb,lc as Gb,ut as Hb,X as Ib,Y as Jb,ki as Kb,Mr as Lb,Ir as Mb,Rr as Nb,Ci as Ob,dc as Pb,Si as Qb,pt as Rb,cc as Sb,Pr as Tb,Nr as Ub,zr as Vb,$n as Wb,On as Xb,uc as Yb,Or as Zb,Br as _b,pc as $b,hc as ac,Ei as bc,fc as cc,mc as dc,Wr as ec,Fi as fc,gc,yc as hc,Ur as ic,jr as jc,Kr as kc,Jr as lc,xc as mc,qr as nc,Xr as oc,an as pc,Yr as qc,Zr as rc,rn as sc,sn as tc,Qr as uc,es as vc,bc as wc,_i as xc,wc as yc,vc as zc,Se as Ac,ln as Bc,Mi as Cc,kc as Dc,Cc as Ec,Sc as Fc,ns as Gc,Tc as Hc,Ac as Ic,Ec as Jc,Fc as Kc,os as Lc,as as Mc,Hc as Nc,_c as Oc,Lc as Pc,ds as Qc,Mc as Rc,Ic as Sc,Rc as Tc,Pc as Uc,Nc as Vc,Dc as Wc,zc as Xc,$c as Yc,Oc as Zc,cs as _c,Ni as $c,Vc as ad,Bc as bd,Di as cd,ft as dd,Vn as ed,he as fd,mt as gd,zi as hd,$i as id,Gc as jd,Wc as kd,xs as ld,Uc as md,jc as nd,Kc as od,Jc as pd,qc as qd,Xc as rd,Yc as sd,bs as td,Zc as ud,Qc as vd,eu as wd,tu as xd,nu as yd,J as zd,ve as Ad,iu as Bd,Ps as Cd,Ui as Dd,ou as Ed,ke as Fd,Ds as Gd,au as Hd,ru as Id,su as Jd,Qe as Kd,$s as Ld,Yi as Md,Zi as Nd,Bs as Od,Gs as Pd,Ws as Qd,lu as Rd,Ks as Sd,qs as Td,Xs as Ud,Ys as Vd,Zs as Wd,el as Xd,du as Yd,cu as Zd,uu as _d,E as $d,pu as ae,hu as be,fu as ce,mu as de,P as ee,gn as fe,V as ge,gu as he,yn as ie,gl as je,yu as ke,ao as le,Z as me,xu as ne,bu as oe,wu as pe,B as qe,so as re,xl as se,bl as te,vu as ue,ku as ve,Cu as we,Su as xe,Tu as ye,M as ze,gt as Ae,Au as Be,Eu as Ce,Fu as De,vl as Ee,co as Fe,Hu as Ge,Sl as He,Tl as Ie,_u as Je,N as Ke,S as Le,uo as Me,Al as Ne,po as Oe,El as Pe,Lu as Qe,Fl as Re,Hl as Se,_l as Te,Mu as Ue,Iu as Ve,fe as We,R as Xe,Ll as Ye,Ru as Ze,Fe as _e,Pu as $e,Ml as af,q as bf,Nu as cf,Du as df,fo as ef,zu as ff,it as gf,bn as hf,$u as if,go as jf,Ou as kf,Vl as lf,Vu as mf,ti as nf,Wl as of,wn as pf,Bu as qf,ae as rf,Gu as sf,Kl as tf,Wu as uf,Uu as vf,ql as wf,ju as xf,Xl as yf,Ku as zf,Ju as Af,qu as Bf,Xu as Cf,Yu as Df,bo as Ef,Yl as Ff,Zl as Gf,Ql as Hf,ed as If,Zu as Jf,Qu as Kf,ep as Lf,xt as Mf,nd as Nf,ip as Of,ad as Pf,vn as Qf,op as Rf,ld as Sf,ap as Tf,rp as Uf,dd as Vf,cd as Wf,sp as Xf,pp as Yf,hp as Zf,fp as _f,mp as $f,gp as ag,yp as bg,xp as cg,bp as dg,wp as eg,vp as fg,kp as gg,Cp as hg,Sp as ig,Tp as jg,Ap as kg,Ep as lg,Fp as mg,Hp as ng,_p as og,Lp as pg,Mp as qg,Ip as rg,Rp as sg,Pp as tg,Np as ug,Dp as vg,zp as wg,$p as xg,Op as yg,Vp as zg,Bp as Ag,Gp as Bg,Wp as Cg,Up as Dg,jp as Eg,Kp as Fg,Jp as Gg,qp as Hg,Xp as Ig,Yp as Jg,Zp as Kg,Qp as Lg,eh as Mg,th as Ng,nh as Og,ih as Pg,oh as Qg,ah as Rg,rh as Sg,sh as Tg,lh as Ug,dh as Vg,ch as Wg,uh as Xg,ph as Yg,hh as Zg,fh as _g,mh as $g,gh as ah,yh as bh,xh as ch,bh as dh,wh as eh,vh as fh,kh as gh,Ch as hh,Sh as ih,Th as jh,Fo as kh,Ho as lh,Ue as mh,Mh as nh,Ih as oh,Rh as ph,Ph as qh,Nh as rh,Dh as sh,zh as th,$h as uh,Oh as vh,Vh as wh};
