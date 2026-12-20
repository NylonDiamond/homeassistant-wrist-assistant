import{a as ye,b as an,c as sn,d as dn,e as ve,f as cn,g as ln,h as pn,i as un,j as mn,k as hn,l as fn,m as bn,n as yn,o as vn,p as xn,q as kn,r as Sn,s as Rn}from"./stacks-chunk-JFUBXJQB.js";import{d as wn}from"./stacks-chunk-WOAHKNDT.js";import{Ab as be,Kb as rn,ob as on}from"./stacks-chunk-AWT62Z5M.js";import"./stacks-chunk-2MG7XNM4.js";import{h as $n}from"./stacks-chunk-B3YBJIRH.js";import{B as nn,a as Zt,i as Yt,p as Xt,r as en,z as tn}from"./stacks-chunk-SYYCU4VT.js";import"./stacks-chunk-62DDQQ7C.js";import{a as Qt,b as Kt}from"./stacks-chunk-6QNG7EHJ.js";import{d as jt,e as qt}from"./stacks-chunk-HDY6TCEX.js";import"./stacks-chunk-WVVVJYYY.js";import"./stacks-chunk-KCDYG4PU.js";import{a as Nt}from"./stacks-chunk-FA5IPB6W.js";import"./stacks-chunk-U2GV6UTM.js";import"./stacks-chunk-WNM26MCM.js";import{e as Wt,f as Vt,h as Ft}from"./stacks-chunk-ANEK557I.js";import{d as ut}from"./stacks-chunk-OGCAOWQ6.js";import{Ca as Gt,Ja as we,Ra as ee}from"./stacks-chunk-DGR5CXXH.js";import{Aa as Dn,G as An,H as En,J as Tn,Ua as On,ra as _n,z as gn}from"./stacks-chunk-7VRLPJRY.js";import{D as Lt,J as Ct,Ua as Jt}from"./stacks-chunk-G47Y7UB7.js";import"./stacks-chunk-5ROMEYUT.js";import"./stacks-chunk-X35GUN2V.js";import"./stacks-chunk-XEWDFLBY.js";import"./stacks-chunk-KQM4WRSI.js";import{h as Pt,j as ge,k as L,m as C,n as X,o as Mt,p as It}from"./stacks-chunk-BWVA56JR.js";import{a as zt,b as Bt,c as Ut}from"./stacks-chunk-2YBHFCAD.js";import"./stacks-chunk-TXYIHL73.js";import{b as R,c as w}from"./stacks-chunk-UK2AYF3U.js";import{a as mt,d as ht,f as ft,h as gt,j as wt,k as bt}from"./stacks-chunk-NJSQRQLT.js";import{i as Ht}from"./stacks-chunk-LIAAFI5G.js";import{Ag as M,Cg as dt,Fg as ct,Hg as lt,Ig as pt,bg as st,kh as v}from"./stacks-chunk-2VTTBTFQ.js";import{Aa as kt,Ea as St,Ha as ue,Ja as Rt,La as me,Na as he,Oa as Y,Qa as At,Ra as fe,Ya as Et,b as it,bc as Dt,d as at,dc as Ot,e as Z,ec as D,gb as Tt,ib as $t,oa as yt,ra as vt,rb as _t,za as xt}from"./stacks-chunk-GFPXFCFC.js";import"./stacks-chunk-ZW5EQ4ZX.js";import"./stacks-chunk-2TBAHZZT.js";import{b as q,f as d,g as pe,i as m,l as rt}from"./stacks-chunk-LCNNL3CX.js";import{a as f}from"./stacks-chunk-DQGJDYAS.js";var Hn={version:1,note:"The panel's own table: edit it here. RoomRulesTableTests in the app repository checks the parts the watch decides against the watch's code.",keys:{sensor:"roomQuickJumpSourceEntityId",fallback:"roomQuickJumpFallbackPageId",mappings:"roomQuickJumpMappings",autoSwitch:"roomAutoSwitchEnabled",legacyQuickJump:"roomQuickJumpEnabled",zones:"pointControlRoomMappingsJSON",topSectionDoubleTap:"topSectionDoubleTapAction",handGesture:"handGestureAction",tapToToggle:"pointControlTapToToggle",liveTile:"pointControlLiveTile",aim:"pointControlAim"},normalize:{rule:"Lower case; _ and - as spaces; anything but a-z, 0-9 and space as a space; runs of spaces as one, none at either end.",cases:[{input:"Living Room",key:"living room"},{input:"living_room",key:"living room"},{input:"Living-Room",key:"living room"},{input:"  Kitchen  ",key:"kitchen"},{input:"Kids' Room",key:"kids room"},{input:"ROOM__3",key:"room 3"},{input:"Room 2",key:"room 2"},{input:"Office/Study",key:"office study"},{input:"1st floor",key:"1st floor"},{input:"a	b",key:"a b"},{input:"Caf\xE9",key:"caf"},{input:"B\xFCro",key:"b ro"},{input:"\u0130stanbul",key:"i stanbul"},{input:"\u65E5\u672C",key:""},{input:"\uFF2C\uFF49\uFF56\uFF49\uFF4E\uFF47",key:""},{input:"",key:""},{input:"___",key:""},{input:"--",key:""},{input:"kitchen.",key:"kitchen"},{input:"Master Bedroom (Upstairs)",key:"master bedroom upstairs"}]},roomValue:{notRoom:["unknown","unavailable","none","null","on","off","true","false","home","not_home","away"],rule:"Trimmed, not empty, not one of notRoom (compared lower case), not a number as Swift's Double reads one (nan, inf, infinity and hex floats included), and with a letter in it.",source:"The watch reads a person's room from its state only. Any other sensor gives its state, or, when that is not a room, its location_name attribute.",attribute:"location_name",cases:[{input:"Kitchen",room:!0},{input:"living_room",room:!0},{input:"unknown",room:!1},{input:"Unavailable",room:!1},{input:" on ",room:!1},{input:"OFF",room:!1},{input:"home",room:!1},{input:"not_home",room:!1},{input:"Away",room:!1},{input:"none",room:!1},{input:"NULL",room:!1},{input:"true",room:!1},{input:"42",room:!1},{input:"3.5",room:!1},{input:"-1",room:!1},{input:"1e3",room:!1},{input:"1E3",room:!1},{input:"nan",room:!1},{input:"NaN",room:!1},{input:"inf",room:!1},{input:"-Infinity",room:!1},{input:"0x1F",room:!1},{input:"0x1p3",room:!1},{input:"+5",room:!1},{input:".5",room:!1},{input:"",room:!1},{input:"   ",room:!1},{input:"!!",room:!1},{input:"2nd floor",room:!0},{input:"B\xFCro",room:!0},{input:"\u65E5\u672C",room:!0},{input:"e",room:!0},{input:"Home Office",room:!0}]},switching:{keys:["roomQuickJumpSourceEntityId","roomQuickJumpEnabled","roomAutoSwitchEnabled","topSectionDoubleTapAction","handGestureAction"],triggers:[{value:"Automatic",label:"Automatic",help:"Switches when your room sensor detects a new room. Uses more battery."},{value:"Double-Tap Top",label:"Double-tap the page title",help:"Double-tap the page title or top area to switch."},{value:"Double Pinch",label:"Double pinch",help:"Switches rooms when you double pinch."}],absent:{handGestureAction:"Refresh"},rule:"Picking a room sensor writes only roomQuickJumpSourceEntityId. Switch Pages by Room on is Double-Tap Top. When nothing is on, the trigger shown is Double-Tap Top.",cases:[{op:{switch:!0},before:{},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump"}},{op:{switch:!0},before:{topSectionDoubleTapAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump"}},{op:{switch:!0},before:{roomAutoSwitchEnabled:!1,handGestureAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Refresh"}},{op:{switch:!0},before:{topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Next Page"}},{op:{switch:!0},before:{roomQuickJumpEnabled:!0,topSectionDoubleTapAction:"Disabled"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump"}},{op:{switch:!0},before:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!0,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Room Jump"},after:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Refresh"}},{op:{switch:!1},before:{},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1}},{op:{switch:!1},before:{topSectionDoubleTapAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Disabled"}},{op:{switch:!1},before:{roomAutoSwitchEnabled:!1,handGestureAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,handGestureAction:"Refresh"}},{op:{switch:!1},before:{topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"}},{op:{switch:!1},before:{roomQuickJumpEnabled:!0,topSectionDoubleTapAction:"Disabled"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Disabled"}},{op:{switch:!1},before:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!0,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Room Jump"},after:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Disabled",handGestureAction:"Refresh"}},{op:{trigger:"Automatic"},before:{},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!0}},{op:{trigger:"Automatic"},before:{topSectionDoubleTapAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Disabled"}},{op:{trigger:"Automatic"},before:{roomAutoSwitchEnabled:!1,handGestureAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!0,handGestureAction:"Refresh"}},{op:{trigger:"Automatic"},before:{topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"}},{op:{trigger:"Automatic"},before:{roomQuickJumpEnabled:!0,topSectionDoubleTapAction:"Disabled"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Disabled"}},{op:{trigger:"Automatic"},before:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!0,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Room Jump"},after:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Disabled",handGestureAction:"Refresh"}},{op:{trigger:"Double-Tap Top"},before:{},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump"}},{op:{trigger:"Double-Tap Top"},before:{topSectionDoubleTapAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump"}},{op:{trigger:"Double-Tap Top"},before:{roomAutoSwitchEnabled:!1,handGestureAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Refresh"}},{op:{trigger:"Double-Tap Top"},before:{topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Next Page"}},{op:{trigger:"Double-Tap Top"},before:{roomQuickJumpEnabled:!0,topSectionDoubleTapAction:"Disabled"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump"}},{op:{trigger:"Double-Tap Top"},before:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!0,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Room Jump"},after:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Refresh"}},{op:{trigger:"Double Pinch"},before:{},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,handGestureAction:"Room Jump"}},{op:{trigger:"Double Pinch"},before:{topSectionDoubleTapAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Disabled",handGestureAction:"Room Jump"}},{op:{trigger:"Double Pinch"},before:{roomAutoSwitchEnabled:!1,handGestureAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,handGestureAction:"Room Jump"}},{op:{trigger:"Double Pinch"},before:{topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Room Jump"}},{op:{trigger:"Double Pinch"},before:{roomQuickJumpEnabled:!0,topSectionDoubleTapAction:"Disabled"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Disabled",handGestureAction:"Room Jump"}},{op:{trigger:"Double Pinch"},before:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!0,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Room Jump"},after:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Disabled",handGestureAction:"Room Jump"}},{op:{clearSensor:!0},before:{},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1}},{op:{clearSensor:!0},before:{topSectionDoubleTapAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Disabled"}},{op:{clearSensor:!0},before:{roomAutoSwitchEnabled:!1,handGestureAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,handGestureAction:"Refresh"}},{op:{clearSensor:!0},before:{topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"}},{op:{clearSensor:!0},before:{roomQuickJumpEnabled:!0,topSectionDoubleTapAction:"Disabled"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Disabled"}},{op:{clearSensor:!0},before:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!0,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Room Jump"},after:{roomQuickJumpEnabled:!1,roomAutoSwitchEnabled:!1,topSectionDoubleTapAction:"Disabled",handGestureAction:"Refresh"}}],readCases:[{document:{},on:!1,trigger:"Double-Tap Top"},{document:{topSectionDoubleTapAction:"Room Jump"},on:!0,trigger:"Double-Tap Top"},{document:{roomAutoSwitchEnabled:!1,handGestureAction:"Room Jump"},on:!0,trigger:"Double Pinch"},{document:{topSectionDoubleTapAction:"Activate Scene",handGestureAction:"Next Page"},on:!1,trigger:"Double-Tap Top"},{document:{roomQuickJumpEnabled:!0,topSectionDoubleTapAction:"Disabled"},on:!0,trigger:"Double-Tap Top"},{document:{roomQuickJumpSourceEntityId:"sensor.watch_area",roomQuickJumpEnabled:!0,roomAutoSwitchEnabled:!0,topSectionDoubleTapAction:"Room Jump",handGestureAction:"Room Jump"},on:!0,trigger:"Automatic"}]},fallback:{stay:"__stay__",firstAvailable:null,watchFallbackNames:["favorites","nearby","home"],rule:"Stay on current page stores the sentinel; First available page stores no key, and the watch then takes a page whose normalized name is one of watchFallbackNames, else the first page. A page id is a page's id as stored. The pages offered are the listed pages that are neither system nor hidden pages."},mappings:{rule:"roomQuickJumpMappings maps a normalized room name to a page id. A room set to no page has no key, and an empty mapping is no key at all. The watch normalizes every key before it compares, and also takes a key that contains the room or is contained by it."},pointControl:{domains:[{domain:"light",label:"Light"},{domain:"switch",label:"Switch"},{domain:"fan",label:"Fan"},{domain:"cover",label:"Cover"},{domain:"scene",label:"Scene"},{domain:"script",label:"Script"},{domain:"climate",label:"Climate"},{domain:"media_player",label:"Player"},{domain:"lock",label:"Lock"},{domain:"input_boolean",label:"Toggle"}],heading:{min:0,max:359,rule:"Degrees clockwise from north. The watch shows its compass heading, snapped to 5, for the user to type in; the panel takes a typed or dialled whole degree."},newTarget:"A target added in the panel starts at heading 0 with the entity's friendly name from its id as the label.",switches:[{key:"pointControlTapToToggle",label:"Tap to Toggle",onDetail:"Tap immediately toggles the aimed entity",offDetail:"Tap opens the point control overlay",absent:!1},{key:"pointControlLiveTile",label:"Live Point Control Tile",onDetail:"Show live needle and aimed entity on grid tile",offDetail:"Show live needle and aimed entity on grid tile",absent:!1}],aim:{key:"pointControlAim",absent:"face",options:[{value:"face",label:"Raise Wrist",detail:"Raise your wrist as if to read the time and face the device."},{value:"point",label:"Point Finger",detail:"Point your arm at the device, as with a finger. The watch turns its reading for the wrist it is on."}],rule:"A target's direction is the device's direction from where you stand, degrees clockwise from magnetic north, whichever way you aim. Face: the watch's 12 o'clock is the pointer. Point: the arm is the pointer: the watch adds 90 degrees on the left wrist and takes 90 away on the right."}},zones:{cleanCases:[{input:{kitchen:[]},output:null},{input:{den:[{entityId:"light.a",centerHeading:0}],kitchen:[]},output:{den:[{entityId:"light.a",centerHeading:0}],kitchen:[]}},{input:{den:[{entityId:" ",centerHeading:0}]},output:null},{input:{den:[{entityId:" ",centerHeading:0},{entityId:"light.a",centerHeading:10}],hall:[{entityId:"",centerHeading:0}]},output:{den:[{entityId:" ",centerHeading:0},{entityId:"light.a",centerHeading:10}]}},{input:{"living room":[{entityId:"light.tv",centerHeading:90,label:"TV"},{entityId:"switch.fan",centerHeading:180}]},output:{"living room":[{entityId:"light.tv",centerHeading:90,label:"TV"},{entityId:"switch.fan",centerHeading:180}]}}],encodeCases:[{rooms:{"living room":[{entityId:"light.tv_backlight",centerHeading:90,label:"TV / Lamp"},{entityId:"switch.fan",centerHeading:272.5}]},parsed:{"living room":[{centerHeading:90,entityId:"light.tv_backlight",label:"TV / Lamp"},{centerHeading:272.5,entityId:"switch.fan"}]},slashEscaped:!0},{rooms:{kitchen:[{entityId:"light.kitchen",centerHeading:0}]},parsed:{kitchen:[{centerHeading:0,entityId:"light.kitchen"}]},slashEscaped:!1},{rooms:{den:[]},parsed:{den:[]},slashEscaped:!1},{rooms:{b\u00FCro:[{entityId:"light.b\xFCro",centerHeading:359,label:'Schreibtisch "neu"'}]},parsed:{b\u00FCro:[{centerHeading:359,entityId:"light.b\xFCro",label:'Schreibtisch "neu"'}]},slashEscaped:!1}],decodeCases:[{json:'{"kitchen":[{"entityId":"light.a","centerHeading":0}],"living room":[{"entityId":"light.b","centerHeading":359.5,"label":"Lamp"}]}',rooms:{kitchen:[{entityId:"light.a",centerHeading:0}],"living room":[{entityId:"light.b",centerHeading:359.5,label:"Lamp"}]}},{json:'{"den":[{"entityId":"light.a","centerHeading":45,"label":"A","extra":1}]}',rooms:{den:[{entityId:"light.a",centerHeading:45,label:"A"}]}},{json:'{"den":[{"entityId":"light.a","centerHeading":45,"label":null}]}',rooms:{den:[{entityId:"light.a",centerHeading:45}]}},{json:'{"den":[]}',rooms:{den:[]}},{json:'{"den":[{"entityId":"light.a"}]}',rooms:{}},{json:'{"den":[{"entityId":"light.a","centerHeading":"45"}]}',rooms:{}},{json:'{"den":[{"entityId":"light.a","centerHeading":45}],"hall":{"entityId":"light.b"}}',rooms:{}},{json:"[]",rooms:{}},{json:"not json",rooms:{}},{json:"",rooms:{}}]}};var A=Hn,p=A.keys,N=A.fallback.stay,T="Room Jump",O=A.switching.absent.handGestureAction??"Refresh",$="Room Jump",z="Disabled",xe=A.pointControl.domains.map(e=>e.domain);function x(e){return e.toLowerCase().replace(/[_-]/g," ").replace(/[^a-z0-9 ]/g," ").split(" ").filter(o=>o!=="").join(" ")}var zo=/^[+-]?(?:nan|inf|infinity|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|0x(?:[0-9a-f]+\.?[0-9a-f]*|\.[0-9a-f]+)(?:p[+-]?\d+)?)$/,Bo=new Set(A.roomValue.notRoom);function J(e){let o=e.trim();if(o==="")return!1;let t=o.toLowerCase();return Bo.has(t)||zo.test(t)?!1:/[\p{L}\p{M}]/u.test(t)}function Pn(e,o){if(o===void 0)return;let t=typeof o.state=="string"?o.state.trim():"";if(e.startsWith("person."))return J(t)?t:void 0;if(J(t))return t;let n=o.attributes?.[A.roomValue.attribute];if(typeof n=="string"&&J(n))return n.trim()}function Mn(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function Uo(e){if(!Mn(e))return;let{entityId:o,centerHeading:t,label:n}=e;if(!(typeof o!="string"||typeof t!="number"||!Number.isFinite(t))&&!(n!=null&&typeof n!="string"))return typeof n=="string"?{entityId:o,centerHeading:t,label:n}:{entityId:o,centerHeading:t}}function H(e){if(e==null||e==="")return{ok:!0,rooms:[]};if(typeof e!="string")return{ok:!1};let o;try{o=JSON.parse(e)}catch{return{ok:!1}}if(!Mn(o))return{ok:!1};let t=[];for(let[n,r]of Object.entries(o)){if(!Array.isArray(r))return{ok:!1};let i=[];for(let a of r){let s=Uo(a);if(s===void 0)return{ok:!1};i.push(s)}t.push([n,i])}return{ok:!0,rooms:t}}function te(e){let o=e.filter(([,t])=>t.length===0||t.some(n=>n.entityId.trim()!==""));if(!(o.length===0||o.every(([,t])=>t.length===0)))return o}function ne(e){let o={};for(let[t,n]of e)o[t]=n.map(r=>r.label===void 0?{entityId:r.entityId,centerHeading:r.centerHeading}:{entityId:r.entityId,centerHeading:r.centerHeading,label:r.label});return JSON.stringify(o).replace(/\//g,"\\/")}function ke(e,o){if(e.length!==o.length)return!1;let t=new Map(o);return t.size!==o.length?!1:e.every(([n,r])=>{let i=t.get(n);return i!==void 0&&i.length===r.length&&r.every((a,s)=>a.entityId===i[s].entityId&&a.centerHeading===i[s].centerHeading&&a.label===i[s].label)})}function B(e){return Number.isFinite(e)?(Math.round(e)%360+360)%360:0}function Se(e){return["N","NE","E","SE","S","SW","W","NW"][Math.floor(((e+22.5)%360+360)%360/45)%8]}function Re(e){let o=e.indexOf(".");return o<0?e:e.slice(o+1).split("_").map(t=>t.charAt(0).toUpperCase()+t.slice(1)).join(" ")}function In(e){return e.split(" ").filter(o=>o!=="").map(o=>o.charAt(0).toUpperCase()+o.slice(1)).join(" ")}function E(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function W(e,o){if(e===o)return!0;if(Array.isArray(e)||Array.isArray(o))return!Array.isArray(e)||!Array.isArray(o)||e.length!==o.length?!1:e.every((t,n)=>W(t,o[n]));if(E(e)&&E(o)){let t=Object.keys(e);return t.length!==Object.keys(o).length?!1:t.every(n=>Object.hasOwn(o,n)&&W(e[n],o[n]))}return!1}var Ln=new Map(A.pointControl.switches.map(e=>[e.key,e.absent]));function Jn(e,o,t){return Object.hasOwn(e,o)?t!==void 0&&W(e[o],t):t===void 0||Ln.has(o)&&Ln.get(o)===t}function Ee(e,o){let t=structuredClone(e);for(let[n,r]of o)r===void 0?delete t[n]:t[n]=structuredClone(r);return t}function Te(e,o,t){let n=new Map(o);for(let[r,i]of t)Jn(e,r,i)?n.delete(r):n.set(r,i);return n}function V(e,o){return e===void 0?[]:[...o.entries()].filter(([t,n])=>!Jn(e,t,n)).map(([t])=>t)}function Cn(e,o,t){let n=new Map(t);for(let r of new Set([...e.keys(),...o.keys()])){let i=e.get(r),a=o.get(r);W(i,a)||(a===void 0?n.delete(r):n.set(r,a))}return n}function Ae(e){return new Map(E(e)?Object.entries(e):[])}function $e(e,o,t){let n=new Map(t);for(let[r,i]of t)if(!W(e[r],o[r])){if(r===p.mappings){let a=Cn(Ae(e[r]),Ae(i),Ae(o[r]));n.set(r,a.size===0?void 0:Object.fromEntries(a))}else if(r===p.zones){let a=H(e[r]),s=H(i),c=H(o[r]);if(!a.ok||!s.ok||!c.ok)continue;let l=te([...Cn(new Map(a.rooms),new Map(s.rooms),new Map(c.rooms))]);l===void 0?n.set(r,void 0):n.set(r,ke(l,c.rooms)?o[r]:ne(l))}else if(r===p.topSectionDoubleTap||r===p.handGesture){let a=r===p.topSectionDoubleTap?$:T;e[r]===a&&i!==a&&o[r]!==a&&n.delete(r)}}return n}function U(e,o){let t=e[o];return typeof t=="string"?t:void 0}function oe(e,o){let t=e[o];return typeof t=="boolean"?t:void 0}function F(e){let o={},t=U(e,p.sensor);t!==void 0&&(o.roomQuickJumpSourceEntityId=t);let n=oe(e,p.legacyQuickJump);n!==void 0&&(o.roomQuickJumpEnabled=n);let r=oe(e,p.autoSwitch);r!==void 0&&(o.roomAutoSwitchEnabled=r);let i=U(e,p.topSectionDoubleTap);i!==void 0&&(o.topSectionDoubleTapAction=i);let a=U(e,p.handGesture);return a!==void 0&&(o.handGestureAction=a),o}function Wo(e){let o=F(e),t=o.topSectionDoubleTapAction===$||(o.roomQuickJumpEnabled??!1),n=(o.handGestureAction??O)===T;return t||(o.roomAutoSwitchEnabled??!1)||n}function Vo(e){let o=F(e);return o.roomAutoSwitchEnabled??!1?"Automatic":(o.handGestureAction??O)===T?"Double Pinch":"Double-Tap Top"}function re(e){let o={},t=e[p.mappings];if(E(t))for(let[r,i]of Object.entries(t))typeof i=="string"&&(o[r]=i);let n=r=>oe(e,r)??A.pointControl.switches.find(i=>i.key===r)?.absent??!1;return{sensor:(U(e,p.sensor)??"").trim(),switching:Wo(e),trigger:Vo(e),fallback:(U(e,p.fallback)??"").trim(),mappings:o,zones:H(e[p.zones]),tapToToggle:n(p.tapToToggle),liveTile:n(p.liveTile),aim:e[p.aim]==="point"?"point":"face"}}function _e(e,o){let t=new Map;for(let n of A.switching.keys)e[n]!==o[n]&&t.set(n,o[n]);return t}function Fo(e){delete e.roomQuickJumpSourceEntityId,e.roomQuickJumpEnabled=!1,e.roomAutoSwitchEnabled=!1,e.handGestureAction===T&&(e.handGestureAction=O),e.topSectionDoubleTapAction===$&&(e.topSectionDoubleTapAction=z)}function Nn(e,o){let t=o.trim();return t!==""?new Map([[p.sensor,t]]):Go(e)}function Go(e){let o=F(e),t={...o};return Fo(t),_e(o,t)}function zn(e,o){let t=F(e),n={...t};return o?(n.topSectionDoubleTapAction=$,n.roomQuickJumpEnabled=!1,n.roomAutoSwitchEnabled=!1,n.handGestureAction===T&&(n.handGestureAction=O)):(n.roomQuickJumpEnabled=!1,n.roomAutoSwitchEnabled=!1,n.handGestureAction===T&&(n.handGestureAction=O),n.topSectionDoubleTapAction===$&&(n.topSectionDoubleTapAction=z)),_e(t,n)}function De(e,o){let t=F(e),n={...t};switch(o){case"Automatic":n.roomAutoSwitchEnabled=!0,n.roomQuickJumpEnabled=!1,n.handGestureAction===T&&(n.handGestureAction=O),n.topSectionDoubleTapAction===$&&(n.topSectionDoubleTapAction=z);break;case"Double-Tap Top":n.roomAutoSwitchEnabled=!1,n.roomQuickJumpEnabled=!1,n.topSectionDoubleTapAction=$,n.handGestureAction===T&&(n.handGestureAction=O);break;case"Double Pinch":n.roomAutoSwitchEnabled=!1,n.roomQuickJumpEnabled=!1,n.topSectionDoubleTapAction===$&&(n.topSectionDoubleTapAction=z),n.handGestureAction=T;break}return _e(t,n)}function Bn(e){let o=e.trim();return new Map([[p.fallback,o===""?void 0:o]])}function Un(e,o){return new Map([[e,o]])}function Wn(e){return new Map([[p.aim,e===A.pointControl.aim.absent?void 0:e]])}function I(e,o){let t=e.mappings[o];if(t!==void 0)return t.trim();for(let[n,r]of Object.entries(e.mappings))if(x(n)===o)return r.trim();return""}function Oe(e,o,t){let n=e[p.mappings],r=E(n)?structuredClone(n):{};for(let a of Object.keys(r))x(a)===o&&delete r[a];let i=t.trim();return i!==""&&(r[o]=i),new Map([[p.mappings,Object.keys(r).length===0?void 0:r]])}function He(e,o){return e.filter(([t])=>x(t)===o).flatMap(([,t])=>t)}function Pe(e,o,t){let n=H(e[p.zones]);if(!n.ok)return;let r=[],i=!1;for(let[s,c]of n.rooms)x(s)!==o?r.push([s,c]):i||(r.push([o,t]),i=!0);i||r.push([o,t]);let a=te(r);return a===void 0?new Map([[p.zones,void 0]]):ke(a,n.rooms)?new Map:new Map([[p.zones,ne(a)]])}function Vn(e,o){let t=new Map,n=re(e);if(I(n,o)!==""||Object.keys(n.mappings).some(i=>x(i)===o))for(let[i,a]of Oe(e,o,""))t.set(i,a);let r=H(e[p.zones]);if(r.ok&&r.rooms.some(([i])=>x(i)===o)){let i=te(r.rooms.filter(([a])=>x(a)!==o));t.set(p.zones,i===void 0?void 0:ne(i))}return t}function Me(e,o,t){return o.lastSeen!==void 0||I(e,o.key)!==""||Object.keys(e.mappings).some(n=>x(n)===o.key)||e.zones.ok&&e.zones.rooms.some(([n])=>x(n)===o.key)?!0:t.some(n=>x(n)===o.key)}function Fn(e){return L(e).filter(o=>!It(o)&&!Mt(o)&&C(o)!=="").map(o=>({id:C(o),name:X(o)}))}function ie(e,o){let t=o.trim().toLowerCase();return t===""?void 0:e.find(n=>n.id.toLowerCase()===t)}function Gn(e){let o=new Map,t=new Map;for(let s of e.history??[]){if(!J(s.state))continue;let c=x(s.state.trim());if(c==="")continue;let l=t.get(c);(l===void 0||s.at>l.at)&&t.set(c,{at:s.at,state:s.state.trim()})}let n=(s,c,l,u)=>{let b=x(s);if(b===""||o.has(b))return;let g=t.get(b)?.at;o.set(b,{key:b,name:l??In(b),area:c,...g===void 0?{}:{lastSeen:g},...u===void 0||u===""?{}:{floorId:u}})};for(let s of e.areas??[])for(let c of[s.name,...s.aliases??[]]){let l=typeof c=="string"?c.trim():"";l!==""&&n(l,!0,l,s.floorId)}for(let s of e.mappingKeys??[])n(s,!1);for(let s of e.zoneKeys??[])n(s,!1);for(let[s,c]of t)o.has(s)||n(s,!1,c.state);for(let s of e.added??[])n(s,!1,s.trim());let r=[...o.values()],i=r.filter(s=>s.lastSeen!==void 0).sort((s,c)=>c.lastSeen-s.lastSeen),a=r.filter(s=>s.lastSeen===void 0).sort((s,c)=>s.name.localeCompare(c.name,void 0,{sensitivity:"base"}));return[...i,...a]}function Qn(e){if(!Array.isArray(e))return[];let o=[];for(let t of e){if(!E(t)||typeof t.name!="string")continue;let n=Array.isArray(t.aliases)?t.aliases.filter(i=>typeof i=="string"):[],r=typeof t.floor_id=="string"&&t.floor_id!==""?t.floor_id:void 0;o.push({name:t.name,aliases:n,...r===void 0?{}:{floorId:r}})}return o}function Kn(e){return Object.values(e??{}).flatMap(o=>{if(typeof o.name!="string"||o.name.trim()==="")return[];let t=typeof o.floor_id=="string"&&o.floor_id!==""?o.floor_id:void 0;return[{name:o.name,...t===void 0?{}:{floorId:t}}]})}function Ie(e){let o=Array.isArray(e)?e:E(e)?Object.values(e):[],t=[];for(let n of o){if(!E(n)||typeof n.floor_id!="string"||n.floor_id==="")continue;let r=typeof n.name=="string"&&n.name.trim()!==""?n.name.trim():n.floor_id;t.some(i=>i.id===n.floor_id)||t.push({id:n.floor_id,name:r})}return t}function jn(e,o){if(!E(e))return[];let t=e[o];if(!Array.isArray(t))return[];let n=[];for(let r of t){if(!E(r))continue;let i=typeof r.s=="string"?r.s:typeof r.state=="string"?r.state:void 0;if(i===void 0)continue;let a,s=typeof r.lc=="number"?r.lc:typeof r.lu=="number"?r.lu:void 0;if(s!==void 0)a=s*1e3;else{let c=typeof r.last_changed=="string"?r.last_changed:typeof r.last_updated=="string"?r.last_updated:void 0,l=c===void 0?NaN:Date.parse(c);Number.isNaN(l)||(a=l)}n.push({state:i,at:a??0})}return n}var qn=24,Qo=64*1024;function Le(e,o="behavior"){return{size:new TextEncoder().encode(JSON.stringify(e)).length,limit:o==="rooms"?Qo:Pt}}var Ko=3;async function Zn(e,o,t){let n=o,r;for(let i=1;;i++){if(i>1&&V(n.document,t).length===0)return{ok:!0,revision:n.revision,document:n.document,merged:!0,alreadySaved:!0,...r?{fresh:r}:{}};let a=Ee(n.document,t);try{let{revision:s}=await e.save(n.revision,a);return{ok:!0,revision:s,document:a,merged:i>1,alreadySaved:!1,...r?{fresh:r}:{}}}catch(s){let{code:c="unknown",message:l}=D(s);if(c!=="conflict"||i>=Ko)return{ok:!1,code:c,message:l,...r?{fresh:r}:{}};try{r=await e.fetch()}catch(u){let b=D(u);return{ok:!1,code:b.code??"unknown",message:b.message}}if(!(r.revision>0)||!E(r.document))return{ok:!1,code:"no_record",message:"Home Assistant holds no settings for this watch.",fresh:r};t=$e(n.document,r.document,t),n={revision:r.revision,document:r.document}}}}function Ce(e){return e!==void 0&&e.revision>0&&E(e.document)?e.document:void 0}var Yn="No watch settings from this watch yet.",ai=Je(void 0);function Je(e,o){return`Rooms are part of the watch's settings. ${Y(e,o)}`}var Xn="Home Assistant holds settings for this watch that this panel cannot read. Update the integration.",eo="The point control targets stored for this watch cannot be read, so they are shown as none and left as they are. Update the integration to change them here.",Ne={stay:"Stay on current page",first:"First available page"};function to(e,o="behavior"){let t=o==="rooms";if(e.ok)return e.alreadySaved?{kind:"ok",text:`Nothing left to save. The ${t?"rooms":"settings"} already had these changes, as revision ${e.revision}.`}:e.merged?{kind:"ok",text:t?"Saved. Room changes made elsewhere meanwhile were kept.":"Saved. Settings changed elsewhere meanwhile were kept."}:void 0;let n=e.message.trim();switch(e.code){case"conflict":return{kind:"warn",text:`Not saved. ${t?"This home's rooms":"The watch's settings"} kept changing elsewhere while saving. Your edits are kept, so try Save again in a moment.`};case"no_record":return{kind:"warn",text:t?"Not saved. Home Assistant no longer holds rooms for this home.":"Not saved. Home Assistant no longer holds settings for this watch."};case"not_for_iphone":return{kind:"err",text:`Not saved. ${Ot()}`};case"busy":return{kind:"warn",text:"Already saving. Wait a moment for that save to finish."};case"unavailable":return{kind:"warn",text:`Not saved. Home Assistant could not store the ${t?"rooms":"settings"} just now. Your edits are kept, so try again in a moment.`};default:return{kind:"err",text:`Not saved${n===""?".":`: ${n}`}`}}}function ze(e){return e===""?"first":e===N?"stay":"page"}function no(e){return e?.device_kind==="iphone"||Rt(e)?"rooms":"behavior"}var jo=1,si=[p.legacyQuickJump,p.sensor,p.fallback,p.mappings,p.autoSwitch,p.zones],qo=[p.topSectionDoubleTap,p.handGesture,p.tapToToggle,p.liveTile,p.aim];function Be(e){return new Map([...e].filter(([o])=>!qo.includes(o)))}function oo(e){return oe(e,p.autoSwitch)??!1}function ro(e,o){return Be(o?De(e,"Automatic"):new Map([[p.autoSwitch,!1]]))}function io(){return{schemaVersion:jo}}function ao(e){let o=D(e).code;return o==="invalid"||o==="unknown_command"}var so="The double-tap on the page title, the double pinch and the point control settings come from this watch's main home.",co="The double-tap on the page title and the point control settings come from this watch's main home.",lo="To jump to your room's page yourself, set Double-tap the page title to Jump to a room in Settings.",po="Double-tap the page title to jump to your room's page. Change it in Settings.",uo="No rooms for this home yet.",mo="Update the integration to edit this home's rooms here.",ho="Home Assistant holds rooms for this home that this panel cannot read. Update the integration.",P="Switch automatically";var Zo=100,ae=class{constructor(o,t){this.edits=new Map;this.undoStack=[];this.redoStack=[];this.saving=!1;this.document=o,this.revision=t}get effective(){return Ee(this.document,this.edits)}get pending(){return this.edits}get dirty(){return V(this.document,this.edits).length>0}get canUndo(){return this.undoStack.length>0}get canRedo(){return this.redoStack.length>0}apply(o,t){if(this.saving)return!1;let n=Te(this.document,this.edits,o);return Yo(n,this.edits)?!1:((t===void 0||t!==this.coalesceKey)&&(this.undoStack.push(new Map(this.edits)),this.undoStack.length>Zo&&this.undoStack.shift()),this.coalesceKey=t,this.redoStack=[],this.edits=n,!0)}endCoalesce(){this.coalesceKey=void 0}undo(){if(this.saving)return!1;let o=this.undoStack.pop();return o===void 0?!1:(this.redoStack.push(this.edits),this.edits=o,this.coalesceKey=void 0,!0)}redo(){if(this.saving)return!1;let o=this.redoStack.pop();return o===void 0?!1:(this.undoStack.push(this.edits),this.edits=o,this.coalesceKey=void 0,!0)}discard(){return this.edits.size===0||this.saving?!1:(this.undoStack.push(this.edits),this.redoStack=[],this.edits=new Map,this.coalesceKey=void 0,!0)}rebase(o,t){let n=$e(this.document,o,this.edits);return this.document=o,this.revision=t,this.edits=Te(o,new Map,n),this.undoStack=[],this.redoStack=[],this.coalesceKey=void 0,this.edits.size>0}};function Yo(e,o){if(e.size!==o.size)return!1;for(let[t,n]of e)if(!o.has(t)||JSON.stringify(n)!==JSON.stringify(o.get(t)))return!1;return!0}var _=new Map;function se(e){return _.get(e)}function fo(e){_.delete(e)}function Ue(e,o,t){let n=_.get(e);if(n===void 0){let a=new ae(o,t);return _.set(e,a),{draft:a,mergedIntoEdits:!1}}if(n.saving||t===n.revision)return{draft:n,mergedIntoEdits:!1};let r=n.dirty,i=n.rebase(o,t);return{draft:n,mergedIntoEdits:r&&i}}function We(e,o){let t=_.get(e);if(t===void 0){let n=new ae(o,0);return _.set(e,n),n}return t.revision>0&&!t.saving&&t.rebase(o,0),t}function Ve(){for(let e of _.values())if(e.dirty)return!0;return!1}function go(){for(let[e,o]of _)o.saving||_.delete(e)}async function wo(e,o){if(e.saving)return{ok:!1,code:"busy",message:"A save is running."};let t=new Map(e.pending);e.saving=!0;let n=Zn(o,{revision:e.revision,document:e.document},t);e.saveDone=n;try{let r=await n;if(e.saving=!1,r.ok)e.rebase(r.document,r.revision);else if(r.fresh!==void 0&&r.fresh.revision>0){let i=r.fresh.document;i!==void 0&&typeof i=="object"&&!Array.isArray(i)&&e.rebase(i,r.fresh.revision)}return r}finally{e.saving=!1}}function ce(e){return e.phone===!0}function Ke(e){return e.phoneLayout===void 0?e.screen??Xo:en(e.phoneLayout)}var bo="var(--wa-hue-pink)",Xo={width:208,height:248};function de(e,o){let t=e.states[o]?.attributes?.friendly_name;return typeof t=="string"&&t.trim()!==""?t:o}function je(e,o){let t=o.indexOf(".");return{entityId:o,displayName:o===""?"":de(e,o),domain:t<0?"":o.slice(0,t)}}function qe(e,o){return o.some(t=>e.dirty.has(t))}function Ze(e){return e?d`<span class="sec-dot rm-dirty" title="Changed, not saved yet" aria-label="Changed"></span>`:m}function Fe(e,o,t=!1){let n=e.uiState.get(o);return typeof n=="boolean"?n:t}function Ge(e,o,t){e.uiState.set(o,!t),e.requestUpdate()}function k(e){return e.phone===!0?e.android===!0?"phone":"iPhone":"watch"}function er(e,o,t="watch"){if(o==="")return{line:Ye(t),tone:"none"};let n=e.states[o];if(n===void 0)return{line:"Home Assistant has no entity with this id now.",tone:"warn"};let r=Pn(o,n),i=typeof n.state=="string"?n.state:"";if(r===void 0)return{line:`Now "${i}", which the ${t} does not read as a room.`,tone:"warn"};let a=x(r);return{line:`Now in ${r}${a===""?`, whose name has no letter or digit the ${t} can match`:""}.`,tone:a===""?"warn":"ok"}}var Qe="https://github.com/agittins/bermuda";function Ye(e="watch"){return`No room sensor picked. The ${e} looks for one by its name, such as a Bermuda area sensor. Pick one to be sure.`}var ki=Ye();function xo(e="watch"){return`Bermuda uses Bluetooth to tell which room your ${e} is in. Rooms works best with its area sensor. Add Bermuda to Home Assistant, then pick its sensor here.`}var Si=xo();function tr(e,o){if(o==="")return!1;let t=e.states[o];if((typeof t?.attributes?.device_class=="string"?t.attributes.device_class:"").toLowerCase().startsWith("bermuda"))return!0;let r=typeof t?.attributes?.friendly_name=="string"?t.attributes.friendly_name:"";return`${o} ${r}`.toLowerCase().includes("bermuda")}function nr(e){let o=e.indexOf("Bermuda");return o<0?e:d`${e.slice(0,o)}<a href=${Qe} target="_blank" rel="noopener noreferrer">Bermuda</a>${e.slice(o+7)}`}function ko(e,o,t,n){let r=[...n,...o.map(i=>[i.id,i.name])];return t!==""&&!n.some(([i])=>i===t)&&ie(o,t)===void 0&&r.push([t,`A page not on this ${k(e)}`]),r}function So(e,o){return ie(e,o)?.id??o}function or(e,o){return o===""?"":ie(e.pages,o)?.name??`A page not on this ${k(e)}`}function Ro(e,o){let t=o.trim().toLowerCase();if(t!=="")return L(e.pagesDocument).find(n=>C(n).toLowerCase()===t)}function Xe(e,o,t,n,r,i=""){return d`<select class="rm-select ${i}" aria-label=${e} ?disabled=${r}
    @click=${a=>a.stopPropagation()}
    @change=${a=>{r||n(a.target.value)}}>
    ${t.map(([a,s])=>d`<option value=${a} .selected=${a===o}>${s}</option>`)}
  </select>`}function rr(e){return e.rooms.filter(o=>Me(e.view,o,e.added??[]))}function ir(e){return e.rooms.filter(o=>o.area&&!Me(e.view,o,e.added??[]))}function ar(e,o){let t=e.uiState.get("pick");return o.find(n=>n.key===t)??o[0]}function sr(e,o=[]){let t=new Set(o.map(i=>i.id)),n=o.map(i=>({name:i.name,rooms:e.filter(a=>a.floorId===i.id)})).filter(i=>i.rooms.length>0),r=e.filter(i=>i.floorId===void 0||!t.has(i.floorId));return r.length>0&&n.push({name:n.length>0?"Other":"",rooms:r}),n}function G(e,o){e.uiState.set("pick",o),e.requestUpdate()}function dr(e,o){let t=e.view.zones.ok?He(e.view.zones.rooms,o.key).length:0;return t===0?"":t===1?"1 thing to point at":`${t} things to point at`}function Ao(e,o){let t=x(o);t!==""&&(e.addRoom(o.trim()),G(e,t))}function Q(e){return e.home===!0?oo(e.document):e.view.switching}function yo(e){let{view:o}=e;return d`<div class="rm-stack rm-sensor-field" title=${o.sensor===""?"":"Clearing the sensor turns Switch pages by room off."}>${ee({hass:e.hass},"Room sensor",je(e.hass,o.sensor),t=>{e.busy||e.write(Nn(e.document,t.entityId))},"rooms:sensor",{clearable:!0})}</div>`}function vo(e){let o=e.home===!0,t=Q(e),n=o?P:"Switch pages by room",r=s=>{e.busy||e.write(o?ro(e.document,s):zn(e.document,s))},i=A.switching.triggers,a=i.find(s=>s.value===e.view.trigger)?.help??"";return d`<div class="rm-status-switch">${we(n,t,r)}</div>
    ${o?ce(e)?d`<p class="rm-help rm-status-wide rm-main-house rm-phone-jump">
          <span>${e.titleJump===!0?po:lo}</span>
          ${e.openSettings===void 0?m:d`<button type="button" class="rm-btn rm-small" @click=${()=>e.openSettings?.()}>Open Settings</button>`}
        </p>`:d`<p class="rm-help rm-status-wide rm-main-house">${e.wear===!0?co:so}</p>`:t?d`<div class="rm-when rm-status-wide">
        <span class="rm-when-l" id="rm-when-l">Switch</span>
        <div class="seg rm-seg" role="radiogroup" aria-labelledby="rm-when-l">
          ${i.map(s=>{let c=s.value===e.view.trigger;return d`<button type="button" role="radio" aria-checked=${c?"true":"false"} class=${c?"on":""} ?disabled=${e.busy}
              @click=${()=>{!e.busy&&!c&&e.write(De(e.document,s.value))}}>${s.label}</button>`})}
        </div>
        <span class="rm-when-help">${a}</span>
      </div>`:m}`}function cr(e){let o=k(e);return Q(e)?e.home===!0||e.view.trigger==="Automatic"?`The ${o} opens a room's page when the room sensor says you walked in.`:`The ${o} opens the page of the room you are in when you ask it to.`:ce(e)&&e.titleJump===!0?`${P} is off, so the ${o} changes pages only when you double-tap the page title.`:e.home===!0?`${P} is off, so the ${o} does not change pages when you walk in.`:"Room pages are off. Turn on Switch pages by room to use the pages below."}function lr(e){return ce(e)&&e.titleJump===!0?`${P} is off. These pages open when you double-tap the page title.`:To(e)?`Nothing opens these pages until you turn on ${Eo(e)} at the top.`:`${P} is off. These pages still open with Room Jump.`}function Eo(e){return e.home===!0?P:"Switch pages by room"}function To(e){return Q(e)?!1:e.phone===!0?!(ce(e)&&e.titleJump===!0):e.home!==!0}function pr(e,o){let t=o.filter(r=>I(e.view,r.key)!=="").length,n=`Turn on ${Eo(e)} above to use`;return t===0?`No room has a page yet. ${n} them.`:t===1?`1 room has a page. ${n} it.`:`${t} rooms have pages. ${n} them.`}var ur=[p.sensor,p.autoSwitch,p.legacyQuickJump,p.topSectionDoubleTap,p.handGesture];function mr(e){let{view:o}=e,t=Ze(qe(e,ur));if(o.sensor==="")return d`<section class="rm-card rm-lit rm-start" aria-label="Start here">
      <span class="rm-eyebrow">Start here${t}</span>
      <h3 class="rm-start-title">Tell the ${k(e)} which room you are in</h3>
      <p class="rm-pitch">${xo(k(e))}</p>
      <div class="rm-start-row">
        ${yo(e)}
        <a class="rm-btn rm-bermuda-link" href=${Qe} target="_blank" rel="noopener noreferrer">Get Bermuda</a>
      </div>
      <p class="rm-help">${nr(Ye(k(e)))}</p>
      <div class="rm-start-switch">${vo(e)}</div>
    </section>`;let n=Fe(e,"sensorOpen"),r=tr(e.hass,o.sensor),i=er(e.hass,o.sensor,k(e));return d`<section class="rm-card rm-lit rm-status" aria-label="Switch pages by room">
    <span class="rm-ichip" aria-hidden="true">${v("home")}</span>
    <div class="rm-status-text">
      <p class="rm-now ${Q(e)?"":"off"}">${cr(e)}${t}</p>
      <div class="rm-sensor-line">
        ${r?d`<span class="rm-bermuda-ok">${v("check")}<span>${de(e.hass,o.sensor)}, a Bermuda sensor</span></span>`:d`<span class="rm-sensor-name">${de(e.hass,o.sensor)}.</span>
            <span class="rm-sensor-hint"><a href=${Qe} target="_blank" rel="noopener noreferrer">Bermuda</a> works best.</span>`}
        <button type="button" class="rm-btn rm-small" aria-expanded=${n?"true":"false"}
          @click=${()=>Ge(e,"sensorOpen",n)}>${n?"Done":"Change"}</button>
      </div>
    </div>
    ${!n&&i.tone==="warn"?d`<div class="rm-reading rm-status-wide"><i class="rm-dot warn" aria-hidden="true"></i><span>${i.line}</span></div>`:m}
    ${n?d`<div class="rm-sensor-edit rm-status-wide">
      ${yo(e)}
      <div class="rm-reading"><i class="rm-dot ${i.tone}" aria-hidden="true"></i><span>${i.line}</span></div>
    </div>`:m}
    ${vo(e)}
  </section>`}var hr=.16;function $o(e,o){return Math.round(Ke(e).height*o*100)/100}var fr=.06,gr=.58,wr=.5;function br(e){return e.phoneLayout===void 0?hr:fr}function _o(e){return e.phoneLayout!==void 0?e.narrow===!0?wr:gr:e.narrow===!0?1:Lr}function Do(e){return e.phoneLayout===void 0?{}:{phone:e.phoneLayout}}function Oo(e,o){let t=Ro(e,o),n=Ke(e),r=br(e),i=e.phoneLayout,a=i===void 0?{width:n.width,height:n.height}:i.model.screen,s=`--rm-screen-h: ${$o(e,r)}px; --rm-thumb-w: ${Math.round(a.width*r)}px; --rm-thumb-h: ${Math.round(a.height*r)}px`;return t===void 0?d`<span class="rm-thumb empty ${i===void 0?"":"phone"}" aria-hidden="true" style=${s}></span>`:d`<span class="rm-thumb ${i===void 0?"":"phone"}" aria-hidden="true" title=${X(t)} style=${s}>${be({page:t,pages:[t],screen:n,states:e.hass.states,...e.icons?{icons:e.icons}:{},scale:r,...Do(e),...e.appVersion===void 0?{}:{appVersion:e.appVersion}})}</span>`}function yr(e,o,t){let n=I(e.view,o.key),r=So(e.pages,n),i=Vn(e.document,o.key),a=i.size>0||(e.added??[]).some(c=>x(c)===o.key),s=c=>{c.stopPropagation(),!e.busy&&(e.forgetRoom?.(o.key),i.size>0&&e.write(i),e.requestUpdate())};return d`<li class="rm-row ${t?"on":""}" @click=${()=>G(e,o.key)}>
    <span class="rm-row-room">
      <button type="button" class="rm-row-name" aria-pressed=${t?"true":"false"} title=${`Show this room on the ${k(e)}`}
        @click=${c=>{c.stopPropagation(),G(e,o.key)}}>${o.name}</button>
    </span>
    <span class="rm-arrow" aria-hidden="true">${v("arrow")}</span>
    <span class="rm-row-page">
      ${Oo(e,n)}
      ${Xe(`Page for ${o.name}`,r,ko(e,e.pages,r,[["","No page"]]),c=>{e.write(Oe(e.document,o.key,c)),G(e,o.key)},e.busy)}
    </span>
    <span class="rm-row-end">${a?d`<button type="button" class="rm-row-x" aria-label=${`Remove ${o.name}`} ?disabled=${e.busy}
      title="Take this room off: its page and its things to point at go. Undo brings them back." @click=${s}>${v("close")}</button>`:m}</span>
  </li>`}function vr(e,o){let t=String(e.uiState.get("addRoom")??""),n=x(t),r=n!==""&&o.some(a=>a.key===n),i=()=>{n===""||r||(e.uiState.set("addRoom",""),Ao(e,t))};return d`<div class="rm-add-room">
    <input type="text" placeholder="Add a room by name" aria-label="Room name" .value=${t}
      @input=${a=>{e.uiState.set("addRoom",a.target.value),e.requestUpdate()}}
      @keydown=${a=>{a.key==="Enter"&&(a.preventDefault(),i())}} />
    <button type="button" class="rm-btn" ?disabled=${n===""||r} @click=${i}>${v("plus")}<span>Add</span></button>
  </div>
  ${t.trim()!==""&&n===""?d`<p class="rm-help warn">The ${k(e)} matches room names by their letters a to z and digits, and this name has none.</p>`:m}
  ${r?d`<p class="rm-help">That room is in the list.</p>`:d`<p class="rm-help">For a name the sensor says that is not an area in Home Assistant.</p>`}`}function xr(e){let o=ze(e.view.fallback),t=o==="first"?"":o==="stay"?N:So(e.pages,e.view.fallback);return d`<div class="rm-row rm-else">
    <span class="rm-row-room">
      <b class="rm-else-name">Anywhere else</b>
      <span class="rm-row-sub">A room with no page, or when the room cannot be told</span>
    </span>
    <span class="rm-arrow" aria-hidden="true">${v("arrow")}</span>
    <span class="rm-row-page">
      ${Oo(e,o==="page"?e.view.fallback:"")}
      ${Xe("Page anywhere else",t,ko(e,e.pages,t,[[N,Ne.stay],["",Ne.first]]),n=>e.write(Bn(n)),e.busy)}
    </span>
    <span class="rm-row-end"></span>
  </div>`}function kr(e,o,t){let n=ir(e),r=sr(o,e.floors),i=Fe(e,"moreOpen",o.length===0),a=n.length===0?"Add a room":`${n.length} more ${n.length===1?"area":"areas"} in Home Assistant`,s=!Q(e),c=To(e)&&o.length>0&&!Fe(e,"listOpen");return d`<section class="rm-card rm-rules ${s?"off":""}" aria-label="Room pages">
    <div class="rm-rules-head">
      <span class="rm-cap">When I walk into${Ze(qe(e,[p.mappings,p.fallback]))}</span>
      <span class="rm-cap rm-cap-page">the ${k(e)} opens</span>
    </div>
    ${c?d`<button type="button" class="rm-fold rm-folded" aria-expanded="false" @click=${()=>Ge(e,"listOpen",!1)}>
        <span class="rm-chev" aria-hidden="true">${v("right")}</span><span>${pr(e,o)}</span>
      </button>`:d`${s?d`<p class="rm-off-note"><i class="rm-dot" aria-hidden="true"></i><span>${lr(e)}</span></p>`:m}
    ${o.length===0?d`<div class="rm-none">
          <b>${e.roomsState==="loading"?"Reading your rooms":"No rooms yet"}</b>
          <span>${e.roomsState==="loading"?"The areas and what the room sensor reported.":n.length>0?"Pick an area below, or type a name.":"Type a room's name below."}</span>
        </div>`:r.map(l=>d`<div class="rm-group" role="group" aria-label=${l.name===""?"Rooms":l.name}>
          ${l.name===""?m:d`<span class="rm-floor">${l.name}</span>`}
          <ul class="rm-rows">${l.rooms.map(u=>yr(e,u,u.key===t?.key))}</ul>
        </div>`)}
    ${xr(e)}`}
    <button type="button" class="rm-fold" aria-expanded=${i?"true":"false"} @click=${()=>Ge(e,"moreOpen",i)}>
      <span class="rm-chev" aria-hidden="true">${v("right")}</span>${a}
    </button>
    ${i?d`<div class="rm-more">
      ${n.length>0?d`<div class="rm-areas">
        ${n.map(l=>d`<button type="button" class="rm-area" title=${`Add ${l.name} to your rooms`} @click=${()=>Ao(e,l.name)}>+ ${l.name}</button>`)}
        <span class="rm-help rm-areas-help">Click one to give it a page.</span>
      </div>`:m}
      ${vr(e,o)}
    </div>`:m}
  </section>`}function Sr(e,o,t,n){let r=Math.atan2(e-t,n-o)*180/Math.PI;return B(r)}function Rr(e,o,t,n,r){let i=o[t].centerHeading,a=26,s=32,c=(g,y)=>{let S=g*Math.PI/180;return{x:s+Math.sin(S)*y,y:s-Math.cos(S)*y}},l=c(i,a-3),u=g=>{if(e.busy||g.button!==0)return;let y=g.currentTarget,S=y.getBoundingClientRect(),nt=S.width/64,le=ot=>n(Sr((ot.clientX-S.left)/nt,(ot.clientY-S.top)/nt,s,s),r);le(g),y.setPointerCapture?.(g.pointerId);let j=()=>{y.removeEventListener("pointermove",le),y.removeEventListener("pointerup",j),y.removeEventListener("pointercancel",j),e.endCoalesce()};y.addEventListener("pointermove",le),y.addEventListener("pointerup",j),y.addEventListener("pointercancel",j)},b=g=>{let y=g.shiftKey?15:1;if(g.key==="ArrowRight"||g.key==="ArrowUp")n(B(i+y),r);else if(g.key==="ArrowLeft"||g.key==="ArrowDown")n(B(i-y),r);else return;g.preventDefault()};return d`<svg class="rm-dial" viewBox="0 0 64 64" role="slider" tabindex="0" aria-label="Heading"
    aria-valuemin="0" aria-valuemax="359" aria-valuenow=${Math.round(i)} aria-valuetext=${`${Math.round(i)} degrees, ${Se(i)}`}
    @pointerdown=${u} @keydown=${b} @blur=${()=>e.endCoalesce()}>
    <circle class="rm-dial-face" cx=${s} cy=${s} r=${a}></circle>
    ${[0,90,180,270].map(g=>{let y=c(g,a-1),S=c(g,a-5);return pe`<line class="rm-dial-tick" x1=${y.x} y1=${y.y} x2=${S.x} y2=${S.y}></line>`})}
    <text class="rm-dial-n" x=${s} y="13">N</text>
    ${o.map((g,y)=>{if(y===t)return m;let S=c(g.centerHeading,a-3);return pe`<circle class="rm-dial-other" cx=${S.x} cy=${S.y} r="2"></circle>`})}
    <line class="rm-dial-needle" x1=${s} y1=${s} x2=${l.x} y2=${l.y}></line>
    <circle class="rm-dial-tip" cx=${l.x} cy=${l.y} r="3.2"></circle>
    <circle class="rm-dial-hub" cx=${s} cy=${s} r="2.2"></circle>
  </svg>`}function Ar(e,o,t,n){let r=t[n],i=(c,l)=>{if(e.busy)return;let u=t.flatMap((g,y)=>{if(y!==n)return[g];let S=c(g);return S===void 0?[]:[S]}),b=Pe(e.document,o,u);b!==void 0&&e.write(b,l)},a=(c,l)=>i(u=>({...u,centerHeading:B(c)}),l),s=`target:${o}:${n}`;return d`<div class="rm-target">
    ${Rr(e,t,n,a,`${s}:heading`)}
    <div class="rm-target-fields">
      <div class="rm-stack">${ee({hass:e.hass},"Entity",je(e.hass,r.entityId),c=>{let l=c.entityId.trim();l===""||l===r.entityId||i(u=>({...u,entityId:l}))},`rooms:${s}:entity`,{domain:xe,clearable:!1})}</div>
      <label class="field num rm-heading">
        <span>Heading</span>
        <span class="rm-heading-box">
          <input type="number" min="0" max="359" step="1" .value=${String(Math.round(r.centerHeading))} ?disabled=${e.busy}
            aria-label="Heading in degrees"
            @change=${c=>{let l=c.target,u=Number(l.value);if(l.value.trim()===""||Number.isNaN(u)){l.value=String(Math.round(r.centerHeading));return}a(u,`${s}:typed`),e.endCoalesce()}} />
          <span class="rm-compass">° ${Se(r.centerHeading)}</span>
        </span>
      </label>
      ${Gt("Label",r.label??"",c=>i(l=>{let u={entityId:l.entityId,centerHeading:l.centerHeading};return c!==""&&(u.label=c),u},`${s}:label`),{placeholder:Re(r.entityId)})}
    </div>
    <button type="button" class="rm-remove" title="Remove this target" aria-label="Remove this target" ?disabled=${e.busy}
      @click=${()=>i(()=>{})}>${v("close")}</button>
  </div>`}var Er="The easy way to measure a heading is with an iPhone: in HouseLit, open the watch's Rooms page, pick the room and the device, stand where you point from, hold the iPhone flat with its top edge toward the device and choose Set Direction. On the watch, stand in the same place, open Heading from the point control of a room with no targets, face the target and type the number it shows. The number is the device's direction.";function Tr(e,o){let{view:t}=e,n=e.uiState.get(`adding:${o.key}`)===!0,r=s=>d`<div class="rm-sub-h">
    <span>Things to point at</span>
    ${t.zones.ok?d`<button type="button" class="lc-btn rm-add-thing" ?disabled=${e.busy} aria-expanded=${n?"true":"false"}
      @click=${()=>{e.uiState.set(`adding:${o.key}`,!n),e.requestUpdate()}}>${n&&s>0?"Done":"+ Add a thing"}</button>`:m}
  </div>`;if(!t.zones.ok)return d`${r(0)}<p class="rm-help warn">${eo}</p>`;let i=He(t.zones.rooms,o.key),a=`rooms:target-add:${o.key}`;return d`${r(i.length)}
    ${i.length===0&&!n?d`<p class="rm-help">None yet. Add a lamp or a switch you point the ${k(e)} at in this room.</p>`:m}
    ${i.map((s,c)=>Ar(e,o.key,i,c))}
    ${n?d`<div class="rm-stack rm-add-target">${ee({hass:e.hass},"Add a thing",je(e.hass,""),s=>{let c=s.entityId.trim();if(c===""||e.busy||i.some(u=>u.entityId===c))return;let l=Pe(e.document,o.key,[...i,{entityId:c,centerHeading:0,label:Re(c)}]);l!==void 0&&e.write(l),e.uiState.set(`adding:${o.key}`,!1)},a,{domain:xe,clearable:!1})}</div>`:m}
    ${i.length>0?d`<p class="rm-help" title=${Er}>Heading is degrees clockwise from north. Drag the dial or type it.</p>`:m}`}function $r(e,o,t,n){return d`<div class="rm-switch">${we(e,o,n)}<p class="rm-help">${t}</p></div>`}var _r="How you aim";function Dr(e){let{options:o}=A.pointControl.aim,t=o.find(n=>n.value===e.view.aim)?.detail??"";return d`<div class="rm-when rm-aim">
    <span class="rm-when-l" id="rm-aim-l">${_r}</span>
    <div class="seg rm-seg" role="radiogroup" aria-labelledby="rm-aim-l">
      ${o.map(n=>{let r=n.value===e.view.aim;return d`<button type="button" role="radio" aria-checked=${r?"true":"false"} class=${r?"on":""} ?disabled=${e.busy}
          @click=${()=>{!e.busy&&!r&&e.write(Wn(n.value))}}>${n.label}</button>`})}
    </div>
    <span class="rm-when-help">${t}</span>
  </div>`}function Or(e){let{view:o}=e,t={[p.tapToToggle]:o.tapToToggle,[p.liveTile]:o.liveTile};return d`<div class="rm-point-switches" title="One value for every point control tile on this watch.">
    <div class="rm-sub-h"><span>Every room</span></div>
    ${Dr(e)}
    ${A.pointControl.switches.map(n=>{let r=t[n.key]??n.absent;return $r(n.label,r,r?n.onDetail:n.offDetail,i=>{e.busy||e.write(Un(n.key,i))})})}
  </div>`}function Hr(e){if(!e.zones.ok)return"The stored targets cannot be read.";let o=e.zones.rooms.map(([,n])=>n.length).filter(n=>n>0),t=o.reduce((n,r)=>n+r,0);return t===0?"Off in every room.":`${t} ${t===1?"thing":"things"} in ${o.length} ${o.length===1?"room":"rooms"}.`}function Pr(e,o){e.openMode!==void 0?e.openMode(o):An(o)}function Mr(e){let o=k(e);return e.view.sensor===""?`Pick a room sensor in Rooms first, so the ${o} knows which room you are in.`:`The ${o} knows the room from the room sensor in Rooms: ${de(e.hass,e.view.sensor)}.`}function Ir(e,o,t){let n=e.home===!0,r=n?[p.zones]:[p.zones,p.aim,p.tapToToggle,p.liveTile],i=a=>{let s=dr(e,a);return s===""?a.name:`${a.name}, ${s}`};return d`<section class="rm-card rm-lit rm-point rm-point-page" aria-label="Point control">
    <div class="rm-point-intro">
      <span class="rm-ichip" aria-hidden="true">${v("tap")}</span>
      <div class="rm-status-text">
        <p class="rm-now">Point the ${k(e)} at a lamp or a switch to control it.${Ze(qe(e,r))}</p>
        <div class="rm-sensor-line">
          <span class=${e.view.sensor===""?"rm-warn":""}>${Mr(e)}</span>
          <button type="button" class="rm-btn rm-small" @click=${()=>Pr(e,"rooms")}>Open Rooms</button>
        </div>
        <span class="rm-point-sub">${Hr(e.view)}</span>
      </div>
    </div>
    <div class="rm-point-body">
      ${t===void 0?d`<p class="rm-help">Add a room in Rooms first, then the things you point at in it.</p>`:d`<label class="rm-point-room">
            <span>Room</span>
            ${Xe("Room for point control",t.key,o.map(a=>[a.key,i(a)]),a=>G(e,a),!1)}
          </label>
          ${Tr(e,t)}`}
      ${n?m:Or(e)}
    </div>
  </section>`}var Lr=1.15;function Cr(e,o,t){let n=Ke(e),r=_o(e),i=Ro(e,o);if(i!==void 0)return be({page:i,pages:L(e.pagesDocument),screen:n,states:e.hass.states,...e.icons?{icons:e.icons}:{},scale:r,...Do(e),...e.home===!0?{}:{behavior:e.document},...e.appVersion===void 0?{}:{appVersion:e.appVersion}});let a=or(e,o),s=d`<div class="wp-screen rm-screen ${a===""?"blank":""}"
    style=${`width:${n.width*r}px;height:${n.height*r}px;background:${on({},r,n)}`}>
    <span>${a===""?t:a}</span>
  </div>`;if(e.phoneLayout!==void 0){let c=e.android===!0?"Phone":"iPhone";return tn(e.phoneLayout,r,s,{label:a===""?c:`${c} showing ${a}`,...e.icons?{icons:e.icons}:{}})}return jt(n,r,s,a===""?"Watch":`Watch showing ${a}`)}function Jr(e,o){let t=_o(e);if(o===void 0)return d`<div class="card canvas-card lit rm-canvas" aria-label="Preview">
      <div class="rm-stage-head"><span class="rm-eyebrow">Preview</span><b class="rm-stage-title">No rooms yet</b></div>
      <div class="stage-area rm-stage-area rm-empty">
        <div class="rm-empty-watch" aria-hidden="true">${v("home")}</div>
        <span class="rm-empty-text">Add a room and give it a page. When you walk in, the ${k(e)} opens that page.</span>
      </div>
    </div>`;let n=I(e.view,o.key),r=e.view.fallback,i=n!==""?n:ze(r)==="page"?r:"",a=n!==""?"":i!==""?`No page for this room, so the ${k(e)} opens Anywhere else.`:"";return d`<div class="card canvas-card lit rm-canvas" aria-label=${`What the ${k(e)} opens in ${o.name}`}>
    <div class="rm-stage-head">
      <span class="rm-eyebrow">Preview</span>
      <b class="rm-stage-title">${o.name}</b>
      ${a===""?m:d`<span class="rm-stage-note">${a}</span>`}
    </div>
    <div class="stage-area rm-stage-area">
      <div class="rm-stage-body" style=${`--rm-screen-h: ${$o(e,t)}px`}>${Cr(e,i,`No page for this room. The ${k(e)} uses Anywhere else.`)}</div>
    </div>
    <p class="rm-stage-foot">Click a room to see what the ${k(e)} opens there.</p>
  </div>`}var Ho="wa-rooms-intro-hidden";function Po(){try{return globalThis.localStorage??void 0}catch{return}}function Nr(e){if(e.uiState.get("introHidden")===!0)return!1;try{return Po()?.getItem(Ho)!=="1"}catch{return!0}}function zr(e){e.uiState.set("introHidden",!0);try{Po()?.setItem(Ho,"1")}catch{}e.requestUpdate()}function Br(e){return["A room sensor tells Home Assistant which room you are in.","You pick a page for each room below.",`You walk in, and the ${k(e)} opens that room's page.`]}function Ur(e){return Nr(e)?d`<section class="rm-intro" aria-label="How Rooms works">
    <span class="rm-eyebrow rm-intro-head">How it works</span>
    <ol class="rm-steps">
      ${Br(e).map((o,t)=>d`<li class="rm-step"><span class="rm-step-n" aria-hidden="true">${t+1}</span><span>${o}</span></li>`)}
    </ol>
    <button type="button" class="rm-btn rm-small rm-intro-x" @click=${()=>zr(e)}>Got it</button>
  </section>`:m}function et(e){let o=rr(e),t=ar(e,o),n=`--wa-stage-hue: ${bo}; --rm-hue: ${bo}`;return e.mode==="point"?d`<div class="rm-layout rm-layout-point" style=${n}>
      <div class="rm-cell rm-cell-status">${Ir(e,o,t)}</div>
    </div>`:d`<div class="rm-layout" style=${n}>
    <div class="rm-cell rm-cell-status">${Ur(e)}${mr(e)}</div>
    <div class="rm-cell rm-cell-rules">${kr(e,o,t)}</div>
    <aside class="rm-side column canvas" aria-label="Preview">${Jr(e,t)}</aside>
  </div>`}var Mo=q`
  /* A main column of rules and a sticky stage beside it, the page no wider
     than 1240px, at the left under the device's tabs. Under 1000px one column:
     the stage goes under the rules, before point control, and scrolls with
     the page. */
  .rm-layout {
    width: 100%; max-width: 1240px; margin: 0 0 14px;
    display: grid; grid-template-columns: minmax(0, 1fr) 360px; grid-template-rows: auto auto 1fr;
    column-gap: 16px; row-gap: 14px; align-items: start;
  }
  .rm-cell { min-width: 0; }
  .rm-cell-status { grid-column: 1; grid-row: 1; }
  .rm-cell-rules { grid-column: 1; grid-row: 2; }
  .rm-layout-point { grid-template-columns: minmax(0, 820px); }
  .rm-side { grid-column: 2; grid-row: 1 / span 3; position: sticky; top: var(--rm-side-top, 12px); min-width: 0; }
  @container (max-width: 1000px) {
    .rm-layout { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; }
    .rm-cell-status, .rm-cell-rules, .rm-side { grid-column: 1; grid-row: auto; }
    .rm-side { position: static; }
  }

  /* Help is one plain line: muted, never italic. */
  .rm-help { margin: 2px 0 8px; font-size: 12px; line-height: 1.45; font-style: normal; color: var(--wa-muted); overflow-wrap: anywhere; }
  .rm-help.warn { color: var(--wa-amber); }
  .rm-help a, .rm-sensor-hint a { color: var(--wa-ink); }
  .rm-help code, .rm-card code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .rm-stack .field { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 2px 0; }
  .rm-stack .field.entity-field > :not(:first-child) { grid-column: 1; }
  .rm-card .field :is(input[type=text], input[type=number], select) {
    height: 30px; min-height: 30px; padding: 0 9px; font-size: 13px; border-radius: 9px;
    border-color: var(--wa-line-strong); background-color: var(--wa-field);
  }
  .rm-card .field .ent-box input[type=text] { padding-left: 32px; padding-right: 30px; }
  .rm-card .field.check { grid-template-columns: minmax(0, 1fr) auto; min-height: 30px; padding: 0; font-size: 13px; gap: 10px; }
  .rm-card .field.check > span { color: var(--wa-ink); font-size: 13px; }
  /* A picked entity wraps its name, id and state rather than cutting them
     short; the box grows a line instead. */
  .rm-card .ent-chosen { height: auto; min-height: 28px; }
  .rm-card button.ent-pick { flex-wrap: wrap; row-gap: 0; padding-top: 3px; padding-bottom: 3px; }
  .rm-card .ent-pick :is(.ent-name, .ent-id, .ent-state) { white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; max-width: none; }
  .rm-card .ent-pick .ent-id { flex: 0 1 auto; }
  .rm-dirty { display: inline-block; width: 7px; height: 7px; margin-left: 7px; vertical-align: middle; border-radius: 50%; background: var(--rm-hue); }

  /* The cards: plain, the Rooms hue only on the lit outline of the card at
     the top, the icon chip and the picked row's edge. */
  .rm-card {
    border-radius: var(--wa-lc-r, 16px); background: var(--wa-card); border: 1px solid var(--wa-line); color: var(--wa-ink);
  }
  .rm-card.rm-lit { --c: var(--rm-hue); --lo-fill: var(--wa-card); --lo-mid: var(--wa-card-mid); ${mt} }
  /* The hue stays on the outline: the controls inside are neutral. */
  .rm-card.rm-lit > * { --c: var(--wa-accent); }
  .rm-eyebrow { font-size: 11px; font-weight: 500; letter-spacing: .12em; text-transform: uppercase; color: var(--wa-muted); }
  .rm-start .rm-eyebrow { color: var(--rm-hue); }
  .rm-cap { font-size: 11px; font-weight: 500; letter-spacing: .12em; text-transform: uppercase; color: var(--wa-soft); }
  /* Every button and link button: a visible one pixel outline, neutral. */
  .rm-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 5px; flex: none;
    height: 32px; padding: 0 12px; border-radius: 999px; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
    text-decoration: none; color: var(--wa-ink); background: transparent; border: 1px solid var(--wa-line-strong);
  }
  .rm-btn.rm-small { height: 24px; padding: 0 9px; border-radius: 999px; font-size: 12px; font-weight: 400; color: var(--wa-soft); }
  .rm-btn:hover:not(:disabled) { background: var(--wa-hover); }
  .rm-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .rm-btn:disabled { opacity: .45; cursor: default; }
  .rm-btn svg.ui-icon { width: 13px; height: 13px; }
  select.rm-select {
    min-width: 0; max-width: 100%; height: 30px; padding: 0 8px; border-radius: 9px; font: inherit; font-size: 13px;
    color: var(--wa-ink); background-color: var(--wa-field); border: 1px solid var(--wa-line-strong); cursor: pointer;
  }
  select.rm-select:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  select.rm-select:disabled { opacity: .45; cursor: default; }

  /* Switching: the chip, the line and the sensor, the switch at the
     right end, When under a hairline. */
  .rm-status {
    display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center;
    column-gap: 16px; row-gap: 12px; padding: 16px 18px;
  }
  .rm-ichip {
    width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center;
    border: 1px solid var(--rm-hue); color: var(--rm-hue);
  }
  .rm-ichip svg.ui-icon { width: 18px; height: 18px; stroke-width: 2; }
  .rm-status-text { min-width: 0; display: flex; flex-direction: column; gap: 5px; }
  .rm-now { margin: 0; font-size: 16px; line-height: 1.4; overflow-wrap: anywhere; }
  .rm-now b { font-weight: 600; }
  .rm-sensor-line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 12px; color: var(--wa-muted); }
  .rm-sensor-name, .rm-sensor-hint { overflow-wrap: anywhere; }
  .rm-bermuda-ok { display: inline-flex; align-items: center; gap: 6px; color: var(--wa-green); overflow-wrap: anywhere; }
  .rm-bermuda-ok svg.ui-icon { width: 13px; height: 13px; flex: none; stroke-width: 2.4; }
  .rm-status-switch { min-width: 0; }
  .rm-status > .rm-status-switch { grid-column: 3; grid-row: 1; }
  .rm-status-wide { grid-column: 1 / -1; }
  .rm-status > .rm-help.rm-main-house { margin: 0; }
  .rm-help.rm-phone-jump { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .rm-sensor-edit { display: flex; flex-direction: column; gap: 4px; padding-top: 10px; border-top: 1px solid var(--wa-line); }
  .rm-when { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding-top: 12px; border-top: 1px solid var(--wa-line); }
  .rm-when-l { font-size: 12px; color: var(--wa-muted); }
  .seg.rm-seg { flex: 0 1 auto; max-width: 100%; height: auto; min-height: 30px; flex-wrap: wrap; }
  .seg.rm-seg button { min-height: 26px; padding: 3px 11px; font-size: 12px; font-weight: 500; letter-spacing: 0; line-height: 1.2; white-space: normal; overflow-wrap: anywhere; text-align: center; }
  .seg.rm-seg button:disabled { opacity: .45; cursor: default; }
  .rm-when-help { flex: 1 1 220px; min-width: 0; font-size: 12px; line-height: 1.4; color: var(--wa-muted); overflow-wrap: anywhere; }
  @container (max-width: 560px) {
    .rm-status { grid-template-columns: auto minmax(0, 1fr); }
    .rm-status > .rm-status-switch { grid-column: 1 / -1; grid-row: auto; }
  }
  .rm-reading { display: flex; align-items: flex-start; gap: 8px; margin: 2px 0; font-size: 12.5px; line-height: 1.45; overflow-wrap: anywhere; }
  .rm-dot { flex: none; width: 8px; height: 8px; margin-top: 5px; border-radius: 50%; background: var(--wa-line-strong); }
  .rm-dot.ok { background: var(--wa-green); }
  .rm-dot.warn { background: var(--wa-amber); }

  .rm-now.off { color: var(--wa-soft); }
  /* How it works: three numbered steps in one row, closed for good by Got it. */
  .rm-intro {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 12px; row-gap: 8px;
    margin-bottom: 14px; padding: 12px 14px 12px 16px; border-radius: var(--wa-lc-r, 16px);
    border: 1px dashed var(--wa-line-strong); background: var(--wa-panel);
  }
  .rm-intro-head { grid-column: 1; }
  .rm-intro-x { grid-column: 2; grid-row: 1; }
  ol.rm-steps { grid-column: 1 / -1; list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .rm-step { display: flex; align-items: flex-start; gap: 9px; font-size: 13px; line-height: 1.45; color: var(--wa-ink); overflow-wrap: anywhere; }
  .rm-step-n {
    flex: none; width: 22px; height: 22px; border-radius: 999px; display: grid; place-items: center;
    font-size: 12px; font-weight: 600; color: var(--rm-hue); border: 1px solid var(--rm-hue);
  }
  @container (max-width: 640px) { ol.rm-steps { grid-template-columns: minmax(0, 1fr); gap: 8px; } }

  /* Start here: no sensor picked yet. */
  .rm-start { display: flex; flex-direction: column; gap: 10px; padding: 18px; }
  .rm-start-title { margin: 0; font-size: 18px; font-weight: 500; letter-spacing: -.015em; text-transform: none; color: var(--wa-ink); overflow-wrap: anywhere; }
  .rm-pitch { margin: 0; max-width: 640px; font-size: 13px; line-height: 1.5; color: var(--wa-soft); overflow-wrap: anywhere; }
  .rm-start-row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; }
  .rm-start-row > .rm-stack { flex: 1 1 280px; min-width: 0; }
  .rm-start-row > .rm-bermuda-link { margin-bottom: 2px; }
  .rm-start > .rm-help { margin: 0; }
  .rm-start-switch { display: flex; flex-direction: column; gap: 10px; padding-top: 12px; border-top: 1px solid var(--wa-line); }

  /* The rules: a head of two small capitals, the floors, a row per room. */
  .rm-rules { display: flex; flex-direction: column; overflow: hidden; }
  .rm-rules-head { display: flex; align-items: baseline; gap: 10px; padding: 14px 16px 8px; }
  .rm-rules-head > .rm-cap:first-child { flex: 1; }
  .rm-group { display: flex; flex-direction: column; }
  /* Switching off: the rooms dim, still there to edit, and one line says why. */
  .rm-off-note { display: flex; align-items: flex-start; gap: 8px; margin: 0 16px 6px; padding: 8px 10px; border-radius: 10px; font-size: 12.5px; line-height: 1.45; color: var(--wa-soft); background: var(--wa-panel); overflow-wrap: anywhere; }
  .rm-off-note .rm-dot { margin-top: 5px; }
  .rm-rules.off :is(.rm-group, .rm-else) { opacity: .55; transition: opacity .15s ease; }
  .rm-rules.off :is(.rm-group, .rm-else):is(:hover, :focus-within) { opacity: 1; }
  .rm-floor { padding: 8px 16px 4px; font-size: 11.5px; color: var(--wa-faint); overflow-wrap: anywhere; }
  ul.rm-rows { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
  .rm-row {
    display: flex; align-items: center; gap: 12px; padding: 8px 10px 8px 16px; cursor: pointer;
    transition: background-color .15s ease;
  }
  li.rm-row:hover { background: var(--wa-hover); }
  li.rm-row.on { background: var(--wa-raise); box-shadow: inset 2px 0 0 var(--rm-hue); }
  /* On the raised and hovered fills the controls' outline is lifted, so it
     stays visible. */
  li.rm-row:is(.on, :hover) :is(select.rm-select, button.rm-row-x) { border-color: color-mix(in srgb, var(--wa-ink) 26%, var(--wa-raise)); }
  .rm-row-room { flex: 1 1 auto; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 3px 8px; }
  button.rm-row-name {
    padding: 0; border: 0; background: transparent; font: inherit; font-size: 14px; font-weight: 500; text-align: left;
    color: var(--wa-ink); cursor: pointer; overflow-wrap: anywhere; border-radius: 4px;
  }
  button.rm-row-name:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .rm-row-sub { flex-basis: 100%; font-size: 12px; line-height: 1.35; color: var(--wa-muted); overflow-wrap: anywhere; }
  .rm-arrow { flex: none; display: inline-flex; color: var(--wa-faint); }
  .rm-arrow svg.ui-icon { width: 16px; height: 16px; }
  .rm-row-page { flex: 0 0 260px; min-width: 0; display: flex; align-items: center; gap: 8px; }
  .rm-row-page > select.rm-select { flex: 1 1 auto; }
  .rm-row-end { flex: 0 0 26px; display: flex; justify-content: flex-end; }
  button.rm-row-x {
    width: 26px; height: 26px; padding: 0; display: grid; place-items: center; border-radius: 999px; cursor: pointer;
    color: var(--wa-muted); background: transparent; border: 1px solid var(--wa-line-strong); opacity: 0;
  }
  li.rm-row:hover button.rm-row-x, li.rm-row:focus-within button.rm-row-x, li.rm-row.on button.rm-row-x { opacity: 1; }
  @media (hover: none) { button.rm-row-x { opacity: 1; } }
  button.rm-row-x:hover:not(:disabled) { color: var(--wa-ink); background: var(--wa-hover); }
  button.rm-row-x:focus-visible { outline: none; opacity: 1; box-shadow: var(--wa-ring); }
  button.rm-row-x:disabled { cursor: default; }
  button.rm-row-x svg.ui-icon { width: 12px; height: 12px; }
  .rm-else { margin-top: 6px; padding-top: 12px; padding-bottom: 12px; cursor: default; border-top: 1px solid var(--wa-line); background: var(--wa-panel); }
  .rm-else-name { font-size: 14px; font-weight: 500; }
  /* One screen of the page, small, beside each picker; an empty box when
     there is none. */
  .rm-thumb { flex: none; display: block; width: var(--rm-thumb-w); }
  .rm-thumb .wa-watch { margin: 0; }
  .rm-thumb.empty { height: var(--rm-screen-h); border-radius: 6px; border: 1px dashed var(--wa-line-strong); }
  .rm-thumb.phone { width: auto; min-width: var(--rm-thumb-w); }
  .rm-thumb.phone.empty { height: var(--rm-thumb-h); border-radius: 7px; }
  :is(.rm-stage-body, .rm-thumb) .wa-watch > .wp-screen { max-height: var(--rm-screen-h); }
  :is(.rm-stage-body, .rm-thumb) .wa-phone-area > .wp-screen { max-height: var(--rm-screen-h); overflow: hidden; }
  :is(.rm-stage-body, .rm-thumb) .wp-fold { display: none; }
  @container (max-width: 640px) {
    .rm-row { flex-wrap: wrap; row-gap: 8px; }
    .rm-row-room { flex-basis: calc(100% - 40px); }
    .rm-arrow { display: none; }
    .rm-row-page { flex: 1 1 auto; }
    .rm-row-end { order: 0; }
    .rm-row > .rm-row-room { order: -1; }
  }
  .rm-none { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; }
  .rm-none b { font-size: 13px; font-weight: 600; }
  .rm-none span { font-size: 12px; line-height: 1.45; color: var(--wa-muted); }
  /* The fold under the rules: the areas not listed yet and the name field. */
  button.rm-fold {
    display: flex; align-items: center; gap: 8px; width: 100%; padding: 12px 16px; font: inherit; font-size: 12.5px;
    text-align: left; cursor: pointer; color: var(--wa-muted); background: transparent; border: 0; border-top: 1px solid var(--wa-line);
  }
  button.rm-fold:hover { background: var(--wa-hover); color: var(--wa-ink); }
  button.rm-fold:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .rm-chev { display: inline-flex; flex: none; transition: transform .15s ease; }
  .rm-chev svg.ui-icon { width: 12px; height: 12px; stroke-width: 2.2; }
  [aria-expanded="true"] > .rm-chev { transform: rotate(90deg); }
  .rm-more { display: flex; flex-direction: column; gap: 10px; padding: 0 16px 14px; }
  .rm-areas { display: flex; flex-wrap: wrap; gap: 6px; }
  .rm-areas-help { width: 100%; margin: 2px 0 0; }
  button.rm-area {
    min-height: 26px; padding: 2px 10px; border-radius: 999px; font: inherit; font-size: 12px; cursor: pointer;
    color: var(--wa-soft); background: transparent; border: 1px solid var(--wa-line-strong); overflow-wrap: anywhere; text-align: left;
  }
  button.rm-area:hover { background: var(--wa-hover); color: var(--wa-ink); }
  button.rm-area:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .rm-add-room { display: flex; gap: 6px; max-width: 480px; }
  .rm-add-room input {
    flex: 1 1 auto; min-width: 0; height: 32px; padding: 0 10px; border-radius: 10px;
    border: 1px solid var(--wa-line-strong); background: var(--wa-field); color: var(--wa-ink); font: inherit; font-size: 13px;
  }
  .rm-add-room input:focus-visible { outline: none; border-color: var(--wa-accent); box-shadow: var(--wa-ring); }
  .rm-more > .rm-help { margin: -4px 0 0; }

  /* Point control's own tab: the line and where the room comes from, then
     the picked room's targets and the switches. */
  .rm-point-intro { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 16px; align-items: start; padding: 16px 18px 6px; }
  .rm-point-page .rm-point-body { padding: 4px 18px 16px; }
  .rm-warn { color: var(--wa-amber); }
  button.rm-folded { border-top: 0; color: var(--wa-soft); }
  .rm-point-sub { font-size: 12px; color: var(--wa-muted); overflow-wrap: anywhere; }
  .rm-point-body { display: flex; flex-direction: column; padding: 2px 16px 14px 38px; }
  @container (max-width: 560px) { .rm-point-body { padding-left: 16px; } }
  .rm-point-room { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12px; color: var(--wa-muted); }
  .rm-point-room > select.rm-select { flex: 0 1 260px; }
  .rm-sub-h { display: flex; align-items: center; gap: 8px; margin: 12px 0 4px; font-size: 12px; color: var(--wa-muted); }
  .rm-sub-h > span { flex: 1; }
  .rm-sub-h button.lc-btn { height: 26px; font-size: 12px; font-weight: 500; border: 1px solid var(--wa-line-strong); background: transparent; }
  .rm-switch { margin-top: 6px; }
  .rm-switch .rm-help { margin: 0 0 4px; }
  .rm-point-switches { margin-top: 8px; padding-top: 2px; border-top: 1px solid var(--wa-line); }
  .rm-when.rm-aim { padding-top: 4px; border-top: 0; }
  .rm-target {
    display: grid; grid-template-columns: 64px minmax(0, 1fr) 28px; gap: 10px; align-items: start;
    margin: 8px 0; padding: 10px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-md, 12px); background: var(--wa-field);
  }
  .rm-target-fields { min-width: 0; }
  .rm-dial { width: 64px; height: 64px; touch-action: none; cursor: grab; display: block; border-radius: 50%; }
  .rm-dial:active { cursor: grabbing; }
  .rm-dial:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .rm-dial-face { fill: var(--wa-card); stroke: var(--wa-line-strong); stroke-width: 1.2; }
  .rm-dial-tick { stroke: var(--wa-muted); stroke-width: 1.2; }
  .rm-dial-n { font-size: 7px; font-weight: 700; fill: var(--wa-muted); text-anchor: middle; }
  .rm-dial-other { fill: var(--wa-muted); opacity: .5; }
  .rm-dial-needle { stroke: var(--wa-ink); stroke-width: 2; stroke-linecap: round; }
  .rm-dial-tip { fill: var(--wa-ink); }
  .rm-dial-hub { fill: var(--wa-ink); }
  .rm-heading-box { display: inline-flex; align-items: center; gap: 6px; }
  .rm-card .rm-heading-box input { width: 72px; }
  .rm-compass { font-size: 12px; color: var(--wa-muted); white-space: nowrap; }
  .rm-remove {
    width: 28px; height: 28px; padding: 0; display: grid; place-items: center; border-radius: 8px;
    border: 1px solid var(--wa-line-strong); background: transparent; color: var(--wa-muted); cursor: pointer;
  }
  .rm-remove:hover:not(:disabled) { background: var(--wa-panel); color: var(--wa-ink); }
  .rm-remove:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .rm-remove svg.ui-icon { width: 13px; height: 13px; }
  .rm-add-target { margin: 4px 0 8px; }

  /* The stage: the lit card (the watch editors' recipe, its edge in the
     Rooms hue), the picked room over the watch, one line at its foot. */
  .column.canvas.rm-side { gap: 0; }
  .column.canvas > .card.canvas-card.rm-canvas { min-height: 0; flex: none; }
  .rm-stage-head { display: flex; flex-direction: column; gap: 2px; padding: 14px 16px 0; }
  .rm-stage-title { font-size: 16px; font-weight: 500; overflow-wrap: anywhere; }
  .rm-stage-note { font-size: 12px; line-height: 1.4; color: var(--wa-muted); overflow-wrap: anywhere; }
  .canvas-card.lit .stage-area.rm-stage-area { flex: none; align-items: center; justify-content: center; padding: 18px 12px 24px; }
  .canvas-card.lit .stage-area > .rm-stage-body { display: flex; justify-content: center; max-width: 100%; padding-bottom: 32px; }
  .rm-stage-foot { margin: 0; padding: 0 16px 16px; font-size: 12px; line-height: 1.45; color: var(--wa-muted); overflow-wrap: anywhere; }
  /* A plain watch screen: the page's name, or why there is none, on the
     watch's black. */
  .wp-screen.rm-screen { display: grid; place-items: center; padding: 20px; text-align: center; }
  .wp-screen.rm-screen span { font-size: 15px; font-weight: 600; color: var(--wa-face-muted); overflow-wrap: anywhere; }
  .wp-screen.rm-screen.blank span { font-size: 13px; font-weight: 500; line-height: 1.4; }
  /* No rooms yet: a dashed watch and one line. */
  .canvas-card.lit .stage-area.rm-empty { flex-direction: column; gap: 18px; padding: 24px 20px 40px; text-align: center; }
  .rm-empty-watch {
    width: 180px; height: 218px; border-radius: 50px; display: grid; place-items: center;
    border: 1.5px dashed var(--wa-line-strong); color: var(--wa-stage-hue);
  }
  .rm-empty-watch svg.ui-icon { width: 42px; height: 42px; stroke-width: 1.6; }
  .rm-empty-text { max-width: 280px; font-size: 13px; line-height: 1.5; color: var(--wa-muted); }
`;function Io(e){return e!=null&&at(e)?it(e):void 0}Tn({dirty:Ve,drop:go});typeof window<"u"&&window.addEventListener("beforeunload",e=>{Ve()&&(e.preventDefault(),e.returnValue="")});var Wr=15e3,Vr="watch settings",Fr="rooms";function Gr(e){return`${e}\0rooms`}var Jo=typeof navigator<"u"&&/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent),tt=Jo?"\u2318":"Ctrl+",Qr=820;function Kr(e){return D(e).message}function Lo(e){return D(e).code}function Co(e){let{code:o,message:t}=D(e);return Object.assign(new Error(t),o===void 0?{}:{code:o})}function jr(e){return e<1e3?`${e} bytes`:`${Number((e/1e3).toFixed(1))} KB`}function qr(e){let o=e?Date.parse(e):NaN;return Number.isNaN(o)?"":ut(Math.max(0,(Date.now()-o)/1e3))}function Zr(e){return e instanceof HTMLElement?Vt(e.tagName,e instanceof HTMLInputElement?e.type:void 0,e.isContentEditable):!1}function Yr(){let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e===null||e===document.body||e===document.documentElement}var K=new Map,h=class extends rt{constructor(){super(...arguments);this.owners=[];this.narrow=!1;this.haMenu=!1;this.barActions=m;this.shellOwnsWatch=!1;this.phones=!1;this.mode="rooms";this.barHost=void 0;this.iconsTick=0;this.headBar=new zt(this);this.loading=!1;this.history=[];this.historyState="loading";this.restoring=!1;this.historyOpen=!1;this.rawOpen=!1;this.rawCopied=!1;this.topMenuOpen=!1;this.watchMenuOpen=!1;this.hostWidth=0;this.areas=[];this.areasRead=!1;this.floors=[];this.sensorHistory=[];this.unsupported=!1;this.shownFootDialogs=new WeakSet;this.ownListAsked=!1;this.savedTicker=new cn(this);this.uiState=new Map;this.reloadPending=!1;this.loadSeq=0;this.historySeq=0;this.sensorSeq=0;this.subscribeSeq=0;this.onReconnect=()=>{let t=this.watchId;!this.isConnected||t===void 0||this.load(t,!0)};this.onKeyDown=t=>{if(t.defaultPrevented)return;let n=t.composedPath();if(!n.includes(this)&&!this.headBar.holds(n)&&!Yr()||this.renderRoot.querySelector("dialog[open]"))return;let r=t.metaKey||t.ctrlKey,i=t.key.toLowerCase();if(r&&!t.altKey&&i==="s"){t.preventDefault(),this.save();return}if(t.key==="Escape"&&(this.topMenuOpen||this.watchMenuOpen)){t.preventDefault(),this.topMenuOpen=!1,this.watchMenuOpen=!1;return}if(!Zr(n[0])){if(r&&!t.altKey&&i==="z"){t.preventDefault(),t.shiftKey?this.redo():this.undo();return}t.ctrlKey&&!t.metaKey&&!t.altKey&&i==="y"&&(t.preventDefault(),this.redo())}};this.onWindowPointerDown=t=>{if(!this.topMenuOpen&&!this.watchMenuOpen)return;let n=t.composedPath(),r=i=>n.some(a=>a instanceof HTMLElement&&a.classList.contains(i));this.topMenuOpen&&!r("pe-top-menu")&&(this.topMenuOpen=!1),this.watchMenuOpen&&!r("rm-watch-picker")&&(this.watchMenuOpen=!1)}}get watches(){return St(this.owners.length>0?this.owners:this.ownList??[],this.phones)}get device(){return $n(this.watches,this.watchId)?"iphone":"watch"}get kind(){return this.kindOf(this.watchId)}kindOf(t,n=this.watches){return no(t===void 0?void 0:n.find(r=>r.owner_watch_id===t))}get draftKey(){let t=this.watchId;if(t!==void 0)return this.kind==="rooms"?Gr(t):t}get draft(){let t=this.record,n=this.draftKey;if(n===void 0||t===void 0)return;if(t.revision<=0)return this.kind==="rooms"&&this.unsupported||!this.opensReady()?void 0:se(n)??We(n,this.newWatchBase());let r=Ce(t);if(r!==void 0)return se(n)??Ue(n,r,t.revision).draft}get newWatch(){let t=this.record;return t!==void 0&&t.revision<=0&&!(this.kind==="rooms"&&this.unsupported)}newWatchBase(){return this.kind==="rooms"?io():_t()}opensReady(t=this.watches){let n=this.watchId,r=me(t.find(i=>i.owner_watch_id===n));return yn(r,this.kindOf(n,t),n)}startFresh(){let t=this.watchId;if(t===void 0)return;let n=this.watches.find(r=>r.owner_watch_id===t);!fe(n)||!Et(me(n))||(bn(this.kind,t),this.note=void 0,this.requestUpdate())}get saving(){return this.draft?.saving??!1}get dirty(){return this.draft?.dirty??!1}connectedCallback(){super.connectedCallback(),this.barHost!==void 0&&this.requestUpdate(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.watchSize(),this.listenForReconnect(),this.watchId!==void 0&&this.openWatch(this.watchId,!0)}disconnectedCallback(){super.disconnectedCallback(),this.headBar.clear(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.stopListeningForReconnect(),this.reloadPending=!1,this.endSubscription(),this.stopPolling(),this.loadSeq++,this.historySeq++,this.sensorSeq++}willUpdate(t){if(this.hass){t.has("hass")&&this.listenForReconnect(),this.owners.length===0&&!this.ownListAsked&&(this.ownListAsked=!0,st(this.hass).then(a=>{this.ownList=a.owners},()=>{this.ownList=[]}));let r=Dt(this.watches,this.watchId,this.ownerId,this.shellOwnsWatch||t.has("ownerId"));r!==void 0?this.openWatch(r):this.watchId!==void 0&&this.shownKind!==void 0&&this.kind!==this.shownKind&&this.openWatch(this.watchId),this.areasAsked!==this.hass.connection&&this.loadAreas();let i=this.currentSensor();i!==this.sensorHistoryFor&&this.loadSensorHistory(i)}let n=this.restoreAsk;n!==void 0&&!this.restoring&&this.historyState==="ready"&&!this.history.some(r=>r.revision===n.entry.revision)&&this.closeAsk()}updated(){this.headBar.draw(this.barHost,()=>this.renderTopBar(this.draft,this.watches));let t=this.renderRoot.querySelector("dialog.pe-ask")??void 0;t!==this.shownDialog&&(this.shownDialog=t,t&&!t.open&&t.showModal()),mn(this.renderRoot,this.shownFootDialogs),this.savedTicker.show(this.headBar.query(this.renderRoot,".cf-saved")!==null||this.renderRoot.querySelector(".cf-saved")!==null)}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(t=>{for(let n of t){let r=n.contentRect.width;Math.abs(r-this.hostWidth)>=1&&(this.hostWidth=r)}}),this.sizeObserver.observe(this))}listenForReconnect(){let t=this.hass?.connection;t!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof t?.addEventListener!="function")&&(t.addEventListener("ready",this.onReconnect),this.readyConnection=t))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}openWatch(t,n=!1){let r=this.kindOf(t);(t!==this.watchId||r!==this.shownKind)&&(this.reloadPending=!1,this.watchId=t,this.note=void 0,this.history=[],this.pagesRecord=void 0,this.titleJump=void 0,this.historyState!=="unsupported"&&(this.historyState="loading"),this.closeAsk(),this.uiState.clear(),this.unsupported=!1,n=!1),this.shownKind=r,this.startSubscription(t),this.load(t,n),this.loadPages(t),this.loadTitleJump(t)}async loadTitleJump(t){let n=this.hass;if(!(!n||this.watches.find(r=>r.owner_watch_id===t)?.device_kind!=="iphone"))try{let r=await M(n,t,"behavior");if(t!==this.watchId)return;let i=r.document;this.titleJump=i?.topSectionDoubleTapAction==="Room Jump"}catch{}}async load(t,n=!1){let r=this.hass;if(!r)return;if(n&&this.saving){this.reloadPending=!0;return}let i=++this.loadSeq;this.stopPolling(),n||(this.record=void 0,this.loading=!0,this.loadError=void 0);let a=this.kind;try{let s=await M(r,t,a);if(i!==this.loadSeq)return;if(n&&this.saving){this.reloadPending=!0;return}this.unsupported=!1,this.show(s),this.loadError=void 0}catch(s){if(i!==this.loadSeq)return;a==="rooms"&&ao(s)?(this.unsupported=!0,this.loadError=void 0):n||(this.loadError=Kr(s))}this.loading=!1,!this.unsupported&&(this.pollIfWaiting(),this.loadHistory(t))}show(t){let n=this.draftKey;this.record=t,n!==void 0&&t.revision<=0&&We(n,this.newWatchBase());let r=Ce(t);if(n===void 0||r===void 0)return;Ue(n,r,t.revision).mergedIntoEdits&&(this.note={kind:"warn",text:`${this.kind==="rooms"?"This home's rooms":"The watch's settings"} changed elsewhere. Your edits are kept on top.`}),this.requestUpdate()}async loadPages(t){let n=this.hass;if(n)try{let r=await M(n,t,"pages");t===this.watchId&&(this.pagesRecord=r)}catch{}}async loadHistory(t){let n=this.hass;if(!n||this.historyState==="unsupported")return;let r=++this.historySeq;try{let i=await ct(n,t,this.kind);if(r!==this.historySeq||t!==this.watchId)return;this.history=Array.isArray(i?.entries)?i.entries:[],this.historyState="ready"}catch(i){if(r!==this.historySeq||t!==this.watchId)return;this.historyState=Lo(i)==="unknown_command"?"unsupported":"error"}}async loadAreas(){let t=this.hass;if(!t)return;this.areasAsked=t.connection;let[n,r]=await Promise.allSettled([t.connection.sendMessagePromise({type:"config/area_registry/list"}),t.connection.sendMessagePromise({type:"config/floor_registry/list"})]);this.areas=n.status==="fulfilled"?Qn(n.value):Kn(t.areas);let i=r.status==="fulfilled"?Ie(r.value):[];this.floors=i.length>0?i:Ie(t.floors),this.areasRead=!0}async loadSensorHistory(t){let n=this.hass;this.sensorHistoryFor=t;let r=++this.sensorSeq;if(this.sensorHistory=[],!(!n||t===""))try{let i=await n.connection.sendMessagePromise({type:"history/history_during_period",start_time:new Date(Date.now()-qn*36e5).toISOString(),entity_ids:[t],minimal_response:!0,no_attributes:!0,significant_changes_only:!1});if(r!==this.sensorSeq)return;this.sensorHistory=jn(i,t)}catch{}}startSubscription(t){let n=this.hass;if(this.endSubscription(),!n)return;let r=++this.subscribeSeq;pt(n,t,i=>{r===this.subscribeSeq&&(i.kind===this.kind&&i.revision!==(this.record?.revision??0)&&this.load(t,!0),i.kind==="pages"&&i.revision!==(this.pagesRecord?.revision??0)&&this.loadPages(t))}).then(i=>{r===this.subscribeSeq?this.unsubscribe=i:i().catch(()=>{})},()=>{})}endSubscription(){this.subscribeSeq++;let t=this.unsubscribe;this.unsubscribe=void 0,t?.().catch(()=>{})}pollIfWaiting(){this.stopPolling(),!(!this.isConnected||yt(this.record)!=="waiting")&&(this.pollTimer=window.setTimeout(()=>{this.poll()},Wr))}async poll(){this.pollTimer=void 0;let t=this.hass,n=this.watchId,r=this.record;if(!(!t||n===void 0||r===void 0)){if(this.saving){this.pollIfWaiting();return}try{let i=await M(t,n,this.kind);if(n!==this.watchId||this.record!==r)return;i.revision===r.revision?this.record={...r,delivered_revision:i.delivered_revision,delivered_at:i.delivered_at,rejected_revision:i.rejected_revision,rejected_at:i.rejected_at,rejected_reason:i.rejected_reason}:this.saving?this.reloadPending=!0:(this.show(i),this.loadHistory(n))}catch{}this.pollIfWaiting()}}stopPolling(){this.pollTimer!==void 0&&window.clearTimeout(this.pollTimer),this.pollTimer=void 0}currentSensor(){let t=this.draft;return t===void 0?"":re(t.effective).sensor}memoIcons(){let t=this.icons??Wt,n=this.iconMemo;if(n!==void 0&&n.provider===t&&n.tick===this.iconsTick)return n.icons;let r=Ft(t);return this.iconMemo={provider:t,tick:this.iconsTick,icons:r},r}screen(){let t=this.watches.find(n=>n.owner_watch_id===this.watchId);return(Ct(t?.screen_size)??Lt).screen}phoneLayout(t){let n=this.watches.find(r=>r.owner_watch_id===t);return Xt(Zt(n?.screen_size,n?.platform),{look:Yt(void 0)})}viewHost(){let t=this.draft,n=this.hass,r=this.watchId;if(t===void 0||n===void 0||r===void 0)return;let i=t.effective,a=re(i),s=K.get(r)??[],c=this.kind==="rooms",l=Gn({areas:this.areas,mappingKeys:Object.keys(a.mappings),zoneKeys:a.zones.ok?a.zones.rooms.map(([u])=>u):[],history:this.sensorHistory,added:s});return{hass:n,document:i,view:a,dirty:new Set(V(t.document,t.pending)),pages:Fn(ge(this.pagesRecord?.document)),rooms:l,floors:this.floors,roomsState:this.areasRead?"ready":"loading",busy:t.saving,uiState:this.uiState,mode:this.mode,write:(u,b)=>{this.draft===t&&(t.apply(c?Be(u):u,b),this.requestUpdate())},endCoalesce:()=>t.endCoalesce(),addRoom:u=>{let b=K.get(r)??[];b.includes(u)||K.set(r,[...b,u]),this.requestUpdate()},added:s,forgetRoom:u=>{let b=K.get(r)??[];K.set(r,b.filter(g=>x(g)!==u))},pagesDocument:ge(this.pagesRecord?.document),screen:this.screen(),appVersion:Z(this.watches.find(u=>u.owner_watch_id===r)),icons:this.memoIcons(),narrow:this.stacked,requestUpdate:()=>this.requestUpdate(),...c?{home:!0}:{},...this.watches.find(u=>u.owner_watch_id===r)?.device_kind==="iphone"?{phone:!0,phoneLayout:this.phoneLayout(r),...this.titleJump===void 0?{}:{titleJump:this.titleJump},openSettings:()=>{gn("double-tap"),On(void 0,Dn("iphone",_n,r))}}:{},...Io(this.watches.find(u=>u.owner_watch_id===r))==="android"?{android:!0}:{},...Io(this.watches.find(u=>u.owner_watch_id===r))==="wearos"?{wear:!0}:{}}}undo(){this.draft?.undo()&&this.requestUpdate()}redo(){this.draft?.redo()&&this.requestUpdate()}discard(){this.saving||this.draft?.discard()&&(this.note={kind:"ok",text:"Edits discarded. Undo brings them back."},this.requestUpdate())}async save(){let t=this.hass,n=this.watchId,r=this.draft,i=this.record;if(!t||n===void 0||!r||!i||r.saving||!r.dirty)return;this.note=void 0,r.endCoalesce();let a=this.kind,s=r.revision<=0;if(s&&!$t(this.watches.find(u=>u.owner_watch_id===n),[a]))return;let c=wo(r,{save:(u,b)=>dt(t,n,a,u,b).catch(g=>{throw Co(g)}),fetch:()=>M(t,n,a).catch(u=>{throw Co(u)})});this.requestUpdate();let l=await c;if(n===this.watchId){if(l.ok){let u=l.fresh??i;this.record=l.alreadySaved?u:{...u,revision:l.revision,updated_at:new Date().toISOString(),updated_by:"panel",document:l.document}}else l.fresh!==void 0&&(this.record=l.fresh);this.note=xn(s,l.ok?void 0:l.code,to(l,a)),this.reloadPending?(this.reloadPending=!1,this.load(n,!0)):(this.pollIfWaiting(),this.loadHistory(n)),this.requestUpdate()}}closeAsk(){this.renderRoot?.querySelector("dialog.pe-ask")?.close(),this.restoreAsk=void 0}askRestore(t){let n=this.record;this.watchId===void 0||n===void 0||this.dirty||(this.restoreAsk={entry:t,baseRevision:n.revision})}async restore(){let t=this.hass,n=this.watchId,r=this.restoreAsk;if(!t||n===void 0||r===void 0||this.restoring)return;this.restoring=!0;let i=this.kind==="rooms",a=this.draftKey??n,s;try{await lt(t,n,this.kind,r.entry.revision,r.baseRevision),s={kind:"ok",text:wn(r.entry.updated_at)},(se(a)?.dirty??!1)||fo(a)}catch(c){let l=Lo(c);l==="conflict"?s={kind:"warn",text:`Not restored. ${i?"This home's rooms":"The watch's settings"} changed somewhere else, so the newest copy is shown.`}:l==="no_record"?s={kind:"warn",text:i?"Not restored. Home Assistant no longer holds rooms for this home.":"Not restored. Home Assistant no longer holds settings for this watch."}:l==="not_found"?s={kind:"warn",text:"Not restored. That save is no longer kept."}:l==="unknown_command"?(this.historyState="unsupported",s={kind:"warn",text:"This version of the integration cannot restore an earlier save. Update it to restore one."}):s={kind:"err",text:`Could not restore: ${Jt(c)}`}}finally{this.restoring=!1,this.restoreAsk===r&&this.closeAsk()}n===this.watchId&&(this.note=s,this.load(n,!0))}render(){let t=this.watches,n=this.draft;return d`
      <div class="pe-top">
        ${this.barHost===void 0?this.renderTopBar(n,t):m}
        ${this.note?d`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:m}
      </div>
      ${this.renderBody(t)}
      ${this.restoreAsk?this.renderRestoreAsk(this.restoreAsk):m}
    `}get stacked(){return this.narrow||this.hostWidth>0&&this.hostWidth<=Qr}renderTopBar(t,n){let r=t!==void 0,i=r&&this.dirty;return d`<div class="wa-bar ${this.barHost!==void 0?"in-head":this.stacked?"stacked":""}" role="toolbar" aria-label="Watch rooms">
      ${this.haMenu?d`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
        @click=${()=>this.onHaMenu?.()}>${v("menu")}</button>`:m}
      ${this.shellOwnsWatch?m:d`<button class="tb-btn tb-back" title="Back to complications"
        @click=${()=>this.onBack?this.onBack():En(void 0,!1)}>${v("left")}<span>Complications</span></button>`}
      ${this.barHost===void 0?d`<span class="rm-title">Rooms</span>`:m}
      <span class="spacer"></span>
      ${this.shellOwnsWatch?m:this.renderWatchPicker(n)}
      ${this.barHost!==void 0&&r?Bt({newWatch:this.newWatch,dirty:i,saved:ve(this.record,void 0,this.device),device:this.device,newWords:Tt(this.watches.find(a=>a.owner_watch_id===this.watchId),this.kind)}):m}
      ${this.renderSyncPill(t)}
      ${r?d`
        <button class="tb-btn icon rm-undo" ?disabled=${!t.canUndo||this.saving} title=${`Undo (${tt}Z)`} aria-label="Undo"
          @click=${()=>this.undo()}>${v("undo")}</button>
        <button class="tb-btn icon rm-undo" ?disabled=${!t.canRedo||this.saving} title=${Jo?"Redo (\u21E7\u2318Z)":"Redo (Ctrl+Y)"} aria-label="Redo"
          @click=${()=>this.redo()}>${v("redo")}</button>`:m}
      ${this.renderTopMenu(t)}
      ${r?d`<button class="primary save ${i?"dirty":""}" ?disabled=${!i||this.saving}
          title=${i?`Save (${tt}S). A save reaches the ${kt(this.device)} the next time it checks.`:`Nothing to save (${tt}S)`}
          @click=${()=>{this.save()}}>${this.saving?"Saving\u2026":"Save"}</button>
        ${this.barHost!==void 0?m:d`<span class="tb-saved" title=${i?"Unsaved changes":""}>${ve(this.record,void 0,this.device)}</span>
        ${Sn(vn({newWatch:this.newWatch,dirty:i,saving:this.saving}))}`}`:m}
      ${this.barActions}
    </div>`}get noun(){return this.kind==="rooms"?Fr:Vr}renderSyncPill(t){let n=this.record;if(n===void 0||n.revision<=0||t===void 0)return m;let r=Le(t.effective,this.kind),i=ye({record:n,size:r.size,limit:r.limit,noun:this.noun,historyState:this.historyState,device:this.device});return an(i,t.dirty,this.barHost!==void 0)}renderTopMenu(t){if(t===void 0)return m;let n=this.topMenuOpen,r=i=>()=>{this.topMenuOpen=!1,i()};return d`<span class="side-menu pe-top-menu">
      <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${n?"true":"false"} aria-label="More actions" title="More"
        @click=${()=>{this.topMenuOpen=!n}}>···</button>
      ${n?d`<div class="pop-menu side-pop" role="menu" aria-label="More actions">
        <button class="row" role="menuitem" ?disabled=${!this.dirty||this.saving}
          title=${this.newWatch?"Go back to how the screen opened. Undo brings the edits back.":"Go back to the copy Home Assistant holds. Undo brings the edits back."}
          @click=${r(()=>this.discard())}>Discard edits</button>
        ${(this.record?.revision??0)>0?sn(r(()=>{this.rawCopied=!1,this.rawOpen=!0})):m}
      </div>`:m}
    </span>`}colorOf(t){return Kt(Qt(this.owners.length>0?this.owners:this.ownList??[]),t)}renderWatchPicker(t){if(t.length<2)return m;let n=t.find(a=>a.owner_watch_id===this.watchId),r=this.watchMenuOpen,i=a=>{let s=a===void 0?void 0:this.colorOf(a);return d`<span class="pe-chip-glyph" style=${s?`--pe-person: ${s}`:m} aria-hidden="true">${v("watch")}</span>`};return d`<span class="picker rm-watch-picker">
      <button type="button" class="tb-browse rm-watch-btn" aria-haspopup="menu" aria-expanded=${r?"true":"false"}
        title="Choose the watch whose rooms are shown" @click=${()=>{this.watchMenuOpen=!r}}>
        ${i(n?.owner_watch_id)}<span class="tb-browse-l">${n?ue(n,t):"Choose a watch"}</span>
        <span class="rm-caret" aria-hidden="true">${v("chevron")}</span>
      </button>
      ${r?d`<div class="pop-menu rm-watch-menu" role="menu" aria-label="Watches">
        ${t.map(a=>{let s=a.owner_watch_id===this.watchId;return d`<button type="button" class="row rm-watch-row" role="menuitemradio" aria-checked=${s?"true":"false"}
            @click=${()=>{this.watchMenuOpen=!1,s||this.openWatch(a.owner_watch_id)}}>
            ${i(a.owner_watch_id)}<span class="rm-watch-name">${ue(a,t)}</span>
            <span class="rm-watch-check" aria-hidden="true">${s?v("check"):m}</span>
          </button>`})}
      </div>`:m}
    </span>`}renderBody(t){if(t.length===0){let s=this.owners.length===0&&this.ownList===void 0;return d`<div class="pe-empty">${s?"Loading\u2026":"No watch has connected to this Home Assistant yet. Pair one on the Devices tab."}</div>`}let n=this.kindOf(this.watchId,t)==="rooms";if(n&&this.unsupported)return d`<div class="pe-empty"><b>${mo}</b></div>`;if(this.loading)return d`<div class="pe-empty">Loading…</div>`;if(this.loadError!==void 0){let s=this.watchId;return d`<div class="pe-empty">
        <span>Could not read this ${n?"home's rooms":"watch's settings"}: ${this.loadError}</span>
        ${s===void 0?m:d`<button class="pe-btn" @click=${()=>{this.load(s)}}>Try again</button>`}
      </div>`}let r=this.record;if(r===void 0)return d`<div class="pe-empty">Loading…</div>`;if(r.revision<=0&&!this.opensReady(t)){let s=t.find(c=>c.owner_watch_id===this.watchId);return d`<div class="pe-empty"><b>${this.device==="iphone"?xt("rooms","iphone"):n?uo:Yn}</b>
        <span>${n?Y(Z(s),he(s)):Je(Z(s),he(s))}</span>
        ${fe(s)?d`<button class="link start-fresh" @click=${()=>this.startFresh()}>${At}</button>`:m}
        ${Nt(this.hass,s)}
      </div>`}let i=this.draft,a=this.viewHost();return i===void 0||a===void 0?d`<div class="pe-empty"><b>${n?ho:Xn}</b></div>`:r.revision<=0?d`${this.barHost===void 0?kn(this.device):m}${et(a)}`:d`${et(a)}${this.renderFoot(r,i)}`}renderFoot(t,n){let r=n.effective,i=Le(r,this.kind),a=this.noun,s=ye({record:t,size:i.size,limit:i.limit,noun:a,historyState:this.historyState,device:this.device}),c=this.watchId;return d`${ln({status:s,historyState:this.historyState,historyOpen:this.historyOpen,onHistory:()=>{this.historyOpen=!0}})}
    ${this.historyOpen?pn({noun:a,device:this.device,record:t,entries:this.history,historyState:this.historyState,dirty:n.dirty,restoring:this.restoring,onRetry:()=>{c!==void 0&&(this.historyState="loading",this.loadHistory(c))},onRestore:l=>{this.historyOpen=!1,this.askRestore(l)},onClosed:()=>{this.historyOpen=!1}}):m}
    ${this.rawOpen?un({noun:a,document:r,revision:t.revision,dirty:n.dirty,copied:this.rawCopied,onCopy:l=>{hn(l).then(u=>{this.rawCopied=u})},onClosed:()=>{this.rawOpen=!1}}):m}`}renderRestoreAsk(t){let n=this.record,r=qr(t.entry.updated_at);return d`<dialog class="pe-ask" aria-labelledby="rm-ask-title"
      @cancel=${i=>{this.restoring&&i.preventDefault()}}
      @close=${()=>{this.restoreAsk=void 0}}>
      <h3 id="rm-ask-title" title=${`Revision ${t.entry.revision}`}>${dn(t.entry)}</h3>
      <p>${vt(t.entry.updated_by,this.device)}${r?` ${r}`:""}, ${jr(t.entry.size)}.</p>
      <p>${this.kind==="rooms"?"This home's rooms come back as they were in that save.":"Every watch setting comes back as it was in that save, not only the rooms."} It is saved again as the newest save, and the copy shown now stays in the earlier saves.</p>
      <div class="pe-ask-foot">
        <button class="pe-btn" ?disabled=${this.restoring} @click=${()=>this.closeAsk()}>Cancel</button>
        <button class="pe-btn pe-primary" ?disabled=${this.restoring} @click=${()=>{this.restore()}}>${this.restoring?"Restoring\u2026":"Restore"}</button>
      </div>
    </dialog>`}static{this.styles=[Ht,ht,ft,gt,wt,bt,qt,nn,rn,Rn,q`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      container-type: inline-size;
      --cf-pad: 16px;
      padding: var(--cf-pad);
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
    h3 { font-size: 13px; font-weight: 650; text-transform: uppercase; letter-spacing: .04em; color: var(--wa-muted); }
    code { font-family: monospace; font-size: 12px; overflow-wrap: anywhere; }
    .pe-muted { color: var(--wa-muted); font-size: 13px; }
    .pe-warn { color: var(--wa-amber); font-size: 13px; font-weight: 600; }
    .rm-title { font-size: 14px; font-weight: 600; letter-spacing: -.01em; padding: 0 4px; white-space: nowrap; }
    .wa-bar button.tb-btn:has(> svg.ui-icon) { display: inline-flex; align-items: center; gap: 6px; padding: 0 11px 0 9px; }
    .wa-bar button.tb-btn.icon { padding: 0 8px; }
    .wa-bar button.tb-btn svg.ui-icon { width: 14px; height: 14px; }
    .wa-bar button.tb-btn:disabled, .wa-bar button.primary.save:disabled { opacity: .45; cursor: default; }
    .wa-bar .tb-saved .cf-saved { margin: 0; font-size: inherit; color: inherit; }
    .wa-bar .pop-menu .row:disabled { opacity: .5; cursor: default; }
    .wa-bar .pop-menu .row:disabled:hover { background: transparent; }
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
    .pe-empty {
      display: flex; flex-direction: column; align-items: flex-start; gap: 8px; max-width: 560px;
      padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px); background: var(--wa-card);
    }
    .pe-chip-glyph { display: inline-flex; flex: none; color: var(--pe-person, var(--wa-muted)); }
    .pe-chip-glyph svg.ui-icon { width: 13px; height: 13px; }
    .picker > button.rm-watch-btn { max-width: 260px; }
    .rm-watch-btn .tb-browse-l { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rm-watch-btn .rm-caret { display: inline-flex; flex: none; color: var(--wa-muted); }
    .picker > button.rm-watch-btn .rm-caret svg { width: 11px; height: 11px; }
    .pop-menu.rm-watch-menu { left: 0; right: auto; min-width: 220px; }
    .rm-watch-menu .row.rm-watch-row { display: flex; align-items: center; gap: 8px; }
    .rm-watch-row .rm-watch-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .rm-watch-row[aria-checked="true"] { font-weight: 700; }
    .rm-watch-check { display: inline-flex; flex: none; width: 14px; color: var(--wa-accent); }
    .rm-watch-check svg.ui-icon { width: 14px; height: 14px; }
    .pe-history { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
    .pe-history > li { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--wa-line); }
    .pe-history > li:first-child { border-top: 0; }
    .pe-h-text { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
    .pe-h-text > .pe-muted { font-size: 12px; }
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
    dialog.pe-ask {
      width: min(460px, calc(100vw - 32px)); padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px);
      background: var(--wa-card); color: var(--wa-ink); box-shadow: var(--wa-shadow-pop);
    }
    dialog.pe-ask::backdrop { background: rgba(0, 0, 0, .45); }
    dialog.pe-ask > * + * { margin-top: 10px; }
    dialog.pe-ask h3 { font-size: 17px; text-transform: none; letter-spacing: 0; color: var(--wa-ink); overflow-wrap: anywhere; }
    dialog.pe-ask p { font-size: 14px; line-height: 1.4; }
    .pe-ask-foot { display: flex; justify-content: flex-end; gap: 8px; padding-top: 6px; }
    :host([narrow]) { --cf-pad: 12px; }
  `,Mo,fn,Ut]}};f([R({attribute:!1})],h.prototype,"hass",2),f([R({attribute:!1})],h.prototype,"owners",2),f([R({attribute:!1})],h.prototype,"ownerId",2),f([R({type:Boolean,reflect:!0})],h.prototype,"narrow",2),f([R({attribute:!1})],h.prototype,"haMenu",2),f([R({attribute:!1})],h.prototype,"onHaMenu",2),f([R({attribute:!1})],h.prototype,"onBack",2),f([R({attribute:!1})],h.prototype,"barActions",2),f([R({attribute:!1})],h.prototype,"shellOwnsWatch",2),f([R({attribute:!1})],h.prototype,"phones",2),f([R({attribute:!1})],h.prototype,"mode",2),f([R({attribute:!1})],h.prototype,"barHost",2),f([R({attribute:!1})],h.prototype,"icons",2),f([R({attribute:!1})],h.prototype,"iconsTick",2),f([w()],h.prototype,"watchId",2),f([w()],h.prototype,"record",2),f([w()],h.prototype,"pagesRecord",2),f([w()],h.prototype,"titleJump",2),f([w()],h.prototype,"loading",2),f([w()],h.prototype,"loadError",2),f([w()],h.prototype,"history",2),f([w()],h.prototype,"historyState",2),f([w()],h.prototype,"note",2),f([w()],h.prototype,"restoreAsk",2),f([w()],h.prototype,"restoring",2),f([w()],h.prototype,"historyOpen",2),f([w()],h.prototype,"rawOpen",2),f([w()],h.prototype,"rawCopied",2),f([w()],h.prototype,"ownList",2),f([w()],h.prototype,"topMenuOpen",2),f([w()],h.prototype,"watchMenuOpen",2),f([w()],h.prototype,"hostWidth",2),f([w()],h.prototype,"areas",2),f([w()],h.prototype,"areasRead",2),f([w()],h.prototype,"floors",2),f([w()],h.prototype,"sensorHistory",2),f([w()],h.prototype,"sensorHistoryFor",2),f([w()],h.prototype,"unsupported",2);customElements.get("wa-rooms-editor")||customElements.define("wa-rooms-editor",h);export{h as WaRoomsEditor};
