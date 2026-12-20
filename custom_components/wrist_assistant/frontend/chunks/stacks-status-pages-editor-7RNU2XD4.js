import{a as Ct,b as E,c as Y,d as _t,e as X,f as Et,g as At,h as Nt}from"./stacks-chunk-VZ5APKV7.js";import{a as Xe,b as We,c as Qe,d as et,e as tt,f as it,g as st,h as J,i as nt,j as at,k as rt,l as ot}from"./stacks-chunk-DZCQJVD2.js";import{a as ht,b as ut,c as ft,d as vt}from"./stacks-chunk-DZAFXYQE.js";import{a as yt,b as wt,c as _,d as kt,e as St,f as $t,g as xt,h as Pt,i as Tt,j as Ot,k as It,l as Lt,m as Dt,n as Rt}from"./stacks-chunk-CCV7CBEJ.js";import{c as G,d as bt}from"./stacks-chunk-4R3OK3TI.js";import{a as mt,b as gt}from"./stacks-chunk-TNHXDG5O.js";import{C as j,D as Ye,E as V,F as Z}from"./stacks-chunk-7GJNBNM4.js";import{B as A,C as O,D as jt,F as Vt,G as Zt,H as ee,I as Jt,J as Gt,K as Yt,r as W,s as Q,t as Mt,u as Kt,v as Ft,w as Ut,x as Bt,y as zt,z as qt}from"./stacks-chunk-UY57NXB7.js";import{a as dt,b as pt,d as ct,i as lt}from"./stacks-chunk-POVUR35W.js";import"./stacks-chunk-GS4EBS77.js";import{B as Ge,a as B,b as Je,p as z,r as q,v as C}from"./stacks-chunk-SYYCU4VT.js";import{a as je,b as Ve}from"./stacks-chunk-6QNG7EHJ.js";import{e as Ze}from"./stacks-chunk-HDY6TCEX.js";import{f as ye,g as we}from"./stacks-chunk-ORAG5D72.js";import{h as Re,z as Ce}from"./stacks-chunk-I3UIAVRB.js";import{c as _e,e as Ee}from"./stacks-chunk-FA5IPB6W.js";import"./stacks-chunk-G46U322V.js";import{$ as T,A as Le,W as De,X as w,_ as F,ca as D,l as K,n as I,o as $,p as xe,q as Pe,t as L,w as Te,x as Oe,y as Ie}from"./stacks-chunk-WNM26MCM.js";import{c as Ae,e as Ne,f as U,g as He}from"./stacks-chunk-CPKA4TEP.js";import{e as Ke,f as Fe,h as Ue}from"./stacks-chunk-ANEK557I.js";import{Aa as ze,Ba as qe,b as Me,c as Be}from"./stacks-chunk-R32EU4BR.js";import{P as Ht}from"./stacks-chunk-PHCDMBUM.js";import{D as x,J as R,j as be}from"./stacks-chunk-G47Y7UB7.js";import"./stacks-chunk-IMASPGO6.js";import"./stacks-chunk-X35GUN2V.js";import{a as Se}from"./stacks-chunk-XEWDFLBY.js";import{b as $e}from"./stacks-chunk-KQM4WRSI.js";import"./stacks-chunk-BWVA56JR.js";import"./stacks-chunk-TXYIHL73.js";import{b as m,c as u}from"./stacks-chunk-UK2AYF3U.js";import{d as pe,f as ce,g as le,j as he,k as ue}from"./stacks-chunk-NJSQRQLT.js";import{i as ke}from"./stacks-chunk-LIAAFI5G.js";import{Bg as de,bg as oe,kh as S}from"./stacks-chunk-2VTTBTFQ.js";import{Ea as fe,Ha as ve,dc as me,ec as M,hc as ge,i as re}from"./stacks-chunk-GFPXFCFC.js";import{b as ne,f as r,i as f,l as ae}from"./stacks-chunk-LCNNL3CX.js";import{a as d}from"./stacks-chunk-DQGJDYAS.js";function ei(a){return a.name.trim()===""?"a status page":`"${a.name}"`}function N(a){if(a.length===0)return"";let v=a.map(ei);return`Another save also changed ${v.length===1?v[0]:`${v.slice(0,-1).join(", ")} and ${v[v.length-1]}`}. ${v.length===1?"That save's version was kept.":"That save's versions were kept."}`}function Xt(a){return a.ok?ge(ti(a),a.linkFailures,"status pages"):ii(a)}function ti(a){let v=a.kept??[];if(a.alreadySaved===!0){let e=v.length>0?` ${N(v)}`:"";return{kind:v.length>0?"warn":"ok",text:`Nothing left to save. The same changes were already saved somewhere else.${e}`}}return v.length>0?{kind:"warn",text:`Saved. ${N(v)}`}:a.merged?{kind:"ok",text:"Saved. Changes made somewhere else were merged in."}:void 0}function ii(a){let v=(a.message??"").trim();switch(a.code){case"conflict":return{kind:"warn",text:"Not saved. The status pages kept changing somewhere else while saving. Your edits are kept, so try Save again in a moment."};case"no_record":return{kind:"warn",text:"Not saved. Home Assistant no longer holds status pages for this watch. Your edits are kept, so save again."};case"invalid":{let e=a.problems??[];return e.length>0?{kind:"err",text:`Not saved. Something in the status pages is not right: ${e.join(" ")}`}:{kind:"err",text:`Not saved. Home Assistant refused the status pages${v===""?".":`: ${v}`}`}}case"not_for_iphone":return{kind:"err",text:`Not saved. ${me()}`};case"busy":return{kind:"warn",text:"Already saving these status pages. Wait a moment for that save to finish."};case"unavailable":return{kind:"warn",text:"Not saved. Home Assistant could not store the status pages just now. Your edits are kept, so try again in a moment."};default:return{kind:"err",text:`Not saved${v===""?".":`: ${v}`}`}}}Ht({dirty:X,unsent:Et,savesDone:At,drop:Nt});typeof window<"u"&&window.addEventListener("beforeunload",a=>{X()&&(a.preventDefault(),a.returnValue="")});var te={min:280,max:720,middleMin:320},ie={left:0,right:372},se="wrist-assistant-panel.status-pages.columns.v2",si=12,Wt=820,ni=76;function ai(a){return M(a).message}function ri(a,v){if(a.length===0)return r`${_}`;let e=`${a.length} ${a.length===1?"device":"devices"}`,s=a.every(i=>i.sync!==void 0)?a.every(i=>i.sync==="delivered")?" \xB7 synced":a.some(i=>i.sync==="waiting")?" \xB7 waiting":"":"";return r`<span class="sp-dots" aria-hidden="true">${a.slice(0,5).map(i=>r`<i style=${`background:${v(i.ownerId)??"var(--wa-muted)"}`}></i>`)}</span>${e}${s}`}function oi(a){return M(a).code}function di(a){return a instanceof HTMLElement?Fe(a.tagName,a instanceof HTMLInputElement?a.type:void 0,a.isContentEditable):!1}function pi(){let a=document.activeElement;for(;a?.shadowRoot?.activeElement;)a=a.shadowRoot.activeElement;return a===null||a===document.body||a===document.documentElement}var o=class extends ae{constructor(){super();this.owners=[];this.narrow=!1;this.iconsTick=0;this.haMenu=!1;this.barActions=f;this.phones=!1;this.libraryItem=void 0;this.previewSettled=!1;this.loading=!1;this.barDevicesOpen=!1;this.lib=new Ce(this,()=>this.hass,()=>this.linkDevices.map(e=>e.ownerId));this.deletingAll=!1;this.topMenuOpen=!1;this.pickerOpen=!1;this.pickerFind="";this.pickerBusy=!1;this.helpOn=Tt();this.zoom=Xe();this.stageFit=new Rt(this,".sp-stage-body",()=>this.stageScale);this.columns={...ie};this.hostWidth=0;this.hostHeight=0;this.ownListAsked=!1;this.topHeight=0;this.symbols=new Me(()=>this.requestUpdate());this.uiState=new Map;this.scrubSeq=0;this.reloadPending=!1;this.loadSeq=0;this.previewKind="watch";this.sideBySide=!1;this.configSummarySeq=0;this.onReconnect=()=>{let e=this.recordKey;!this.isConnected||e===void 0||(this.load(e,!0),this.readConfigSummary())};this.onScrubStart=e=>{e.stopPropagation(),this.endScrub(),this.draft?.endCoalesce(),this.scrubKey=`scrub:${++this.scrubSeq}`,window.addEventListener("pointerup",this.onScrubPointerUp,!0),window.addEventListener("pointercancel",this.onScrubPointerUp,!0)};this.onScrubEnd=e=>{e.stopPropagation(),this.endScrub()};this.onScrubPointerUp=()=>{this.endScrub()};this.onKeyDown=e=>{if(e.defaultPrevented)return;let t=e.composedPath();if(!t.includes(this)&&!pi()||this.renderRoot.querySelector("dialog[open]"))return;let s=e.metaKey||e.ctrlKey,i=e.key.toLowerCase();if(s&&!e.altKey&&i==="s"){e.preventDefault(),this.save();return}if(e.key==="Escape"&&this.pickerOpen){e.preventDefault(),this.closePicker(!0);return}if(e.key==="Escape"&&(this.barDevicesOpen||this.untickAsk!==void 0)){e.preventDefault(),this.barDevicesOpen=!1,this.untickAsk=void 0;return}if(e.key==="Escape"&&this.topMenuOpen){e.preventDefault(),this.topMenuOpen=!1;return}if(!di(t[0])){if(s&&!e.altKey&&i==="z"){e.preventDefault(),e.shiftKey?this.redo():this.undo();return}if(e.ctrlKey&&!e.metaKey&&!e.altKey&&i==="y"){e.preventDefault(),this.redo();return}if(e.key==="Escape"&&!s&&!e.altKey){let n=this.viewHost();n!==void 0&&tt(n)&&e.preventDefault()}}};this.onWindowPointerDown=e=>{if(!this.topMenuOpen&&!this.pickerOpen)return;let t=e.composedPath(),s=i=>t.some(n=>n instanceof HTMLElement&&n.classList.contains(i));this.pickerOpen&&!s("pe-pp-wrap")&&this.closePicker(!1),this.topMenuOpen&&!s("pe-top-menu")&&(this.topMenuOpen=!1)};this.addEventListener(ze,this.onScrubStart),this.addEventListener(qe,this.onScrubEnd),this.addEventListener("focusout",()=>this.draft?.endCoalesce())}get watches(){return fe(this.owners.length>0?this.owners:this.ownList??[],this.phones)}get draft(){let e=this.recordKey,t=this.record;if(e===void 0||t===void 0||t.revision<=0)return;let s=E(e);if(s!==void 0)return s;let i=K(t.document);return i===void 0?void 0:Y(e,i,t.revision).draft}get recordKey(){return this.libraryItem===void 0?void 0:W(this.libraryItem)}get saving(){return this.draft?.saving??!1}get dirty(){return this.draft?.dirty??!1}get holdReload(){return this.saving||this.scrubKey!==void 0}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.columns=Ne(se,ie,te),this.watchSize(),this.listenForReconnect(),this.openedItem!==void 0&&this.openItem(!0)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.observedTop=void 0,this.stopListeningForReconnect(),this.reloadPending=!1,this.endScrub(),this.stopDeliveries?.(),this.stopDeliveries=void 0,this.loadSeq++}willUpdate(e){this.hass&&(e.has("hass")&&this.listenForReconnect(),this.owners.length===0&&!this.ownListAsked&&(this.ownListAsked=!0,oe(this.hass).then(t=>{this.ownList=t.owners},()=>{this.ownList=[]})),this.libraryItem!==void 0&&this.followLibraryItem(this.libraryItem)),this.followSave()}updated(){let e=this.renderRoot.querySelector("dialog.pe-ask")??void 0;if(e!==this.shownDialog&&(this.shownDialog=e,e&&!e.open&&e.showModal()),this.focusAfter!==void 0){let t=this.focusAfter;this.focusAfter=void 0,this.renderRoot.querySelector(t)?.focus()}this.observeTop(),ye(this.renderRoot.querySelector(".pe-layout > .column.inspector"),this.uiState,()=>this.requestUpdate())}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(e=>{for(let t of e){if(t.target!==this){this.measureTop(t.target);continue}let s=t.contentRect;Math.abs(s.width-this.hostWidth)>=1&&(this.hostWidth=s.width),Math.abs(s.height-this.hostHeight)>=1&&(this.hostHeight=s.height)}}),this.sizeObserver.observe(this),this.observeTop())}observeTop(){let e=this.sizeObserver;if(e===void 0)return;let t=this.renderRoot?.querySelector(".pe-top")??void 0;t!==this.observedTop&&(this.observedTop!==void 0&&e.unobserve(this.observedTop),this.observedTop=t,t!==void 0&&e.observe(t))}measureTop(e){let t=e.offsetHeight;t!==this.topHeight&&(this.topHeight=t,this.style.setProperty("--pe-top-h",`${t}px`))}listenForReconnect(){let e=this.hass?.connection;e!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof e?.addEventListener!="function")&&(e.addEventListener("ready",this.onReconnect),this.readyConnection=e))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}followLibraryItem(e){let t=O(this.lib.library,e);(!Q(e,this.openedItem)||!this.previewSettled)&&(this.previewKind=jt(this.watches,e,t),this.sideBySide=Vt(this.watches,t,this.phones),this.previewSettled=t!==void 0);let s=A(this.watches,this.previewKind,[e.from,...t??[]]);if(s!==this.watchId&&(this.watchId=s),this.stopDeliveries===void 0&&this.hass!==void 0&&this.isConnected&&(this.stopDeliveries=ut(this.hass,"status_pages",()=>{this.readConfigSummary()})),!Q(e,this.openedItem)){this.openedItem=e,this.openItem(),this.readConfigSummary();return}let i=Ft(this.lib.library,e),n=this.record?.revision;i!==void 0&&n!==void 0&&i>n&&i!==this.followedRevision&&(this.followedRevision=i,this.load(W(e),!0))}async readConfigSummary(){let e=this.hass;if(e===void 0||this.libraryItem===void 0)return;let t=++this.configSummarySeq;try{let s=await de(e);t===this.configSummarySeq&&(this.configSummary=s)}catch{t===this.configSummarySeq&&(this.configSummary=void 0)}}pickPreview(e,t=!1){this.sideBySide=t,e!==this.previewKind&&(this.previewKind=e,this.watchId=A(this.watches,e,[this.libraryItem?.from,...O(this.lib.library,this.libraryItem)??[]]))}openItem(e=!1){let t=this.recordKey;t!==void 0&&(e||(this.reloadPending=!1,this.note=void 0,this.endScrub(),this.uiState.clear(),this.closeDelete(),this.followedRevision=void 0,this.renaming=void 0,this.pickerOpen=!1,this.pickerFind="",this.barDevicesOpen=!1),this.load(t,e))}followSave(){let e=this.recordKey;if(e===void 0)return;let t=E(e)?.saveDone;if(t===void 0||t===this.followedSave)return;this.followedSave=t;let s=()=>this.saveEnded(e);t.then(s,s)}saveEnded(e){this.requestUpdate(),this.isConnected&&(e===this.recordKey?(this.reloadPending=!1,this.load(e,!0)):this.flushPending())}async load(e,t=!1){let s=this.hass,i=this.libraryItem;if(!s||i===void 0)return;if(t&&this.holdReload){this.reloadPending=!0;return}let n=++this.loadSeq;t||(this.record=void 0,this.loading=!0,this.loadError=void 0);try{let c=await Mt(s,i);if(n!==this.loadSeq)return;if(t&&this.holdReload){this.reloadPending=!0;return}this.show(c),this.loadError=void 0}catch(c){if(n!==this.loadSeq)return;t||(this.loadError=Re(c))}this.loading=!1}get linkDevices(){return Se(this.owners.length>0?this.owners:this.ownList??[],this.phones)}flushPending(){let e=this.recordKey;!this.reloadPending||this.holdReload||e===void 0||(this.reloadPending=!1,this.load(e,!0))}show(e){let t=this.recordKey;this.record=e;let s=e.revision>0?K(e.document):void 0;if(t===void 0||s===void 0)return;let i=Y(t,s,e.revision);i.kept.length>0?this.note={kind:"warn",text:N(i.kept)}:i.mergedIntoEdits&&(this.note={kind:"warn",text:"The status pages changed somewhere else. Your edits are kept."}),this.requestUpdate()}edit(e,t){let s=this.draft;if(!s||this.saving)return!1;let i=s.apply(e(s.document),this.scrubKey??t);return this.requestUpdate(),i}endScrub(){window.removeEventListener("pointerup",this.onScrubPointerUp,!0),window.removeEventListener("pointercancel",this.onScrubPointerUp,!0),this.scrubKey!==void 0&&(this.scrubKey=void 0,this.draft?.endCoalesce(),this.flushPending())}memoIcons(){let e=this.icons??Ke,t=this.iconMemo;if(t!==void 0&&t.provider===e&&t.tick===this.iconsTick)return t.icons;let s=Ue(e);return this.iconMemo={provider:e,tick:this.iconsTick,icons:s},s}screen(){let e=this.phoneLayout();if(e!==void 0)return q(e);let t=this.watches.find(s=>s.owner_watch_id===this.watchId);return(R(t?.screen_size)??x).screen}phoneLayout(){if(this.previewKind!=="iphone")return;let e=this.watches.find(t=>t.owner_watch_id===this.watchId);return z(B(e?.screen_size,e?.platform))}viewHost(){let e=this.draft,t=this.hass;if(e===void 0||t===void 0)return;let s=this;return{hass:t,icons:this.memoIcons(),symbols:this.symbols,uiState:this.uiState,screen:this.screen(),scale:this.phoneLayout()===void 0?this.stageScale:this.stageScale*C,...this.phoneLayout()===void 0?{}:{phone:this.phoneLayout()},get document(){return e.document},get busy(){return s.saving},helpOn:this.helpOn,deletePage:i=>this.askDelete(i),pageParts:this.pageParts(),edit:(i,n)=>this.draft===e&&this.edit(i,n),endCoalesce:()=>e.endCoalesce(),requestUpdate:()=>this.requestUpdate()}}pageParts(){let e=this.draft===void 0?void 0:this.shownPage(),t=this.lib.library,s=this.devicesPart();return{...e===void 0?{}:{name:wt(this.nameField(e))},...s===void 0?{}:{devices:s},top:t===void 0?f:_e(this.hass,this.owners.length>0?this.owners:this.ownList??[],t,"status_pages")}}shownPage(){let e=this.draft;return e===void 0?void 0:et({uiState:this.uiState,document:e.document})}nameField(e){let t=I(e),s=this.renaming!==void 0&&w(this.renaming.pageId,t)?this.renaming.value:void 0;return{name:$(e),typed:s,label:"Status page name",placeholder:"Page name",disabled:this.saving,onInput:i=>{this.renaming={pageId:t,value:i}},onCommit:()=>this.commitRename(),onCancel:()=>{this.renaming=void 0}}}leave(){let e=this.saving?this.draft?.saveDone:void 0;if(e===void 0){this.onBack?.();return}let t=()=>this.onBack?.();e.then(t,t)}writeTypedName(){let e=this.renaming;if(e===void 0)return!1;this.renaming=void 0;let t=e.value.trim(),s=L(this.draft?.document,e.pageId);return s===void 0||t===""||t===$(s)?!1:(this.draft?.endCoalesce(),this.edit(i=>Le(i,e.pageId,t)))}commitRename(){let e=this.draft?.dirty===!1;this.writeTypedName()&&e&&this.save()}togglePicker(){if(this.pickerOpen){this.closePicker(!0);return}this.topMenuOpen=!1,this.barDevicesOpen=!1,this.pickerOpen=!0,this.pickerFind="",this.focusAfter=".pe-pp-find"}closePicker(e){this.pickerOpen&&(this.pickerOpen=!1,e&&(this.focusAfter=".pe-pp"))}openPickedPage(e){if(this.closePicker(!1),this.libraryItem!==void 0&&w(e,this.libraryItem.id)){this.focusAfter=".pe-pp";return}this.onOpenItem?.(e)}pickerMakeRefusal(){if(this.lib.store===void 0)return"The library is not read yet.";if(this.hass?.user?.is_admin!==!0)return"Only an administrator can make a status page.";if(this.pickerBusy)return"Making the status page\u2026"}async newPickedPage(){let e=this.lib.library,t=Te({schemaVersion:1,statusPages:e===void 0?[]:F(e,"status_pages").map(s=>s.item)});await this.makeLibraryPage(Oe(t,$e().toUpperCase()),"Not made")}async duplicatePage(){this.writeTypedName();let e=this.shownPage();e!==void 0&&await this.makeLibraryPage(Ie(e,`${$(e)} copy`),"Not copied")}async makeLibraryPage(e,t){let s=this.lib.store;if(s===void 0||this.pickerMakeRefusal()!==void 0)return;this.pickerBusy=!0;let i=await s.createItem("status_pages",{schemaVersion:1,statusPages:[e]});if(this.pickerBusy=!1,!i.ok){this.note={kind:"err",text:`${t}. ${i.text}`};return}this.pickerOpen=!1,this.onOpenItem?.(i.reply.id)}deviceName(e){return this.linkDevices.find(t=>w(t.ownerId,e))?.name??"the other device"}statusTickLocked(e,t){let s=this.lib.library;if(s!==void 0&&D(s,"status_pages",e).some(n=>w(n,t))&&(E(t)?.dirty??!1))return mt(this.deviceName(t))}renderBarTicks(e){let t=this.lib.library,s=this.libraryItem;if(t===void 0||e===void 0||s===void 0)return f;let i=T(t,"status_pages",s.id)?.owners??[],n=i.length,c=n===0?_:`On ${n} ${n===1?"device":"devices"}`,h=this.barDevicesOpen||this.untickAsk!==void 0,p=()=>{this.barDevicesOpen=!1,this.untickAsk=void 0};return r`<span class="pe-bar-div" aria-hidden="true"></span>
      <div class="pe-bar-devs-w">
        <button type="button" class="pe-bar-devs ${n===0?"none":""}" aria-expanded=${h?"true":"false"} aria-haspopup="true"
          title="Which devices show this status page" @click=${()=>{h?p():this.barDevicesOpen=!0}}>
          <span class="pe-bar-dots" aria-hidden="true">${i.slice(0,5).map(g=>r`<i style=${`background:${this.colorOf(g)??"var(--wa-muted)"}`}></i>`)}</span>
          ${this.stacked?r`<span class="pe-bar-n" aria-label=${c}>${n}</span>`:r`<span>${c}</span>${S("down")}`}
        </button>
        ${h?r`<div class="pe-bar-devs-back" @click=${p}></div>
          <div class="pe-bar-on pe-bar-devs-pop ${n===0?"none":""}" role="group" aria-label=${Jt("status_pages")}>
            ${this.statusTicksBody(e)}${Gt(this.lib.store?.savedStamp("status_pages",s.id))}
          </div>`:f}
      </div>`}statusTicksBody(e){let t=this.lib.library,s=this.lib.store,i=t===void 0?void 0:T(t,"status_pages",I(e));if(t===void 0||s===void 0||i===void 0)return r`<p class="sp-lib-hint">${gt("status_pages")}</p>`;let n=s.noteFor("status_pages",i.id),c=this.hass?.user?.is_admin,h=this.untickAsk,p=h!==void 0&&h.kind==="status_pages"&&w(h.itemId,i.id)?h:void 0;return ct({library:t,kind:"status_pages",itemId:i.id,devices:this.linkDevices,lead:i.owners.length===0?_:dt,saves:pt,...this.libraryItem?.from===void 0?{}:{viewing:this.libraryItem.from},colorOf:g=>this.colorOf(g),pending:s.pending,...n===void 0?{}:{note:n},...c===void 0?{}:{admin:c},locked:g=>this.statusTickLocked(i.id,g),...p===void 0?{}:{ask:{ownerId:p.ownerId,text:p.text,onRemove:()=>{this.untickNow(p)},onCancel:()=>{this.untickAsk=void 0}}}},(g,b)=>this.tickStatusPage(i,g,b))}tickStatusPage(e,t,s){let i=this.lib.store;if(i===void 0)return;this.untickAsk=void 0;let n={item:e.name,device:this.deviceName(t)};if(s){if(!Ee(this.owners.length>0?this.owners:this.ownList??[],this.lib.library,t,"status_pages"))return;G(this.hass,i,t,"status_pages",e.id,!0,n);return}bt(this.hass,i,t,"status_pages",e.id,n).then(c=>{this.untickAsk=c})}async untickNow(e){let t=this.lib.store;if(this.untickAsk=void 0,t===void 0)return;let s,i=await G(this.hass,t,e.ownerId,e.kind,e.itemId,!1,e.names,{onUndone:()=>{s!==void 0&&this.note===s&&(this.note=void 0)}});i.note!==void 0&&(s=i.note,this.note=s)}askDelete(e){L(this.draft?.document,e)===void 0||this.saving||(this.deleteAsk={pageId:e})}closeDelete(){this.renderRoot?.querySelector("dialog.sp-del-ask")?.close(),this.deleteAsk=void 0}deleteFromLibrary(){let e=this.deleteAsk,t=this.lib.store,s=this.recordKey;if(!e||t===void 0||s===void 0||this.deletingAll)return;let i=t.library,n=(i===void 0?void 0:T(i,"status_pages",e.pageId)?.name)??"the status page";this.closeDelete(),t.deleteItemLater("status_pages",e.pageId,`Deleted ${n}.`,async()=>{_t(s)}),this.onBack?.()}renderDeleteAsk(e){let t=L(this.draft?.document,e.pageId),s=this.libraryItem?.from;if(t===void 0)return f;let i=this.deletingAll,n=this.lib.library===void 0?[]:D(this.lib.library,"status_pages",e.pageId),c=this.lib.library===void 0?void 0:T(this.lib.library,"status_pages",e.pageId),h=s!==void 0&&c!==void 0&&n.length>1&&n.some(p=>w(p,s))?s:void 0;return r`<dialog class="pe-ask sp-del-ask" aria-labelledby="sp-del-title"
      @cancel=${p=>{i&&p.preventDefault()}}
      @close=${()=>{this.deletingAll||(this.deleteAsk=void 0)}}>
      <h3 id="sp-del-title">${Ut(xe(t))}</h3>
      <p>${qt(n.length,h===void 0?void 0:this.deviceName(h))}</p>
      <div class="pe-ask-foot sp-del-foot">
        <button class="pe-btn" ?disabled=${i} @click=${()=>this.closeDelete()}>Cancel</button>
        ${h===void 0||c===void 0?f:r`<button class="pe-btn pe-danger sp-del-here" ?disabled=${i||this.saving}
          title=${`Take it off ${this.deviceName(h)} only`}
          @click=${()=>{this.closeDelete(),this.tickStatusPage(c,h,!1)}}>${Bt}</button>`}
        <button class="pe-btn pe-primary pe-danger sp-del-all" ?disabled=${i||this.saving}
          @click=${()=>{this.deleteFromLibrary()}}>${i?"Deleting\u2026":n.length>1?zt:"Delete"}</button>
      </div>
    </dialog>`}undo(){this.draft?.undo()&&this.requestUpdate()}redo(){this.draft?.redo()&&this.requestUpdate()}discard(){this.saving||this.draft?.discard()&&(this.note={kind:"ok",text:"Edits discarded. Undo brings them back."},this.requestUpdate())}async save(){let e=this.hass,t=this.recordKey,s=this.libraryItem;this.endScrub(),this.writeTypedName();let i=this.draft;if(!e||t===void 0||s===void 0||!i||this.saving||!i.dirty)return;this.note=void 0;let n=Ct(i,Kt(e,this.lib.store,s));this.followedSave=i.saveDone,this.requestUpdate();let c=await n.catch(h=>({ok:!1,revision:i.revision,merged:!1,code:oi(h)??"unknown",message:ai(h)}));this.saveEnded(t),c.ok&&this.readConfigSummary(),t===this.recordKey&&(this.note=Xt(c))}render(){let e=this.draft;return r`
      <div class="pe-top">
        ${this.renderTopBar(e)}
        ${this.note?r`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:f}
      </div>
      ${this.renderBody()}
      ${this.deleteAsk?this.renderDeleteAsk(this.deleteAsk):f}
    `}get stacked(){return this.narrow||this.hostWidth>0&&this.hostWidth<=Wt}renderTopBar(e){let t=e===void 0||this.loading||this.loadError!==void 0||this.record===void 0?void 0:this.shownPage();return r`<div class="wa-bar pe-bar" role="group" aria-label="Status page editor">
      ${this.haMenu?r`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
        @click=${()=>this.onHaMenu?.()}>${S("menu")}</button>`:f}
      <button type="button" class="tb-btn tb-back pe-bar-back" title=${this.backLabel===void 0?"Back to the Status pages board":`Back to ${this.backLabel}`} @click=${()=>this.leave()}>${S("left")}<span>${this.backLabel??"All status pages"}</span></button>
      ${t===void 0?f:r`<span class="pe-bar-div" aria-hidden="true"></span>
        ${this.renderPagePicker(t)}
        ${this.renderBarTicks(t)}`}
      <span class="spacer"></span>
      <div class="pe-bar-right">
        <span class="pe-bar-div" aria-hidden="true"></span>
        ${e===void 0?f:r`${xt({canUndo:e.canUndo,canRedo:e.canRedo,onUndo:()=>this.undo(),onRedo:()=>this.redo()})}
          ${Pt({dirty:e.dirty,saving:this.saving,reach:"A save reaches every device that has this status page.",onSave:()=>{this.save()}})}`}
        ${this.renderTopMenu(e)}
        ${It(this.helpOn,()=>{this.helpOn=!this.helpOn,Ot(this.helpOn)})}
        ${this.barActions}
      </div>
    </div>`}renderPagePicker(e){let t=$(e)||"Untitled page",s=Pe(e).length,i=this.pickerOpen;return r`<div class="pe-pp-wrap">
        ${St({open:i,title:"Pick a status page to edit, or make one",label:`Switch status page. Editing ${t}`,onClick:()=>this.togglePicker()})}
        ${i?this.renderPickerPopover(e):f}
      </div>
      ${yt(this.nameField(e))}
      ${$t(`${s} ${s===1?"row":"rows"}`,"One status page for every device that has it. A save reaches all of them.")}`}renderPickerPopover(e){let s=this.libraryItem?.id??I(e),i=this.lib.library,n=i===void 0?[]:F(i,"status_pages"),c=l=>kt(l.map(y=>this.deviceName(y))),h={id:s,page:e,name:$(e)||"Untitled page",sub:c(i===void 0?[]:D(i,"status_pages",s))},p=n.map(l=>w(l.id,s)?h:{id:l.id,page:l.item,name:l.name,sub:c(l.owners)});p.includes(h)||p.unshift(h);let g=this.pickerFind.trim().toLowerCase(),b=g===""?p:p.filter(l=>l.name.toLowerCase().includes(g)),k=this.pickerMakeRefusal(),P=this.hass,H=ni/x.screen.width;return r`<div class="pe-pp-pop" role="dialog" aria-label="Switch status page">
      <div class="pe-pp-top">
        <strong>Pick a status page to edit</strong>
        <span class="pe-pp-count">${p.length} ${p.length===1?"status page":"status pages"}</span>
        <input type="search" class="pe-pp-find" placeholder="Find a status page" aria-label="Find a status page" .value=${be(this.pickerFind)}
          @input=${l=>{this.pickerFind=l.target.value}} />
      </div>
      <div class="pe-pp-grid" role="group" aria-label="Status pages">
        ${Be(b,l=>l.id.toUpperCase(),l=>{let y=w(l.id,s);return r`<button type="button" class="pe-pp-card ${y?"on":""}" data-pick-page=${l.id}
            aria-current=${y?"true":"false"} title=${y?`Editing ${l.name}`:`Open ${l.name}`}
            @click=${()=>this.openPickedPage(l.id)}>
            <span class="sp-pp-pic" aria-hidden="true">${P===void 0?f:nt({page:l.page,hass:P,icons:this.memoIcons(),screen:x.screen,scale:H})}</span>
            <span class="pe-pp-card-name">${l.name}</span>
            <span class="pe-pp-card-sub">${l.sub}</span>
            ${y?r`<span class="pe-pp-tag">Editing</span>`:f}
          </button>`})}
        <button type="button" class="pe-pp-card pe-pp-new" ?disabled=${k!==void 0}
          title=${k??"An empty status page in the library, on no device yet"} @click=${()=>{this.newPickedPage()}}>
          <span class="pe-pp-plus" aria-hidden="true">${S("plus")}</span><span class="pe-pp-card-name">New status page</span>
        </button>
      </div>
      ${b.length===0?r`<p class="pe-pp-none">No status page's name has "${this.pickerFind.trim()}" in it.</p>`:f}
      <div class="pe-pp-foot">
        <button type="button" class="pe-btn pe-pp-dup" ?disabled=${k!==void 0}
          title=${k??"A copy of this status page as it is now, in the library, on no device yet"}
          @click=${()=>{this.duplicatePage()}}>${S("duplicate")}<span>Duplicate</span></button>
        <button type="button" class="pe-link pe-pp-board" @click=${()=>{this.closePicker(!1),this.onBack?.()}}>Open the Status pages board</button>
      </div>
    </div>`}renderTopMenu(e){if(e===void 0)return f;let t=this.topMenuOpen,s=p=>()=>{this.topMenuOpen=!1,p()},i=t?this.viewHost():void 0,n=this.watches.find(p=>p.owner_watch_id===this.watchId),c=i?.phone===void 0?(R(n?.screen_size)??x).label:i.phone.model.label,h=i===void 0?[]:[...at(i),c];return r`<span class="side-menu pe-top-menu">
      <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${t?"true":"false"} aria-label="More actions" title="More"
        @click=${()=>{this.topMenuOpen=!t}}>···</button>
      ${t?r`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More actions">
        ${h.length===0?f:r`<div class="pe-menu-facts">
          ${n===void 0?f:r`<b class="pe-watch-crumb">${ve(n,this.watches)}</b>`}
          <span>${h.join(" \xB7 ")}</span>
        </div>`}
        <button class="row" role="menuitem" ?disabled=${!this.dirty||this.saving}
          title="Go back to the copy Home Assistant holds. Undo brings the edits back."
          @click=${s(()=>this.discard())}>Discard edits</button>
      </div>`:f}
    </span>`}colorOf(e){return Ve(je(this.owners.length>0?this.owners:this.ownList??[]),e)}fittedColumns(){return this.hostWidth>0&&this.hostWidth<=Wt?this.columns:{left:0,right:Ae(this.hostWidth-si,this.columns.right,te)}}renderGutter(){return r`<div class="gutter right" role="separator" aria-orientation="vertical"
      aria-label="Resize the settings column"
      title="Drag to resize. Double-click to reset."
      @pointerdown=${e=>{He(e,{side:"right",base:this.fittedColumns().right,limits:te,onWidth:t=>{this.columns={...this.columns,right:t}},onEnd:()=>U(se,this.columns)})}}
      @dblclick=${()=>{this.columns={...this.columns,right:ie.right},U(se,this.columns)}}></div>`}get stageScale(){return this.zoom??this.stageFit.fit(j(this.narrow||this.stacked))}setZoom(e){this.zoom=e,We(e)}renderStage(e){let t=e.phone!==void 0,s=t?Je(e.phone.model)?"phone":"iPhone":"watch",i=p=>Ye(t?p*C:p),n=this.stageScale,c=this.zoom===void 0,h=this.stageFit.fit(j(this.narrow||this.stacked));return r`<div class="card canvas-card lit sp-canvas" aria-label="Status page">
      <div class="stage-area sp-stage-area">
        <div class="pe-stage-top">${it(e)}</div>
        ${this.helpOn?r`<div class="under"><span class="tail">${Qe}</span></div>`:f}
        <div class="sp-stage-body">${this.renderLibraryStage(e)}</div>
        ${st(e)}
        <div class="pe-dock-area">
          <div class="stage-tools pe-dock" role="toolbar" aria-label="Stage tools">
            <span class="tb-zoom" role="group" aria-label="Zoom">
              <button class="tb icon pe-zoom-out" ?disabled=${n<=Z(n)} aria-label="Zoom out" title="Zoom out"
                @click=${()=>this.setZoom(Z(n))}>−</button>
              <span class="pe-zoom-pct" role="status" title=${`The ${s} at ${i(n)} of its own points`}>${i(n)}</span>
              <button class="tb icon pe-zoom-in" ?disabled=${n>=V(n)} aria-label="Zoom in" title="Zoom in"
                @click=${()=>this.setZoom(V(n))}>+</button>
              <button class="tb pe-fit ${c?"lit":""}" aria-pressed=${c?"true":"false"}
                title=${c?`Fitting the ${s} to the stage (${i(h)})`:`Fit the ${s} to the stage again (${i(h)})`}
                @click=${()=>this.setZoom(void 0)}>Fit</button>
            </span>
            <span class="tb-sep" aria-hidden="true"></span>
            ${Lt({kind:this.previewKind,duo:this.sideBySide,phones:this.phones,onPick:p=>this.pickPreview(p),onBoth:()=>{this.sideBySide=!0}})}
          </div>
        </div>
      </div>
    </div>`}libraryNamesOf(e){let t=this.libraryItem;if(t===void 0)return[];let s=O(this.lib.library,t)??[];return this.linkDevices.filter(i=>i.kind===e&&s.some(n=>w(n,i.ownerId))).map(i=>i.name)}renderLibraryStage(e){let t=this.previewKind,s=(l,y,Qt)=>r`<div class="lib-duo-side ${l}">
      <span class="lib-duo-l" title=${ee(l,this.libraryNamesOf(l))}>${ee(l,this.libraryNamesOf(l))}<span class="lib-duo-tag">${Qt}</span></span>
      ${y}
    </div>`,i=J(e);if(!this.sideBySide)return r`<div class="lib-duo">${s(t,i,"")}</div>`;let n=Zt(t),c=this.libraryItem,h=A(this.watches,n,[c?.from,...c===void 0?[]:O(this.lib.library,c)??[]]),p=this.watches.find(l=>l.owner_watch_id===h),g=n==="watch"?"watch":re("iphone",p?.platform==="android"?"android":null),b=n==="iphone"?z(B(p?.screen_size,p?.platform)):void 0,k=b!==void 0?q(b):(R(p?.screen_size)??x).screen,P={...e,still:!0,screen:k,scale:b===void 0?this.stageScale:this.stageScale*C},H=b===void 0?(({phone:l,...y})=>y)(P):{...P,phone:b};return r`<div class="lib-duo">
      ${s(t,i,"editing")}
      ${s(n,r`<button type="button" class="lib-duo-other" title=${`Click to edit on the ${g}`} aria-label=${`Edit on the ${g}`}
        @click=${()=>this.pickPreview(n,!0)}>${J(H)}</button>`,"preview")}
    </div>`}devicesPart(){let e=this.libraryItem;if(e===void 0)return;let t=ht(this.lib.library,"status_pages",e.id,this.linkDevices,this.configSummary);return{body:r`<div class="sp-devices">${ft({kind:"status_pages",lines:t,colorOf:i=>this.colorOf(i),busy:!1,onHide:()=>{},...this.onOpenBoard===void 0?{}:{onOpenBoard:this.onOpenBoard}})}</div>`,summary:ri(t,i=>this.colorOf(i))}}renderBody(){if(this.loading)return r`<div class="pe-empty">Loading…</div>`;if(this.loadError!==void 0){let n=this.recordKey;return r`<div class="pe-empty">
        <span>Could not read this status page: ${this.loadError}</span>
        ${n===void 0?f:r`<button class="pe-btn" @click=${()=>{this.load(n)}}>Try again</button>`}
      </div>`}if(this.record===void 0)return r`<div class="pe-empty">Loading…</div>`;if(this.draft===void 0)return r`<div class="pe-empty"><b>${De}</b></div>`;let t=this.viewHost();if(t===void 0)return r`<div class="pe-empty">Loading…</div>`;let s=this.fittedColumns(),i=this.hostHeight>0?`--pe-view-h:${this.hostHeight}px;`:"";return r`<div class="layout pe-layout ${this.stacked?"cols-1":"sp-wide"}" style=${`--wa-right:${s.right}px;${i}`}>
      <div class="column canvas">
        ${this.renderStage(t)}
      </div>
      ${this.renderGutter()}
      <div class="column inspector card">
        ${rt(t)}
      </div>
    </div>`}static{this.styles=[ke,pe,ce,le,he,ue,Ze,Ge,Dt,ne`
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
    h3 { font-size: 13px; font-weight: 650; color: var(--wa-muted); }
    code { font-family: monospace; font-size: 12px; overflow-wrap: anywhere; }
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
    /* Two columns, the stage and the inspector, one screen tall, as the page
       editor: the editor never scrolls as a whole, and the stage and the
       inspector each scroll in their own box, so every card stays on screen. */
    .layout.pe-layout { padding: 0; align-items: stretch; }
    .layout.pe-layout.sp-wide {
      grid-template-columns: minmax(0, 1fr) 8px var(--wa-right, 372px); column-gap: 0;
      flex: 1 1 0; min-height: 0; overflow: hidden;
    }
    .pe-layout.sp-wide > .column.inspector { overflow-y: auto; overscroll-behavior: contain; }
    .pe-layout.sp-wide > .column.canvas { overflow-y: auto; overflow-x: hidden; scrollbar-width: thin; overscroll-behavior: contain; }
    .pe-layout.sp-wide > .column.canvas > .card.canvas-card.sp-canvas { flex: 1 1 0; min-height: 420px; }
    .pe-layout.sp-wide .sp-canvas > .sp-stage-area { flex: 1 1 0; min-height: 0; }
    .pe-layout.sp-wide .sp-stage-body { flex: 1 1 0; min-height: 0; overflow-y: auto; scrollbar-width: thin; overscroll-behavior: contain; }
    .pe-layout.sp-wide .sp-stage-area > :not(.sp-stage-body) { flex: none; }
    .layout.pe-layout.cols-1 { flex: none; min-height: auto; overflow: visible; }
    @container (max-width: 820px) {
      .layout.pe-layout { grid-template-columns: minmax(0, 1fr); }
      .pe-layout > .gutter { display: none; }
      /* As strong as the wide rules, so a stacked inspector stops sliding over
         the stage above it (the page editor's fix). */
      .pe-layout > .column.canvas, .pe-layout > .column.inspector { grid-column: auto; position: static; max-height: none; overflow: visible; }
      .pe-layout > .column.canvas { order: 1; }
      .pe-layout > .column.inspector { order: 2; }
    }
    .column.canvas > .card.canvas-card.sp-canvas { min-height: 0; flex: none; }
    /* The lit stage's edge in Status pages' hue, Home's Status pages door. */
    .canvas-card.sp-canvas { --wa-stage-hue: var(--wa-hue-yellow); }
    .canvas-card.lit .stage-area.sp-stage-area { position: relative; padding: 14px 12px 14px; gap: 8px; }
    /* "safe": a watch wider than the stage starts at its left edge, so all
       of it can be scrolled to, instead of hanging off both sides. */
    .sp-stage-body { display: flex; justify-content: safe center; padding: 0 4px 4px; overflow-x: auto; overflow-y: hidden; }
    /* A status page's picture on a switcher card: its top, cut at the card. */
    .sp-pp-pic { position: relative; display: block; flex: none; width: 76px; height: 96px; overflow: hidden; border-radius: 12px; box-shadow: 0 0 0 1px var(--wa-line-strong); pointer-events: none; }
    .sp-stage-area > .under {
      display: flex; flex-direction: column; gap: 4px; align-self: center; max-width: 460px; text-align: center;
      font-size: 11.5px; font-weight: 400; line-height: 15px; color: var(--wa-hint, var(--wa-muted));
    }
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
    .pe-btn.pe-danger { color: var(--wa-need); align-self: flex-start; }
    dialog.pe-ask {
      width: min(460px, calc(100vw - 32px)); padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px);
      background: var(--wa-card); color: var(--wa-ink); box-shadow: var(--wa-shadow-pop);
    }
    dialog.pe-ask::backdrop { background: rgba(0, 0, 0, .45); }
    dialog.pe-ask > * + * { margin-top: 10px; }
    dialog.pe-ask h3 { font-size: 17px; text-transform: none; letter-spacing: 0; color: var(--wa-ink); overflow-wrap: anywhere; }
    dialog.pe-ask p { font-size: 14px; line-height: 1.4; }
    .pe-ask-foot { display: flex; justify-content: flex-end; gap: 8px; padding-top: 6px; }
    /* The delete question's two long answers wrap under each other. */
    .pe-ask-foot.sp-del-foot { flex-wrap: wrap; }
    :host([narrow]) { --cf-pad: 12px; }
    /* On each device, in its section. */
    .sp-devices { min-width: 0; }
    .pe-chip:disabled { opacity: .55; cursor: default; }
    .pe-bar-n { font-weight: 600; font-variant-numeric: tabular-nums; }
    /* One column (a phone): the inspector does not scroll on its own, so the
       row of section names sticks under the bar instead. */
    .pe-layout.cols-1 .ff-jump { top: calc(var(--pe-top-h, 0px) - var(--cf-pad, 16px)); }
    .pe-layout.cols-1 .sp-headed .ff-jump { top: calc(var(--pe-top-h, 0px) - var(--cf-pad, 16px) + 42px); }
    .pe-layout.cols-1 .ff { scroll-margin-top: calc(var(--pe-top-h, 0px) + 46px); }
  `,ot,lt,Yt,vt,we]}};d([m({attribute:!1})],o.prototype,"hass",2),d([m({attribute:!1})],o.prototype,"owners",2),d([m({type:Boolean,reflect:!0})],o.prototype,"narrow",2),d([m({attribute:!1})],o.prototype,"icons",2),d([m({attribute:!1})],o.prototype,"iconsTick",2),d([m({attribute:!1})],o.prototype,"haMenu",2),d([m({attribute:!1})],o.prototype,"onHaMenu",2),d([m({attribute:!1})],o.prototype,"onBack",2),d([m({attribute:!1})],o.prototype,"backLabel",2),d([m({attribute:!1})],o.prototype,"barActions",2),d([m({attribute:!1})],o.prototype,"phones",2),d([m({attribute:!1})],o.prototype,"libraryItem",2),d([m({attribute:!1})],o.prototype,"onOpenItem",2),d([m({attribute:!1})],o.prototype,"onOpenBoard",2),d([u()],o.prototype,"watchId",2),d([u()],o.prototype,"record",2),d([u()],o.prototype,"loading",2),d([u()],o.prototype,"loadError",2),d([u()],o.prototype,"note",2),d([u()],o.prototype,"untickAsk",2),d([u()],o.prototype,"barDevicesOpen",2),d([u()],o.prototype,"ownList",2),d([u()],o.prototype,"deleteAsk",2),d([u()],o.prototype,"deletingAll",2),d([u()],o.prototype,"topMenuOpen",2),d([u()],o.prototype,"renaming",2),d([u()],o.prototype,"pickerOpen",2),d([u()],o.prototype,"pickerFind",2),d([u()],o.prototype,"pickerBusy",2),d([u()],o.prototype,"helpOn",2),d([u()],o.prototype,"zoom",2),d([u()],o.prototype,"columns",2),d([u()],o.prototype,"hostWidth",2),d([u()],o.prototype,"hostHeight",2),d([u()],o.prototype,"previewKind",2),d([u()],o.prototype,"sideBySide",2),d([u()],o.prototype,"configSummary",2);customElements.get("wa-status-pages-editor")||customElements.define("wa-status-pages-editor",o);export{se as SP_COLUMNS_KEY,o as WaStatusPagesEditor,ri as devicesSummary};
