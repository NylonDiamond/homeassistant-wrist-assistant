import{A as nt}from"./stacks-chunk-7GJNBNM4.js";import{A as tt,b as et}from"./stacks-chunk-SYYCU4VT.js";import{a as Re,e as Ce}from"./stacks-chunk-ORAG5D72.js";import{B as V,C as F,D as I,E as ue,F as Ne,G as Ve,H as Q,I as Fe,J as ze,K as ge,L as _e,M as Me,N as je,O as ee,P as M,Q as Ue,R as qe,S as Je,T as Ke,U as We,a as H,b as de,c as He,d as Ae,e as Oe,f as _,g as B,h as De,i as le,j as Y,m as Ie,n as k,o as Z,q as D,r as C,s as A,t as pe,u as X,v as ce,z as Le}from"./stacks-chunk-WNM26MCM.js";import{d as fe}from"./stacks-chunk-CPKA4TEP.js";import{Ca as Be,Da as Ye,Ea as Ze,Ga as O,Ha as Xe,Ja as we,Ra as be,Ta as Qe,c as Ge,za as me}from"./stacks-chunk-4CLYOHK7.js";import{j as Te}from"./stacks-chunk-G47Y7UB7.js";import{Da as Ee}from"./stacks-chunk-BWVA56JR.js";import{kh as R}from"./stacks-chunk-2VTTBTFQ.js";import{p as N}from"./stacks-chunk-GFPXFCFC.js";import{b as Pe,f as r,i as u}from"./stacks-chunk-LCNNL3CX.js";function St(e,t){e.deletePage!==void 0?e.deletePage(t):e.edit(n=>Le(n,t))}var lt="sp:page",J="sp:row",E="sp:add",j="sp:drag",q="sp:added",pt="wrist-assistant-panel.status-pages.zoom.v1";function ln(e=fe()){try{let t=e?.getItem(pt),n=t==null||t===""?NaN:Number(t);return nt.includes(n)?n:void 0}catch{return}}function pn(e,t=fe()){try{t?.setItem(pt,e===void 0?"":String(e))}catch{}}var cn="Drawn from Home Assistant's states now, as the watch draws the page. Click a row to edit it, or drag it to reorder.";function ct(e,t,n){return`${e} ${e===1?t:n}`}function K(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function ut(e,t){let n=t.indexOf(".");return{entityId:t,displayName:t===""?"":K(e,t),domain:n<0?"":t.slice(0,n)}}function kt(e){switch(e){case"battery_charging":return"charging";case"illuminance":return"light";case"occupancy":case"presence":return"occupancy";case"garage_door":case"garage":return"garage";case"carbon_monoxide":return"CO";default:return e.replaceAll("_"," ")}}function Pt(e,t){if(t!==void 0&&t.length>0){let n=t.map(kt),i=n.length===1?n[0]:n.slice(0,2).join("/");return e==="sensor"||e==="binary_sensor"?`${i} sensors`:e==="cover"?i.includes("garage")?"garage doors":`${i} covers`:`${i} ${e}s`}return e==="person"?"people":e==="binary_sensor"?"binary sensors":`${e}s`}function gt(e){let t=H(e),n=i=>`${i} ${i===1?"entity":"entities"}`;switch(t.rowType){case"entity":return t.entityId;case"groupCount":return`${n(t.groupEntityIds?.length??0)} \xB7 group count`;case"dynamicList":return t.dynamicMode==="all"?`all ${Pt(t.domain,t.deviceClassFilter)} \xB7 dynamic list`:`${n(t.groupEntityIds?.length??0)} \xB7 dynamic list`;case"sectionHeader":return"section header";default:return t.rowType}}function ft(e){return Y.labels.StatusRowType?.[e]??e}function P(e){let t=Ie(e.document),n=e.uiState.get(lt);return(typeof n=="string"?t.find(i=>A(k(i),n)):void 0)??t[0]}function W(e){let t=e.uiState.get(J);return typeof t=="string"?X(P(e),t):void 0}function z(e,t){t===void 0?e.uiState.delete(J):e.uiState.set(J,t),e.uiState.delete(E),ke(e.uiState),e.requestUpdate()}function Tt(e){return W(e)===void 0&&!e.uiState.has(E)?!1:(e.uiState.delete(J),e.uiState.delete(E),ke(e.uiState),e.requestUpdate(),!0)}function ne(e){let t=e.uiState.get(E);return typeof t=="object"&&t!==null?t:void 0}function se(e,t){t===void 0?e.uiState.delete(E):(e.uiState.set(E,t),e.uiState.delete(J)),e.requestUpdate()}function Rt(e,t="entity"){e.uiState.delete(q),ke(e.uiState),se(e,{kind:t,mode:"all",picked:[]})}function te(e,t,n=!1){let i=P(e);if(i===void 0)return;let a=k(i),s;return e.edit(o=>{let l=_e(o,a,t);return s=l.id,l.document}),s!==void 0&&!n&&z(e,s),s}function Ct(e,t,n,i){let a=(s,o)=>{s.currentTarget instanceof HTMLElement&&s.currentTarget.classList.toggle("sp-drop",o)};return{start:s=>{e.uiState.set(j,t),s.dataTransfer?.setData("text/plain",t),s.dataTransfer&&(s.dataTransfer.effectAllowed="move")},over:s=>{typeof e.uiState.get(j)=="string"&&(s.preventDefault(),s.dataTransfer&&(s.dataTransfer.dropEffect="move"),a(s,!0))},leave:s=>a(s,!1),drop:s=>{let o=e.uiState.get(j);e.uiState.delete(j),a(s,!1),!(typeof o!="string"||A(o,t))&&(s.preventDefault(),i(o,n))},end:()=>{e.uiState.delete(j)}}}function mt(e,t,n,i){return e.icons.render(t,n,i)??r`<span class="sp-glyph-dot" style=${`background:${i};width:${Math.max(4,n*.6)}px;height:${Math.max(4,n*.6)}px`}></span>`}function Et(e,t){let n=H(t);return n.rowType==="sectionHeader"?_.secondary:n.rowType==="entity"?B(n.domain,e.hass.states[n.entityId]?.state):B(n.domain,"on")}function un(e){let t=P(e);return r`<button type="button" class="pe-stage-add sp-add-row" aria-label="Add row" ?disabled=${e.busy||t===void 0}
    title="Add an entity, a group count, a dynamic list or a header" @click=${()=>Rt(e)}>${R("plus")}<span>Add row</span></button>`}function gn(e){let t=P(e);if(t===void 0)return u;let n=le(t,e.hass.states).map(s=>s.rowId.toUpperCase()),i=D(t).filter(s=>!n.includes(C(s).toUpperCase()));if(i.length===0)return u;let a=W(e);return r`<div class="sp-undrawn" role="group" aria-label="Rows not on the screen now">
    <span class="sp-undrawn-l">Not on the screen now:</span>
    ${i.map(s=>{let o=H(s),l=C(s),d=a!==void 0&&A(l,C(a));return r`<button type="button" class="pe-chip ${d?"on":""}" aria-pressed=${d?"true":"false"} data-row=${l}
        title=${gt(s)} @click=${()=>z(e,l)}>${o.displayName===""?"Display Name":o.displayName}${o.isHidden===!0?" (hidden)":""}</button>`})}
  </div>`}var ie={small:{row:10,compact:9,icon:14},medium:{row:12,compact:10,icon:16},large:{row:14,compact:12,icon:18}},$e={regular:400,medium:500,semibold:600,bold:700},ae={default:"-apple-system, system-ui, 'SF Pro Text', 'Helvetica Neue', sans-serif",rounded:"ui-rounded, 'SF Pro Rounded', -apple-system, system-ui, sans-serif",monospaced:"ui-monospace, 'SF Mono', Menlo, monospace",serif:"ui-serif, 'New York', Georgia, serif"},st={ultraThin:.1,thin:.13,regular:.16,thick:.2,ultraThick:.24};function Ht(e){let t=n=>{let i=V().find(a=>a.key===n);return I(e,i)};return{rowStyle:String(t("rowStyle")),textSize:String(t("textSize")),fontWeight:String(t("fontWeight")),fontDesign:String(t("fontDesign")),rowSpacing:Number(t("rowSpacing")),backgroundMaterial:String(t("backgroundMaterial")),columnLayout:String(t("columnLayout")),showDividers:t("showDividers")===!0,iconPosition:String(t("iconPosition")),horizontalPadding:Number(t("horizontalPadding"))}}function Se(e){return _[e]??_.secondary}function wt(e,t){return e.rowStyle==="pillFilled"?`background:color-mix(in srgb, ${t} 15%, transparent);`:e.rowStyle==="pillOutline"?`box-shadow:inset 0 0 0 0.75px color-mix(in srgb, ${t} 40%, transparent);`:""}function bt(e,t){let n=e.edit,i=P(e),a=i===void 0?-1:D(i).findIndex(l=>A(C(l),t.rowId));if(n===void 0||e.still===!0||i===void 0||a<0)return{role:u,tabindex:u,draggable:u,key:void 0,start:void 0,over:void 0,leave:void 0,drop:void 0,end:void 0};let s=k(i),o=Ct(e,t.rowId,a,(l,d)=>n(p=>ee(p,s,l,d)));return{role:"button",tabindex:"0",draggable:e.busy===!0?u:"true",key:l=>{l.key!=="Enter"&&l.key!==" "||(l.preventDefault(),z(e,t.rowId))},...o}}function re(e,t,n,i,a){let s=Se(n.color);return r`<span class="sp-w-icon" style=${`width:${i*a}px`}>${mt(e,n.icon,Math.round(i*.8*a),s)}</span>`}function it(e,t,n,i){let a=e.scale,s=ie[t.textSize]??ie.medium,o=i!==void 0&&A(i,n.rowId),l=()=>z(e,n.rowId),d=bt(e,n);if(n.kind==="sectionHeader")return r`<div class="sp-w-header ${o?"on":""}" style=${`font-size:${9*a}px;text-align:${n.align==="center"?"center":n.align==="trailing"?"right":"left"}`}
      role=${d.role} tabindex=${d.tabindex} draggable=${d.draggable}
      @dragstart=${d.start} @dragover=${d.over} @dragleave=${d.leave} @drop=${d.drop} @dragend=${d.end} @keydown=${d.key}
      @click=${l}>${n.label}</div>`;let p=Se(n.color),g=t.rowStyle==="plain";return r`<div class="sp-w-row ${o?"on":""}" title=${n.entityId??n.label}
    style=${`gap:${6*a}px;font-size:${s.row*a}px;font-weight:${$e[t.fontWeight]??400};padding:${g?0:4*a}px ${g?0:8*a}px;border-radius:${6*a}px;${wt(t,p)}`}
    role=${d.role} tabindex=${d.tabindex} draggable=${d.draggable}
    @dragstart=${d.start} @dragover=${d.over} @dragleave=${d.leave} @drop=${d.drop} @dragend=${d.end} @keydown=${d.key}
    @click=${l}>
    ${t.iconPosition==="leading"?re(e,t,n,s.icon,a):u}
    <span class="sp-w-label">${n.label}</span>
    <span class="sp-w-value" style=${`color:${p}`}>${n.value}</span>
    ${t.iconPosition==="trailing"?re(e,t,n,s.icon,a):u}
  </div>`}function at(e,t,n,i){let a=e.scale,s=ie[t.textSize]??ie.medium,o=i!==void 0&&A(i,n.rowId),l=Se(n.color),d=t.rowStyle==="plain",p=bt(e,n);return r`<div class="sp-w-cell ${o?"on":""}" title=${n.label}
    style=${`gap:${3*a}px;font-size:${s.compact*a}px;font-weight:${$e[t.fontWeight]??400};padding:${d?0:3*a}px ${d?0:6*a}px;border-radius:${6*a}px;${wt(t,l)}`}
    role=${p.role} tabindex=${p.tabindex} draggable=${p.draggable}
    @dragstart=${p.start} @dragover=${p.over} @dragleave=${p.leave} @drop=${p.drop} @dragend=${p.end} @keydown=${p.key}
    @click=${()=>z(e,n.rowId)}>
    ${t.iconPosition==="leading"?re(e,t,n,s.icon,a):u}
    <span class="sp-w-value" style=${`color:${l}`}>${n.value}</span>
    ${t.iconPosition==="trailing"?re(e,t,n,s.icon,a):u}
  </div>`}function rt(e){return r`<div class="sp-w-divider" style=${`height:${Math.max(1,.5*e)}px`}></div>`}function fn(e){let t=e.phone===void 0?"Status page on the watch":`Status page on the ${et(e.phone.model)?"phone":"iPhone"}`;return tt(e.phone,e.screen,e.scale,yt(e,t),t,e.icons)}function mn(e){let t={hass:e.hass,icons:e.icons,screen:e.screen,scale:e.scale,uiState:new Map([[lt,k(e.page)]]),document:{statusPages:[e.page]},requestUpdate:()=>{}};return yt(t,`${Z(e.page)||"Untitled page"} on the watch`)}function yt(e,t){let{width:n,height:i}=e.screen,a=e.scale,s=P(e),o=W(e),l=o===void 0?void 0:C(o),d;if(s===void 0)d=r`<p class="sp-w-empty">No status page.</p>`;else{let p=Ht(s),g=le(s,e.hass.states),f=p.columnLayout==="twoColumn"?De(g).map((h,v,x)=>r`${h.kind==="header"?it(e,p,h.row,l):r`<div class="sp-w-pair" style=${`gap:${8*a}px`}>${at(e,p,h.first,l)}${h.second===void 0?r`<span class="sp-w-cell sp-w-spacer"></span>`:at(e,p,h.second,l)}</div>`}
          ${p.showDividers&&v<x.length-1?rt(a):u}`):g.map((h,v)=>r`${it(e,p,h,l)}${p.showDividers&&v<g.length-1?rt(a):u}`),y=st[p.backgroundMaterial]??st.regular;d=r`<div class="sp-w-scroll" style=${`padding:${30*a}px ${6*a}px ${12*a}px;gap:${12*a}px`}>
      <div class="sp-w-card" style=${`padding:${8*a}px ${(6+p.horizontalPadding)*a}px;border-radius:${14*a}px;background:rgba(255,255,255,${y});font-family:${ae[p.fontDesign]??ae.default}`}>
        <div class="sp-w-rows" style=${`gap:${p.rowSpacing*a}px;padding:${4*a}px 0`}>
          ${g.length===0?r`<span class="sp-w-none" style=${`font-size:${11*a}px`}>${D(s).length===0?"Add entities":"Nothing to show now"}</span>`:f}
        </div>
      </div>
      <div class="sp-w-done" style=${`font-size:${15*a}px;padding:${12*a}px 0;border-radius:${20*a}px`}>Done</div>
    </div>`}return r`<div class="sp-screen" role="group" aria-label=${t}
    style=${`width:${Math.round(n*a)}px;min-height:${Math.round(i*a)}px`}>${d}</div>`}function wn(e){let t=P(e);if(t===void 0)return[];let n=D(t),i=n.filter(a=>a.isHidden===!0).length;return[ct(n.length,"row","rows")+(i>0?`, ${i} hidden`:"")]}var S={row:"sp-sec:row",add:"sp-sec:add",rows:"sp-sec:rows",text:"sp-sec:text",more:"sp-sec:more",devices:"sp-sec:devices",page:"sp-sec:page"},L={row:"var(--wa-hue-yellow)",rows:N.content,text:N.look,more:N.numbers,devices:N.visibility,page:N.place};function ht(e,t){return e.pageParts?.name!==void 0||ce(t)}function At(e){if(ne(e)!==void 0)return[S.add];let t=[S.rows,S.text,S.more];if(W(e)!==void 0)return[S.row,...t];let n=P(e);return[...t,...e.pageParts?.devices===void 0?[]:[S.devices],...n!==void 0&&ht(e,n)?[S.page]:[]]}function Ot(e,t){let n=t.some(i=>Re(e.uiState,i));return r`<button class="expand" @click=${()=>{for(let i of t)e.uiState.set(i,!n);e.requestUpdate()}}>${n?"Collapse all":"Expand all"}</button>`}function ye(e,t,n){return Ce(e.uiState,t,n,()=>e.requestUpdate(),"sp-folds")}var vt=":order";function Dt(e,t,n,i){let a=n.trim().toLowerCase(),s=new Set(t),o=e.filter(l=>a===""||l.toLowerCase().includes(a)||i(l).toLowerCase().includes(a));return[...o.filter(l=>s.has(l)),...o.filter(l=>!s.has(l))]}function ke(e){for(let t of[...e.keys()])t.endsWith(vt)&&e.delete(t)}function xt(e,t,n,i,a){let s=`${t}:q`,o=`${t}${vt}`,l=String(e.uiState.get(s)??"").trim().toLowerCase(),d=new Set(i),p=e.uiState.get(o);(p===void 0||p.query!==l)&&(p={query:l,first:[...i]},e.uiState.set(o,p));let g=Dt(n,p.first,l,y=>K(e.hass,y)),f=g.slice(0,200);return r`<div class="sp-pick">
    <input type="search" class="sp-pick-q" placeholder="Search entities" aria-label="Search entities" .value=${String(e.uiState.get(s)??"")}
      @input=${y=>{e.uiState.set(s,y.target.value),e.requestUpdate()}} />
    <div class="sp-pick-list" role="group" aria-label="Entities">
      ${f.length===0?r`<div class="sp-pick-none">${n.length===0?"No entity of this kind in Home Assistant.":"No entity matches."}</div>`:u}
      ${Ge(f,y=>y,y=>r`<label class="sp-pick-row">
        <input type="checkbox" .checked=${Te(d.has(y))} ?disabled=${e.busy}
          @change=${h=>a(y,h.target.checked)} />
        <span class="sp-pick-name">${K(e.hass,y)}</span><code>${y}</code>
      </label>`)}
      ${g.length>f.length?r`<div class="sp-pick-none">${g.length-f.length} more. Search to narrow the list.</div>`:u}
    </div>
  </div>`}function It(e,t,n){let i=k(t),a=C(n),s=H(n),o=(c,w,b)=>e.edit(m=>M(m,i,a,c,w),b),l=s.rowType==="sectionHeader",d=s.rowType==="groupCount"||s.rowType==="dynamicList",p=s.rowType==="dynamicList"&&s.dynamicMode==="all",g=s.rowType==="groupCount"||s.rowType==="dynamicList"&&!p,f=[];f.push(O("Visibility",s.isHidden===!0?"hidden":"visible",[["visible","Visible"],["hidden","Hidden"]],c=>o("isHidden",c==="hidden"))),f.push(Be("Label",s.displayName,c=>o("displayName",c,`row:${a}:label`),{placeholder:"Display Name"})),l?f.push(O("Alignment",s.headerAlignment??"leading",F("HeaderAlignment"),c=>o("headerAlignment",c))):f.push(r`<div class="ts-stack">${Qe({icons:e.icons,symbols:e.symbols},s.iconName,c=>o("iconName",c,`row:${a}:icon`),`sp:icon:${a}`)}</div>`),s.rowType==="entity"&&f.push(r`<div class="ts-stack">${be({hass:e.hass},"Entity",ut(e.hass,s.entityId),c=>{let w=c.entityId.trim();w!==""&&e.edit(b=>{let m=M(b,i,a,"entityId",w),$=Q(w,e.hass.states);return m=M(m,i,a,"domain",$.domain),s.iconName===Q(s.entityId).iconName&&(m=M(m,i,a,"iconName",$.iconName)),m})},`sp:entity:${a}`,{clearable:!1})}</div>`);let y=!1;if(d&&s.domain!=="sensor"){let c=He(s.domain,s.deviceClassFilter);if(c.length>=2){y=!0;let w=de(s),b=c.map(m=>[m.value,m.label]);b.some(([m])=>m===w)||b.push([w,Oe(w)]),f.push(O("Show State",w,b,m=>o("filterState",m)))}}if(s.rowType==="dynamicList"){f.push(O("Entities",p?"all":"specific",F("DynamicMode"),b=>o("dynamicMode",b))),f.push(we("Show all states",s.showAllStates===!0,b=>o("showAllStates",b?!0:void 0),!1));let c=y?"only those in the state above":`only those whose state is \u201C${de(s)}\u201D`,w=s.maxNumericValue===void 0?"":" Either way, the max value below still applies.";f.push(r`<div class="hint ts-under">On: every entity is listed whatever its state. Off: ${c}.${w}</div>`)}if((s.domain==="sensor"?d:s.rowType==="dynamicList"&&s.maxNumericValue!==void 0)&&(f.push(Ye(Ae(s.deviceClassFilter),s.maxNumericValue,c=>o("maxNumericValue",c,`row:${a}:max`),{optional:!0,placeholder:"No limit",def:null})),f.push(r`<div class="hint ts-under">Only states at or below it count. Empty is no limit.</div>`)),d){let c=s.deviceClassFilter??[],w=Je(s.domain,e.hass.states,c),b=m=>{let $=H(X(pe(e.document,i),a)??n).deviceClassFilter??[],G=$.includes(m)?$.filter(oe=>oe!==m):[...$,m];o("deviceClassFilter",G.length===0?void 0:G)};f.push(r`<div class="field sp-classes"><span>Device classes</span>
      <div class="sp-chips" role="group" aria-label="Device classes">
        ${w.length===0?r`<span class="hint">None reported for ${s.domain===""?"this row":s.domain}.</span>`:u}
        ${w.map(m=>{let $=c.includes(m);return r`<button type="button" class="pe-chip ${$?"on":""}" aria-pressed=${$?"true":"false"} ?disabled=${e.busy}
            @click=${()=>b(m)}>${m.replaceAll("_"," ")}</button>`})}
      </div></div>
      <div class="hint ts-under">${c.length===0?"None picked: every class counts.":"Only entities of these classes count."}</div>`)}if(g){let c=s.groupEntityIds??[],w=Ue(n,e.hass.states);f.push(r`<div class="field sp-entities-field"><span>Edit Entities (${c.length})</span></div>
      ${xt(e,`sp:ents:${a}`,w,c,(b,m)=>{let $=H(X(pe(e.document,i),a)??n).groupEntityIds??[],G=m?$.includes(b)?$:[...$,b]:$.filter(oe=>oe!==b);o("groupEntityIds",G)})}`)}let h=r`<fieldset class="sp-body" ?disabled=${e.busy} aria-label="Row">${f}</fieldset>`,v=D(t),x=v.findIndex(c=>A(C(c),a)),T=r`<div class="sp-acts">
      <button type="button" class="pe-btn sp-row-up" ?disabled=${e.busy||x<=0} title="Move this row up the page"
        @click=${()=>e.edit(c=>ee(c,i,a,x-1))}>${R("up")}<span>Move up</span></button>
      <button type="button" class="pe-btn sp-row-down" ?disabled=${e.busy||x<0||x>=v.length-1} title="Move this row down the page"
        @click=${()=>e.edit(c=>ee(c,i,a,x+1))}>${R("down")}<span>Move down</span></button>
      <button type="button" class="pe-btn pe-danger" ?disabled=${e.busy} title="Remove this row from the page"
        @click=${()=>e.edit(c=>je(c,i,a))}>${R("delete")}<span>Remove</span></button>
    </div>`;return{key:S.row,title:ft(s.rowType),short:"This row",icon:"content",hue:L.row,summary:gt(n),body:r`${h}${T}`}}function Lt(e,t,n,i){let a=I(n,i),s=(o,l)=>e.edit(d=>ue(d,t,i.key,o),l);switch(i.kind){case"switch":return r`${we(i.label,a===!0,o=>s(o),i.default)}
        ${i.help===void 0?u:r`<div class="hint ts-under">${i.help}</div>`}`;case"slider":return Xe(i.label,Number(a),o=>s(o,`style:${t}:${i.key}`),{min:i.min??0,max:i.max??1,step:i.step??1,def:Number(i.default),...i.unit===void 0?{}:{unit:i.unit}});default:{let o=Y.types.page.keys[i.key]?.enum??"",l=F(o);return l.length<=4?O(i.label,String(a),l,d=>s(d),{def:String(i.default)}):Ze(i.label,String(a),l,d=>s(d),{def:String(i.default),snapBack:!0})}}}var ve=["rowStyle","columnLayout","iconPosition"],xe=["textSize","fontDesign","fontWeight"],ot=new Set([...ve,...xe]),Nt={small:12,medium:15,large:18};function Vt(e,t,n){let i=V().find(p=>p.key===n);if(i===void 0)return;let a=k(t),s=String(I(t,i)),o=F(Y.types.page.keys[n]?.enum??""),l=o.find(([p])=>p===s)?.[1]??s;return{field:i,value:s,choices:o,name:l,set:p=>{p!==String(I(P(e)??t,i))&&e.edit(g=>ue(g,a,n,p))}}}function he(e,t){return V().some(n=>t(n.key)&&!Ee(I(e,n),n.default))}function U(e,t,n,i=""){let a=s=>t.choices.find(([o])=>o===s)?.[1]??s;return r`<div class="sp-look">
    <div class="sp-look-title">${me(e,t.value,String(t.field.default),s=>t.set(s),a)}</div>
    <div class="sp-pics ${i}" role="group" aria-label=${e} style=${`--n:${t.choices.length}`}>
      ${t.choices.map(([s,o])=>{let l=s===t.value;return r`<button type="button" class="sp-pic ${l?"on":""}" aria-pressed=${l?"true":"false"} aria-label=${`${e}: ${o}`}
          @click=${()=>t.set(s)}>${n(s,o)}</button>`})}
    </div>
  </div>`}function Ft(e,t){return r`<span class="sp-pic-well ${e}" aria-hidden="true"><i></i><i></i></span><span class="sp-pic-name">${t}</span>`}function zt(e,t){return r`<span class="sp-pic-grid ${e==="twoColumn"?"two":""}" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sp-pic-name">${t}</span>`}function _t(e,t){let n=r`<i class="sp-pic-dot" aria-hidden="true"></i>`;return r`${e==="leading"?n:u}<span class="sp-pic-name">${t}</span>${e==="trailing"?n:u}`}function Mt(e,t){return r`<span class="sp-pic-sample" aria-hidden="true" style=${`font-size:${Nt[e]??15}px`}>Aa</span><span class="sp-pic-name sub">${t}</span>`}function jt(e,t){return r`<span class="sp-pic-sample" aria-hidden="true" style=${`font-size:18px;font-family:${ae[e]??ae.default}`}>Ag</span><span class="sp-pic-name sub">${t}</span>`}function Ut(e){let t=n=>e.choices.find(([i])=>i===n)?.[1]??n;return r`<div class="field seg-field sp-weight-field">${me("Weight",e.value,String(e.field.default),n=>e.set(n),t)}
    <div class="seg wide sp-weight" role="group" aria-label="Weight">
      ${e.choices.map(([n,i])=>{let a=n===e.value;return r`<button type="button" class=${a?"on":""} aria-pressed=${a?"true":"false"} aria-label=${`Weight: ${i}`}
          style=${`--w:${$e[n]??400}`} @click=${()=>e.set(n)}>${i}</button>`})}
    </div></div>`}function dt(e,t){let n=k(t),i=c=>Vt(e,t,c),[a,s,o]=ve.map(i),[l,d,p]=xe.map(i),g=c=>c.filter(w=>w!==void 0).map(w=>w.name).join(" \xB7 "),f=he(t,c=>ve.includes(c)),y=he(t,c=>xe.includes(c)),h=he(t,c=>!ot.has(c)),v=i("backgroundMaterial"),x=V().find(c=>c.key==="showDividers"),T=[v===void 0?void 0:`${v.name} background`,x===void 0?void 0:I(t,x)===!0?"dividers":"no dividers"].filter(c=>c!==void 0).join(" \xB7 ");return[{key:S.rows,title:"Rows",icon:"checklist",hue:L.rows,summary:g([a,s]),changed:f,body:r`<fieldset class="sp-body sp-looks" ?disabled=${e.busy} aria-label="Rows">
        ${a===void 0?u:U("Style",a,Ft)}
        ${s===void 0?u:U("Layout",s,zt,"across")}
        ${o===void 0?u:U("Icon",o,_t,"inline")}
      </fieldset>`},{key:S.text,title:"Text",icon:"text",hue:L.text,summary:g([l,p,d]),changed:y,body:r`<fieldset class="sp-body sp-looks" ?disabled=${e.busy} aria-label="Text">
        ${l===void 0?u:U("Size",l,Mt,"type")}
        ${d===void 0?u:U("Font",d,jt,"type")}
        ${p===void 0?u:Ut(p)}
      </fieldset>`},{key:S.more,title:"Background and spacing",short:"Background",icon:"look",hue:L.more,summary:T===""?h?"Changed":"Defaults":T,changed:h,body:r`<fieldset class="sp-body" ?disabled=${e.busy} aria-label="Background and spacing">
        ${V().filter(c=>!ot.has(c.key)).map(c=>Lt(e,n,t,c))}
      </fieldset>`}]}function $t(e,t){let n=k(t);return r`<button type="button" class="pe-btn sp-reset" ?disabled=${e.busy||!Ve(t)} title="Put the page's whole look back to the app's defaults"
    @click=${()=>e.edit(i=>Ne(i,n))}>${R("reset")}<span>Reset to defaults</span></button>`}function qt(e,t){if(!ht(e,t))return u;let n=Z(t);return{key:S.page,title:"Page",icon:"pencil",hue:L.page,summary:n===""?"No name":n,body:r`${e.pageParts?.name??u}
      ${ce(t)?r`<div class="hint keep sp-starter">One of the app's starter pages. It is edited, put on devices and deleted like any other.</div>`:u}`}}function Jt(e){let t=e.pageParts?.devices;return t===void 0?u:{key:S.devices,title:"On each device",short:"Devices",icon:"watch",hue:L.devices,summary:t.summary,body:t.body}}function Kt(e,t){let n=k(t);return r`<div class="pe-no-tile sp-tip">
      <span class="pe-no-tile-ic" aria-hidden="true">${R("tap")}</span>
      <p>${D(t).length===0?"No rows yet. Add entities to show in this status page.":"Click a row on the stage to edit it, or drag it to reorder."}</p>
    </div>
    <div class="sp-foot" role="group" aria-label="The whole page">
      ${$t(e,t)}
      <button type="button" class="pe-btn pe-danger sp-del-page" ?disabled=${e.busy} title="Delete this status page"
        @click=${()=>St(e,n)}>${R("delete")}<span>Delete page</span></button>
    </div>`}function Wt(e,t,n,i){let a=B(t.domain,"on");return r`<button type="button" class="sp-preset ${n?"on":""}" aria-pressed=${n?"true":"false"} ?disabled=${e.busy} @click=${i}>
    <span class="sp-preset-glyph">${mt(e,t.icon,18,a===_.secondary?"#5B8FD4":a)}</span>
    <span class="sp-preset-label">${t.label}</span>
  </button>`}function Gt(e,t,n){let i=d=>se(e,{...n,...d}),a=e.uiState.get(q),s=[["entity","Entity"],["groupCount","Group Count"],["dynamicList","Dynamic List"],["header","Header"]],o=O("Add",n.kind,s,d=>{if(d==="header"){te(e,Fe());return}e.uiState.delete(q),i({kind:d,preset:void 0,picked:[],mode:"all"})}),l;if(n.kind==="entity"){let d=Number(e.uiState.get(`${E}:n`)??0)||0;l=r`<div class="ts-stack">${be({hass:e.hass},"Entity",ut(e.hass,""),p=>{let g=p.entityId.trim();if(g==="")return;e.uiState.set(`${E}:n`,d+1);let f=P(e);if(f!==void 0&&Me(f,g)){e.uiState.set(q,`${K(e.hass,g)} is on this page already.`),e.requestUpdate();return}te(e,Q(g,e.hass.states),!0),e.uiState.set(q,`Added ${K(e.hass,g)}.`),e.requestUpdate()},`sp:add:entity:${d}`,{clearable:!1})}</div>
      <div class="hint">Each entity is one row. Pick another to add it too.</div>`}else{let d=n.kind==="groupCount"?Ke():We(),p=n.preset===void 0?void 0:d[n.preset],g=n.kind==="groupCount"||n.mode==="specific",f=n.kind==="groupCount"?"Counts how many of the entities you pick are in a state.":"Pick what to show. Each matching entity becomes its own row. You can switch to hand-picked entities after adding.",y=r`<div class="sp-presets" role="group" aria-label=${n.kind==="groupCount"?"Group Count":"Dynamic List"}>
      ${d.map((v,x)=>Wt(e,v,n.preset===x,()=>{if(!g){te(e,ge(v));return}i({preset:x,picked:[]})}))}
    </div>`,h=u;if(g&&p!==void 0){let v=n.kind==="groupCount"?p.picker==="deviceClass"?p.deviceClassFilter:void 0:p.deviceClassFilter,x=qe(p.domain,v,e.hass.states);h=r`<div class="field sp-entities-field"><span>${p.label}: ${ct(n.picked.length,"entity","entities")} picked</span></div>
        ${xt(e,`${E}:pick`,x,n.picked,(T,c)=>{let w=ne(e)??n,b=w.picked.filter(m=>m!==T);se(e,{...w,picked:c?[...b,T]:b})})}
        <div class="sp-acts">
          <button type="button" class="pe-btn pe-primary" ?disabled=${e.busy}
            @click=${()=>{let T=(ne(e)??n).picked;te(e,n.kind==="groupCount"?ze(p,T):ge(p,T))}}>
            ${R("plus")}<span>Add ${n.kind==="groupCount"?"group count":"dynamic list"}</span></button>
        </div>`}l=r`<p class="hint">${f}</p>
      ${n.kind==="dynamicList"?O("Entities",n.mode,F("DynamicMode"),v=>i({mode:v,preset:void 0,picked:[]})):u}
      ${y}${h}`}return{key:S.add,title:"Add a row",icon:"plus",hue:L.row,summary:Z(t),body:r`<fieldset class="sp-body" ?disabled=${e.busy} aria-label="Add a row">
      ${o}${l}
      ${typeof a=="string"?r`<div class="hint sp-added" role="status">${a}</div>`:u}
    </fieldset>`}}function bn(e){let t=P(e);if(t===void 0)return r`<div class="insp-head"><div class="crumbs"><span class="nm">No status page</span></div></div>
      <div class="insp-body"><p class="sp-note">Add a status page to edit it.</p></div>`;let n=W(e),i=ne(e),a=e.helpOn===!0?"on":"off",s=k(t);if(i!==void 0||n!==void 0){let o,l;if(i!==void 0)o=r`<div class="crumbs"><button class="root" title="The page's own settings" @click=${()=>Tt(e)}>Page</button><span class="sep">›</span><span class="nm">Add a row</span></div>`,l=r`${ye(e,[Gt(e,t,i)],`add:${s}`)}
        <div class="sp-acts">
          <button type="button" class="pe-btn" @click=${()=>se(e,void 0)}>Done</button>
        </div>`;else{let d=n,p=H(d),g=p.displayName===""?"Display Name":p.displayName;o=r`<div class="crumbs"><button class="root" title="The page's own settings" @click=${()=>z(e,void 0)}>Page</button><span class="sep">›</span><span class="kchip" style=${`--k:${Et(e,d)}`}>${ft(p.rowType)}</span><span class="nm" title=${g}>${g}</span></div>`,l=r`${ye(e,[It(e,t,d),...dt(e,t)],`row:${C(d)}`)}
        <div class="sp-foot">${$t(e,t)}</div>`}return r`<div class="insp-head">
        ${o}
        ${Ot(e,At(e))}
      </div>
      <div class="insp-body pe-page-insp sp-headed" data-help=${a}>${l}</div>`}return r`<div class="insp-body pe-page-insp sp-page-insp" data-help=${a}>
    ${e.pageParts?.top??u}
    ${ye(e,[...dt(e,t),Jt(e),qt(e,t)],`page:${s}`)}
    ${Kt(e,t)}
  </div>`}var yn=Pe`
  /* The save-first line in place of a status page's ticks, in the bar
     (libraryTicksStyles has the ticks). */
  .sp-lib-hint { margin: 0; max-width: 280px; font-size: 12px; line-height: 1.3; color: var(--wa-muted); }
  .sp-glyph-dot { display: inline-block; border-radius: 50%; }
  /* The rows the screen does not draw now, under the stage: a press picks one. */
  .sp-undrawn { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; max-width: 520px; align-self: center; }
  .sp-undrawn-l { font-size: 12px; color: var(--wa-muted); }
  /* A row on the edited stage: its focus, and where a drag would land. */
  .sp-w-row[tabindex]:focus-visible, .sp-w-cell[tabindex]:focus-visible, .sp-w-header[tabindex]:focus-visible { outline: 2px solid var(--sp-mark); outline-offset: 2px; border-radius: 4px; }
  .sp-w-row[draggable="true"], .sp-w-cell[draggable="true"], .sp-w-header[draggable="true"] { cursor: grab; }
  .sp-w-row.sp-drop, .sp-w-cell.sp-drop, .sp-w-header.sp-drop { box-shadow: 0 -2px 0 0 var(--sp-mark); }

  /* The watch screen on the stage: black, as tall as the page needs. */
  .sp-screen { position: relative; flex: none; background: #000; color: #fff; overflow: hidden; }
  .sp-w-scroll { display: flex; flex-direction: column; }
  .sp-w-card { display: flex; flex-direction: column; }
  .sp-w-rows { display: flex; flex-direction: column; }
  .sp-w-row, .sp-w-cell { display: flex; align-items: center; min-width: 0; cursor: pointer; line-height: 1.25; }
  .sp-w-row .sp-w-label { flex: 1 1 auto; min-width: 0; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sp-w-row .sp-w-value, .sp-w-cell .sp-w-value { flex: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 70%; }
  .sp-w-cell { flex: 1 1 0; justify-content: center; }
  .sp-w-cell .sp-w-value { max-width: 100%; }
  .sp-w-cell.sp-w-spacer { cursor: default; }
  .sp-w-pair { display: flex; align-items: center; }
  .sp-w-icon { display: inline-grid; place-items: center; flex: none; }
  .sp-w-icon svg { display: block; }
  .sp-w-header { font-weight: 600; color: rgba(235, 235, 245, .6); cursor: pointer; letter-spacing: .02em; }
  .sp-w-divider { background: rgba(255, 255, 255, .3); opacity: .3; }
  .sp-w-none { color: rgba(235, 235, 245, .6); text-align: center; }
  .sp-w-done { text-align: center; font-weight: 600; background: rgba(255, 255, 255, .14); color: #fff; }
  .sp-w-empty { margin: 40% 12px 0; text-align: center; color: rgba(255, 255, 255, .6); font-size: 12px; }
  .sp-screen { --sp-mark: color-mix(in srgb, var(--wa-accent) 55%, #fff); }
  .sp-w-row.on, .sp-w-cell.on, .sp-w-header.on { outline: 1.5px solid var(--sp-mark); outline-offset: 2px; border-radius: 4px; }

  /* The inspector's sections (fit-folds.ts). Under a sticky head (a picked
     row, an add) the row of section names sticks just below it. */
  .sp-headed .ff-jump { top: 42px; }
  .sp-page-insp { display: flex; flex-direction: column; gap: 10px; padding-top: 2px; }
  .sp-headed { padding-top: 10px; }
  .sp-folds .ff-b { padding-top: 6px; }
  /* A pick in a section wears the section's color. */
  .sp-folds .sp-pic.on { border-color: color-mix(in srgb, var(--h) 60%, transparent); background: color-mix(in srgb, var(--h) 13%, transparent); }
  /* The Page section's Name: the label and the field on one line. */
  .sp-folds .field.pe-page-name { display: grid; grid-template-columns: 52px minmax(0, 1fr); align-items: center; gap: 10px; margin: 0; }
  .sp-folds .field.pe-page-name > span { font-size: 13px; color: var(--wa-muted); }
  .sp-folds .sp-starter { margin: 10px 0 0; }
  /* On each device's dots on its head while folded. */
  .sp-dots { display: inline-flex; flex: none; }
  .sp-dots > i { width: 11px; height: 11px; border-radius: 50%; box-shadow: 0 0 0 2px var(--sheet, var(--wa-card)); }
  .sp-dots > i + i { margin-left: -3px; }
  /* Under the sections: the line on reaching a row, then the page's own
     buttons, Delete at the far end. */
  .pe-no-tile.sp-tip { display: flex; align-items: center; gap: 10px; margin: 0; padding: 2px 6px; border: 0; background: none; }
  .sp-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 2px 0 4px; }
  .sp-foot > .sp-del-page { margin-left: auto; }
  .sp-foot > .pe-btn.sp-del-page { border-color: color-mix(in srgb, var(--wa-need) 55%, var(--wa-line-strong)); background: transparent; }
  .sp-headed > .sp-foot, .sp-headed > .sp-acts { padding-top: 10px; }

  /* The inspector's cards. A fieldset only to switch every control off at
     once while a save is out; it draws nothing of its own. */
  fieldset.sp-body { margin: 0; padding: 2px 0 0; border: 0; min-width: 0; display: flex; flex-direction: column; gap: 2px; --wa-lab: 104px; }
  .sp-body .hint { margin: 0 0 4px; }
  .sp-note { margin: 10px 2px 2px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  .sp-acts { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 0 2px; }
  .sp-added { color: var(--wa-green, inherit); }
  .hint.ts-under { padding-left: calc(var(--wa-lab) + 8px); margin-top: -2px; }
  .ts-stack .field { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 2px 0; }
  .ts-stack .field.entity-field > :not(:first-child) { grid-column: 1; }
  .sp-classes .sp-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0; }
  .pe-chip {
    padding: 3px 10px; border: 1px solid var(--wa-line); border-radius: 999px; background: var(--wa-card); color: var(--wa-ink);
    font: inherit; font-size: 12px; cursor: pointer;
  }
  .pe-chip.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); font-weight: 600; }
  .pe-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .sp-entities-field > span { font-weight: 600; }

  /* A searchable checklist of entities. */
  .sp-pick { display: flex; flex-direction: column; gap: 6px; margin: 2px 0 6px; }
  .sp-pick-q {
    width: 100%; min-height: 30px; padding: 0 10px; border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-sm, 8px);
    background: var(--wa-field); color: var(--wa-ink); font: inherit; font-size: 13px;
  }
  .sp-pick-list { display: flex; flex-direction: column; max-height: 260px; overflow: auto; border: 1px solid var(--wa-line); border-radius: var(--wa-r-sm, 8px); }
  .sp-pick-row { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 8px; align-items: center; padding: 5px 8px; border-top: 1px solid var(--wa-line); cursor: pointer; }
  .sp-pick-row:first-child { border-top: 0; }
  .sp-pick-row > code { grid-column: 2; color: var(--wa-muted); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sp-pick-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
  .sp-pick-none { padding: 8px; color: var(--wa-muted); font-size: 12px; }

  /* The page's look as pictures: a titled group of buttons, each a small
     drawing with its name. A pick is the neutral raised fill and a brighter
     line, the rest a plain grey outline; the mini drawings sit on the
     watch's black and use the panel's own watch art tokens. */
  fieldset.sp-looks { gap: 10px; padding-top: 4px; }
  .sp-look { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .sp-look-title > span { position: relative; display: inline-block; font-size: 12px; color: var(--wa-muted); }
  .sp-look-title > span.changed { color: var(--wa-ink); }
  .sp-look-title button.reset-dot { top: 50%; margin-top: -2.5px; }
  .sp-pics { display: grid; grid-template-columns: repeat(var(--n, 3), minmax(0, 1fr)); gap: 6px; }
  .sp-pic {
    display: flex; flex-direction: column; align-items: stretch; justify-content: center; gap: 6px; min-width: 0;
    padding: 7px 6px 6px; border: 1px solid var(--wa-line-strong); border-radius: 9px; background: transparent;
    color: var(--wa-label); font: inherit; font-size: 11.5px; line-height: 1.2; cursor: pointer;
    transition: background-color .12s ease-out, border-color .12s ease-out;
  }
  .sp-pic:hover:not(:disabled):not(.on) { background: color-mix(in srgb, var(--wa-ink) 4%, transparent); color: var(--wa-ink); }
  .sp-pic.on { background: var(--wa-pick-bg); border-color: var(--wa-pick-line); color: var(--wa-ink); }
  .sp-pic:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .sp-pic:disabled { opacity: .45; cursor: default; }
  .sp-pic-name { text-align: center; overflow-wrap: anywhere; }
  .sp-pic-name.sub { font-size: 10.5px; color: var(--wa-muted); }
  .sp-pic.on .sp-pic-name.sub { color: var(--wa-label); }
  /* Row style: two mini rows in the style on the watch's black. */
  .sp-pic-well { display: flex; flex-direction: column; gap: 3px; padding: 5px; border-radius: 6px; background: var(--wa-art-screen); }
  .sp-pic-well > i { display: block; height: 9px; }
  .sp-pic-well.plain > i { border-radius: 3px; background: var(--wa-art-dim); }
  .sp-pic-well.pillOutline > i { border-radius: 999px; box-shadow: inset 0 0 0 1px var(--wa-faint); }
  .sp-pic-well.pillFilled > i { border-radius: 999px; background: var(--wa-art-case); }
  /* Layout: the picture beside its name. */
  .sp-pics.across .sp-pic { flex-direction: row; align-items: center; gap: 8px; padding: 6px 8px; }
  .sp-pics.across .sp-pic-name { text-align: left; }
  .sp-pic-grid { flex: none; width: 34px; display: grid; grid-template-columns: 1fr; gap: 2px; padding: 4px; border-radius: 5px; background: var(--wa-art-screen); }
  .sp-pic-grid.two { grid-template-columns: 1fr 1fr; }
  .sp-pic-grid > i { display: block; height: 5px; border-radius: 2px; background: var(--wa-art-clock); }
  /* Icon: the name with a dot on the icon's side. */
  .sp-pics.inline .sp-pic { flex-direction: row; align-items: center; gap: 6px; min-height: 32px; padding: 4px 8px; }
  .sp-pic-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
  /* Text size and font: a sample set as the watch would set it. */
  .sp-pics.type .sp-pic { align-items: center; gap: 3px; min-height: 50px; padding: 6px 4px; }
  .sp-pic-sample { line-height: 1; color: inherit; }
  /* Weight: each choice set in its own weight, the pick included. */
  .seg.wide.sp-weight button, .seg.wide.sp-weight button.on { font-weight: var(--w, 400); }

  /* The phone's add lists as a grid of buttons. */
  .sp-presets { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 6px; margin: 4px 0 8px; }
  .sp-preset {
    display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 4px;
    border: 1px solid var(--wa-line); border-radius: var(--wa-r-sm, 8px); background: var(--wa-card); color: var(--wa-ink);
    font: inherit; font-size: 12px; cursor: pointer;
  }
  .sp-preset:hover:not(:disabled) { background: var(--wa-panel); }
  .sp-preset.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); }
  .sp-preset:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .sp-preset-glyph { display: grid; place-items: center; width: 22px; height: 22px; }
  .sp-preset-glyph svg { display: block; }
  .sp-preset-label { text-align: center; line-height: 1.2; }
`;export{ln as a,pn as b,cn as c,P as d,Tt as e,un as f,gn as g,fn as h,mn as i,wn as j,bn as k,yn as l};
