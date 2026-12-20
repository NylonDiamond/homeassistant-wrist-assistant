import{a as Et,b as _,c as G,d as At,e as Y,f as Nt,g as Ht,h as Mt}from"./stacks-chunk-VZ5APKV7.js";import{a as We,b as Qe,c as et,d as tt,e as it,f as st,g as nt,h as Z,i as rt,j as at,k as ot,l as dt}from"./stacks-chunk-RAUBW33D.js";import{a as ut,b as ft,c as vt,d as mt,e as wt,f as kt,g as St,h as $t,i as xt,j as Pt,k as Tt,l as Ot,m as It,n as Lt,o as Dt,p as Ct,q as Rt}from"./stacks-chunk-2KD5JVTX.js";import{a as _t}from"./stacks-chunk-DKMX4Y7P.js";import{c as J,d as yt}from"./stacks-chunk-XNOKQ7UM.js";import{a as gt,b as bt}from"./stacks-chunk-TNHXDG5O.js";import{C as q,D as Xe,E as j,F as V}from"./stacks-chunk-7GJNBNM4.js";import{a as Ge,b as Ye}from"./stacks-chunk-SKKK7EYN.js";import{B as E,C as O,D as Zt,F as Jt,G as Gt,H as Q,J as Yt,L as Xt,M as Wt,r as X,s as W,t as Ft,u as Ut,v as Bt,w as zt,x as qt,y as jt,z as Vt}from"./stacks-chunk-IKK25MBA.js";import{a as pt,b as lt,d as ct,i as ht}from"./stacks-chunk-IUN5SNLI.js";import"./stacks-chunk-V2L2DGHA.js";import{B as Je,a as U,b as Ze,p as B,r as z,v as R}from"./stacks-chunk-SYYCU4VT.js";import{a as qe,b as je}from"./stacks-chunk-6QNG7EHJ.js";import{e as Ve}from"./stacks-chunk-HDY6TCEX.js";import{h as De,z as Ce}from"./stacks-chunk-5RI23C2Q.js";import{c as Re,e as _e}from"./stacks-chunk-G3F7JPCL.js";import"./stacks-chunk-G46U322V.js";import{$ as T,A as Ie,W as Le,X as w,_ as K,ca as D,l as M,n as I,o as $,p as $e,q as xe,t as L,w as Pe,x as Te,y as Oe}from"./stacks-chunk-WNM26MCM.js";import{c as Ee,e as Ae,f as F,g as Ne}from"./stacks-chunk-CPKA4TEP.js";import{e as Me,f as Ke,h as Fe}from"./stacks-chunk-ANEK557I.js";import{Aa as Be,Ba as ze,b as He,c as Ue}from"./stacks-chunk-IVK2MF62.js";import{P as Kt}from"./stacks-chunk-AXVLUEVK.js";import{D as x,J as C,j as ye}from"./stacks-chunk-NT7H7GQF.js";import"./stacks-chunk-ALBQDM4M.js";import"./stacks-chunk-X35GUN2V.js";import{a as ke}from"./stacks-chunk-XEWDFLBY.js";import{b as Se}from"./stacks-chunk-KQM4WRSI.js";import"./stacks-chunk-BWVA56JR.js";import"./stacks-chunk-AUN2L7T7.js";import{b as m,c as f}from"./stacks-chunk-UK2AYF3U.js";import{i as we}from"./stacks-chunk-LIAAFI5G.js";import{Bg as oe,bg as ae,kh as S,oh as pe,qh as le,rh as ce,uh as he,vh as ue,wh as fe}from"./stacks-chunk-3L7W6FJA.js";import{Ea as ve,Ha as me,dc as ge,ec as H,hc as be,i as re,p as de}from"./stacks-chunk-GFPXFCFC.js";import{b as se,f as d,i as u,l as ne}from"./stacks-chunk-LCNNL3CX.js";import{a as o}from"./stacks-chunk-DQGJDYAS.js";function ii(r){return r.name.trim()===""?"a status page":`"${r.name}"`}function A(r){if(r.length===0)return"";let v=r.map(ii);return`Another save also changed ${v.length===1?v[0]:`${v.slice(0,-1).join(", ")} and ${v[v.length-1]}`}. ${v.length===1?"That save's version was kept.":"That save's versions were kept."}`}function Qt(r){return r.ok?be(si(r),r.linkFailures,"status pages"):ni(r)}function si(r){let v=r.kept??[];if(r.alreadySaved===!0){let e=v.length>0?` ${A(v)}`:"";return{kind:v.length>0?"warn":"ok",text:`Nothing left to save. The same changes were already saved somewhere else.${e}`}}return v.length>0?{kind:"warn",text:`Saved. ${A(v)}`}:r.merged?{kind:"ok",text:"Saved. Changes made somewhere else were merged in."}:void 0}function ni(r){let v=(r.message??"").trim();switch(r.code){case"conflict":return{kind:"warn",text:"Not saved. The status pages kept changing somewhere else while saving. Your edits are kept, so try Save again in a moment."};case"no_record":return{kind:"warn",text:"Not saved. Home Assistant no longer holds status pages for this watch. Your edits are kept, so save again."};case"invalid":{let e=r.problems??[];return e.length>0?{kind:"err",text:`Not saved. Something in the status pages is not right: ${e.join(" ")}`}:{kind:"err",text:`Not saved. Home Assistant refused the status pages${v===""?".":`: ${v}`}`}}case"not_for_iphone":return{kind:"err",text:`Not saved. ${ge()}`};case"busy":return{kind:"warn",text:"Already saving these status pages. Wait a moment for that save to finish."};case"unavailable":return{kind:"warn",text:"Not saved. Home Assistant could not store the status pages just now. Your edits are kept, so try again in a moment."};default:return{kind:"err",text:`Not saved${v===""?".":`: ${v}`}`}}}Kt({dirty:Y,unsent:Nt,savesDone:Ht,drop:Mt});typeof window<"u"&&window.addEventListener("beforeunload",r=>{Y()&&(r.preventDefault(),r.returnValue="")});var ee={min:280,max:720,middleMin:320},te={left:0,right:372},ie="wrist-assistant-panel.status-pages.columns.v2",ri=12,ei=820,ai=76;function oi(r){return H(r).message}function di(r){return H(r).code}function pi(r){return r instanceof HTMLElement?Ke(r.tagName,r instanceof HTMLInputElement?r.type:void 0,r.isContentEditable):!1}function li(){let r=document.activeElement;for(;r?.shadowRoot?.activeElement;)r=r.shadowRoot.activeElement;return r===null||r===document.body||r===document.documentElement}var a=class extends ne{constructor(){super();this.owners=[];this.narrow=!1;this.iconsTick=0;this.haMenu=!1;this.barActions=u;this.phones=!1;this.libraryItem=void 0;this.previewSettled=!1;this.loading=!1;this.lib=new Ce(this,()=>this.hass,()=>this.linkDevices.map(e=>e.ownerId));this.deletingAll=!1;this.topMenuOpen=!1;this.pickerOpen=!1;this.pickerFind="";this.pickerBusy=!1;this.helpOn=It();this.zoom=We();this.stageFit=new _t(this,".sp-stage-body",()=>this.stageScale);this.columns={...te};this.hostWidth=0;this.hostHeight=0;this.ownListAsked=!1;this.topHeight=0;this.symbols=new He(()=>this.requestUpdate());this.uiState=new Map;this.scrubSeq=0;this.reloadPending=!1;this.loadSeq=0;this.previewKind="watch";this.sideBySide=!1;this.configSummarySeq=0;this.onReconnect=()=>{let e=this.recordKey;!this.isConnected||e===void 0||(this.load(e,!0),this.readConfigSummary())};this.onScrubStart=e=>{e.stopPropagation(),this.endScrub(),this.draft?.endCoalesce(),this.scrubKey=`scrub:${++this.scrubSeq}`,window.addEventListener("pointerup",this.onScrubPointerUp,!0),window.addEventListener("pointercancel",this.onScrubPointerUp,!0)};this.onScrubEnd=e=>{e.stopPropagation(),this.endScrub()};this.onScrubPointerUp=()=>{this.endScrub()};this.onKeyDown=e=>{if(e.defaultPrevented)return;let t=e.composedPath();if(!t.includes(this)&&!li()||this.renderRoot.querySelector("dialog[open]"))return;let i=e.metaKey||e.ctrlKey,s=e.key.toLowerCase();if(i&&!e.altKey&&s==="s"){e.preventDefault(),this.save();return}if(e.key==="Escape"&&this.pickerOpen){e.preventDefault(),this.closePicker(!0);return}if(e.key==="Escape"&&this.topMenuOpen){e.preventDefault(),this.topMenuOpen=!1;return}if(!pi(t[0])){if(i&&!e.altKey&&s==="z"){e.preventDefault(),e.shiftKey?this.redo():this.undo();return}if(e.ctrlKey&&!e.metaKey&&!e.altKey&&s==="y"){e.preventDefault(),this.redo();return}if(e.key==="Escape"&&!i&&!e.altKey){let n=this.viewHost();n!==void 0&&it(n)&&e.preventDefault()}}};this.onWindowPointerDown=e=>{if(!this.topMenuOpen&&!this.pickerOpen)return;let t=e.composedPath(),i=s=>t.some(n=>n instanceof HTMLElement&&n.classList.contains(s));this.pickerOpen&&!i("pe-pp-wrap")&&this.closePicker(!1),this.topMenuOpen&&!i("pe-top-menu")&&(this.topMenuOpen=!1)};this.addEventListener(Be,this.onScrubStart),this.addEventListener(ze,this.onScrubEnd),this.addEventListener("focusout",()=>this.draft?.endCoalesce())}get watches(){return ve(this.owners.length>0?this.owners:this.ownList??[],this.phones)}get draft(){let e=this.recordKey,t=this.record;if(e===void 0||t===void 0||t.revision<=0)return;let i=_(e);if(i!==void 0)return i;let s=M(t.document);return s===void 0?void 0:G(e,s,t.revision).draft}get recordKey(){return this.libraryItem===void 0?void 0:X(this.libraryItem)}get saving(){return this.draft?.saving??!1}get dirty(){return this.draft?.dirty??!1}get holdReload(){return this.saving||this.scrubKey!==void 0}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.columns=Ae(ie,te,ee),this.watchSize(),this.listenForReconnect(),this.openedItem!==void 0&&this.openItem(!0)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.observedTop=void 0,this.stopListeningForReconnect(),this.reloadPending=!1,this.endScrub(),this.stopDeliveries?.(),this.stopDeliveries=void 0,this.loadSeq++}willUpdate(e){this.hass&&(e.has("hass")&&this.listenForReconnect(),this.owners.length===0&&!this.ownListAsked&&(this.ownListAsked=!0,ae(this.hass).then(t=>{this.ownList=t.owners},()=>{this.ownList=[]})),this.libraryItem!==void 0&&this.followLibraryItem(this.libraryItem)),this.followSave()}updated(){let e=this.renderRoot.querySelector("dialog.pe-ask")??void 0;if(e!==this.shownDialog&&(this.shownDialog=e,e&&!e.open&&e.showModal()),this.focusAfter!==void 0){let t=this.focusAfter;this.focusAfter=void 0,this.renderRoot.querySelector(t)?.focus()}this.observeTop()}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(e=>{for(let t of e){if(t.target!==this){this.measureTop(t.target);continue}let i=t.contentRect;Math.abs(i.width-this.hostWidth)>=1&&(this.hostWidth=i.width),Math.abs(i.height-this.hostHeight)>=1&&(this.hostHeight=i.height)}}),this.sizeObserver.observe(this),this.observeTop())}observeTop(){let e=this.sizeObserver;if(e===void 0)return;let t=this.renderRoot?.querySelector(".pe-top")??void 0;t!==this.observedTop&&(this.observedTop!==void 0&&e.unobserve(this.observedTop),this.observedTop=t,t!==void 0&&e.observe(t))}measureTop(e){let t=e.offsetHeight;t!==this.topHeight&&(this.topHeight=t,this.style.setProperty("--pe-top-h",`${t}px`))}listenForReconnect(){let e=this.hass?.connection;e!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof e?.addEventListener!="function")&&(e.addEventListener("ready",this.onReconnect),this.readyConnection=e))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}followLibraryItem(e){let t=O(this.lib.library,e);(!W(e,this.openedItem)||!this.previewSettled)&&(this.previewKind=Zt(this.watches,e,t),this.sideBySide=Jt(this.watches,t,this.phones),this.previewSettled=t!==void 0);let i=E(this.watches,this.previewKind,[e.from,...t??[]]);if(i!==this.watchId&&(this.watchId=i),this.stopDeliveries===void 0&&this.hass!==void 0&&this.isConnected&&(this.stopDeliveries=ft(this.hass,"status_pages",()=>{this.readConfigSummary()})),!W(e,this.openedItem)){this.openedItem=e,this.openItem(),this.readConfigSummary();return}let s=Bt(this.lib.library,e),n=this.record?.revision;s!==void 0&&n!==void 0&&s>n&&s!==this.followedRevision&&(this.followedRevision=s,this.load(X(e),!0))}async readConfigSummary(){let e=this.hass;if(e===void 0||this.libraryItem===void 0)return;let t=++this.configSummarySeq;try{let i=await oe(e);t===this.configSummarySeq&&(this.configSummary=i)}catch{t===this.configSummarySeq&&(this.configSummary=void 0)}}pickPreview(e,t=!1){this.sideBySide=t,e!==this.previewKind&&(this.previewKind=e,this.watchId=E(this.watches,e,[this.libraryItem?.from,...O(this.lib.library,this.libraryItem)??[]]))}openItem(e=!1){let t=this.recordKey;t!==void 0&&(e||(this.reloadPending=!1,this.note=void 0,this.endScrub(),this.uiState.clear(),this.closeDelete(),this.followedRevision=void 0,this.renaming=void 0,this.pickerOpen=!1,this.pickerFind=""),this.load(t,e))}followSave(){let e=this.recordKey;if(e===void 0)return;let t=_(e)?.saveDone;if(t===void 0||t===this.followedSave)return;this.followedSave=t;let i=()=>this.saveEnded(e);t.then(i,i)}saveEnded(e){this.requestUpdate(),this.isConnected&&(e===this.recordKey?(this.reloadPending=!1,this.load(e,!0)):this.flushPending())}async load(e,t=!1){let i=this.hass,s=this.libraryItem;if(!i||s===void 0)return;if(t&&this.holdReload){this.reloadPending=!0;return}let n=++this.loadSeq;t||(this.record=void 0,this.loading=!0,this.loadError=void 0);try{let l=await Ft(i,s);if(n!==this.loadSeq)return;if(t&&this.holdReload){this.reloadPending=!0;return}this.show(l),this.loadError=void 0}catch(l){if(n!==this.loadSeq)return;t||(this.loadError=De(l))}this.loading=!1}get linkDevices(){return ke(this.owners.length>0?this.owners:this.ownList??[],this.phones)}flushPending(){let e=this.recordKey;!this.reloadPending||this.holdReload||e===void 0||(this.reloadPending=!1,this.load(e,!0))}show(e){let t=this.recordKey;this.record=e;let i=e.revision>0?M(e.document):void 0;if(t===void 0||i===void 0)return;let s=G(t,i,e.revision);s.kept.length>0?this.note={kind:"warn",text:A(s.kept)}:s.mergedIntoEdits&&(this.note={kind:"warn",text:"The status pages changed somewhere else. Your edits are kept."}),this.requestUpdate()}edit(e,t){let i=this.draft;if(!i||this.saving)return!1;let s=i.apply(e(i.document),this.scrubKey??t);return this.requestUpdate(),s}endScrub(){window.removeEventListener("pointerup",this.onScrubPointerUp,!0),window.removeEventListener("pointercancel",this.onScrubPointerUp,!0),this.scrubKey!==void 0&&(this.scrubKey=void 0,this.draft?.endCoalesce(),this.flushPending())}memoIcons(){let e=this.icons??Me,t=this.iconMemo;if(t!==void 0&&t.provider===e&&t.tick===this.iconsTick)return t.icons;let i=Fe(e);return this.iconMemo={provider:e,tick:this.iconsTick,icons:i},i}screen(){let e=this.phoneLayout();if(e!==void 0)return z(e);let t=this.watches.find(i=>i.owner_watch_id===this.watchId);return(C(t?.screen_size)??x).screen}phoneLayout(){if(this.previewKind!=="iphone")return;let e=this.watches.find(t=>t.owner_watch_id===this.watchId);return B(U(e?.screen_size,e?.platform))}viewHost(){let e=this.draft,t=this.hass;if(e===void 0||t===void 0)return;let i=this;return{hass:t,icons:this.memoIcons(),symbols:this.symbols,uiState:this.uiState,screen:this.screen(),scale:this.phoneLayout()===void 0?this.stageScale:this.stageScale*R,...this.phoneLayout()===void 0?{}:{phone:this.phoneLayout()},get document(){return e.document},get busy(){return i.saving},helpOn:this.helpOn,deletePage:s=>this.askDelete(s),pageHead:this.renderPageHead(),edit:(s,n)=>this.draft===e&&this.edit(s,n),endCoalesce:()=>e.endCoalesce(),requestUpdate:()=>this.requestUpdate()}}renderPageHead(){let e=this.draft===void 0?void 0:this.shownPage(),t=this.lib.library;return d`${e===void 0?u:kt(this.nameField(e))}${this.renderDevicesCard()}
      ${t===void 0?u:Re(this.hass,this.owners.length>0?this.owners:this.ownList??[],t,"status_pages")}`}shownPage(){let e=this.draft;return e===void 0?void 0:tt({uiState:this.uiState,document:e.document})}nameField(e){let t=I(e),i=this.renaming!==void 0&&w(this.renaming.pageId,t)?this.renaming.value:void 0;return{name:$(e),typed:i,label:"Status page name",placeholder:"Page name",disabled:this.saving,onInput:s=>{this.renaming={pageId:t,value:s}},onCommit:()=>this.commitRename(),onCancel:()=>{this.renaming=void 0}}}leave(){let e=this.saving?this.draft?.saveDone:void 0;if(e===void 0){this.onBack?.();return}let t=()=>this.onBack?.();e.then(t,t)}writeTypedName(){let e=this.renaming;if(e===void 0)return!1;this.renaming=void 0;let t=e.value.trim(),i=L(this.draft?.document,e.pageId);return i===void 0||t===""||t===$(i)?!1:(this.draft?.endCoalesce(),this.edit(s=>Ie(s,e.pageId,t)))}commitRename(){let e=this.draft?.dirty===!1;this.writeTypedName()&&e&&this.save()}togglePicker(){if(this.pickerOpen){this.closePicker(!0);return}this.topMenuOpen=!1,this.pickerOpen=!0,this.pickerFind="",this.focusAfter=".pe-pp-find"}closePicker(e){this.pickerOpen&&(this.pickerOpen=!1,e&&(this.focusAfter=".pe-pp"))}openPickedPage(e){if(this.closePicker(!1),this.libraryItem!==void 0&&w(e,this.libraryItem.id)){this.focusAfter=".pe-pp";return}this.onOpenItem?.(e)}pickerMakeRefusal(){if(this.lib.store===void 0)return"The library is not read yet.";if(this.hass?.user?.is_admin!==!0)return"Only an administrator can make a status page.";if(this.pickerBusy)return"Making the status page\u2026"}async newPickedPage(){let e=this.lib.library,t=Pe({schemaVersion:1,statusPages:e===void 0?[]:K(e,"status_pages").map(i=>i.item)});await this.makeLibraryPage(Te(t,Se().toUpperCase()),"Not made")}async duplicatePage(){this.writeTypedName();let e=this.shownPage();e!==void 0&&await this.makeLibraryPage(Oe(e,`${$(e)} copy`),"Not copied")}async makeLibraryPage(e,t){let i=this.lib.store;if(i===void 0||this.pickerMakeRefusal()!==void 0)return;this.pickerBusy=!0;let s=await i.createItem("status_pages",{schemaVersion:1,statusPages:[e]});if(this.pickerBusy=!1,!s.ok){this.note={kind:"err",text:`${t}. ${s.text}`};return}this.pickerOpen=!1,this.onOpenItem?.(s.reply.id)}deviceName(e){return this.linkDevices.find(t=>w(t.ownerId,e))?.name??"the other device"}statusTickLocked(e,t){let i=this.lib.library;if(i!==void 0&&D(i,"status_pages",e).some(n=>w(n,t))&&(_(t)?.dirty??!1))return gt(this.deviceName(t))}renderBarTicks(e){let t=this.lib.library,i=this.libraryItem;if(t===void 0||e===void 0||i===void 0)return u;let s=T(t,"status_pages",i.id)?.owners.length??0;return d`<span class="pe-bar-div" aria-hidden="true"></span>
      <div class="pe-bar-on ${s===0?"none":""}" role="group" aria-label=${Yt("status_pages")}>
        ${this.statusTicksBody(e)}${Xt(this.lib.store?.savedStamp("status_pages",i.id))}
      </div>`}statusTicksBody(e){let t=this.lib.library,i=this.lib.store,s=t===void 0?void 0:T(t,"status_pages",I(e));if(t===void 0||i===void 0||s===void 0)return d`<p class="sp-lib-hint">${bt("status_pages")}</p>`;let n=i.noteFor("status_pages",s.id),l=this.hass?.user?.is_admin,h=this.untickAsk,c=h!==void 0&&h.kind==="status_pages"&&w(h.itemId,s.id)?h:void 0;return ct({library:t,kind:"status_pages",itemId:s.id,devices:this.linkDevices,lead:s.owners.length===0?St:pt,saves:lt,...this.libraryItem?.from===void 0?{}:{viewing:this.libraryItem.from},colorOf:g=>this.colorOf(g),pending:i.pending,...n===void 0?{}:{note:n},...l===void 0?{}:{admin:l},locked:g=>this.statusTickLocked(s.id,g),...c===void 0?{}:{ask:{ownerId:c.ownerId,text:c.text,onRemove:()=>{this.untickNow(c)},onCancel:()=>{this.untickAsk=void 0}}}},(g,b)=>this.tickStatusPage(s,g,b))}tickStatusPage(e,t,i){let s=this.lib.store;if(s===void 0)return;this.untickAsk=void 0;let n={item:e.name,device:this.deviceName(t)};if(i){if(!_e(this.owners.length>0?this.owners:this.ownList??[],this.lib.library,t,"status_pages"))return;J(this.hass,s,t,"status_pages",e.id,!0,n);return}yt(this.hass,s,t,"status_pages",e.id,n).then(l=>{this.untickAsk=l})}async untickNow(e){let t=this.lib.store;if(this.untickAsk=void 0,t===void 0)return;let i,s=await J(this.hass,t,e.ownerId,e.kind,e.itemId,!1,e.names,{onUndone:()=>{i!==void 0&&this.note===i&&(this.note=void 0)}});s.note!==void 0&&(i=s.note,this.note=i)}askDelete(e){L(this.draft?.document,e)===void 0||this.saving||(this.deleteAsk={pageId:e})}closeDelete(){this.renderRoot?.querySelector("dialog.sp-del-ask")?.close(),this.deleteAsk=void 0}deleteFromLibrary(){let e=this.deleteAsk,t=this.lib.store,i=this.recordKey;if(!e||t===void 0||i===void 0||this.deletingAll)return;let s=t.library,n=(s===void 0?void 0:T(s,"status_pages",e.pageId)?.name)??"the status page";this.closeDelete(),t.deleteItemLater("status_pages",e.pageId,`Deleted ${n}.`,async()=>{At(i)}),this.onBack?.()}renderDeleteAsk(e){let t=L(this.draft?.document,e.pageId),i=this.libraryItem?.from;if(t===void 0)return u;let s=this.deletingAll,n=this.lib.library===void 0?[]:D(this.lib.library,"status_pages",e.pageId),l=this.lib.library===void 0?void 0:T(this.lib.library,"status_pages",e.pageId),h=i!==void 0&&l!==void 0&&n.length>1&&n.some(c=>w(c,i))?i:void 0;return d`<dialog class="pe-ask sp-del-ask" aria-labelledby="sp-del-title"
      @cancel=${c=>{s&&c.preventDefault()}}
      @close=${()=>{this.deletingAll||(this.deleteAsk=void 0)}}>
      <h3 id="sp-del-title">${zt($e(t))}</h3>
      <p>${Vt(n.length,h===void 0?void 0:this.deviceName(h))}</p>
      <div class="pe-ask-foot sp-del-foot">
        <button class="pe-btn" ?disabled=${s} @click=${()=>this.closeDelete()}>Cancel</button>
        ${h===void 0||l===void 0?u:d`<button class="pe-btn pe-danger sp-del-here" ?disabled=${s||this.saving}
          title=${`Take it off ${this.deviceName(h)} only`}
          @click=${()=>{this.closeDelete(),this.tickStatusPage(l,h,!1)}}>${qt}</button>`}
        <button class="pe-btn pe-primary pe-danger sp-del-all" ?disabled=${s||this.saving}
          @click=${()=>{this.deleteFromLibrary()}}>${s?"Deleting\u2026":n.length>1?jt:"Delete"}</button>
      </div>
    </dialog>`}undo(){this.draft?.undo()&&this.requestUpdate()}redo(){this.draft?.redo()&&this.requestUpdate()}discard(){this.saving||this.draft?.discard()&&(this.note={kind:"ok",text:"Edits discarded. Undo brings them back."},this.requestUpdate())}async save(){let e=this.hass,t=this.recordKey,i=this.libraryItem;this.endScrub(),this.writeTypedName();let s=this.draft;if(!e||t===void 0||i===void 0||!s||this.saving||!s.dirty)return;this.note=void 0;let n=Et(s,Ut(e,this.lib.store,i));this.followedSave=s.saveDone,this.requestUpdate();let l=await n.catch(h=>({ok:!1,revision:s.revision,merged:!1,code:di(h)??"unknown",message:oi(h)}));this.saveEnded(t),l.ok&&this.readConfigSummary(),t===this.recordKey&&(this.note=Qt(l))}render(){let e=this.draft;return d`
      <div class="pe-top">
        ${this.renderTopBar(e)}
        ${this.note?d`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:u}
      </div>
      ${this.renderBody()}
      ${this.deleteAsk?this.renderDeleteAsk(this.deleteAsk):u}
    `}get stacked(){return this.narrow||this.hostWidth>0&&this.hostWidth<=ei}renderTopBar(e){let t=e===void 0||this.loading||this.loadError!==void 0||this.record===void 0?void 0:this.shownPage();return d`<div class="wa-bar pe-bar" role="group" aria-label="Status page editor">
      ${this.haMenu?d`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
        @click=${()=>this.onHaMenu?.()}>${S("menu")}</button>`:u}
      <button type="button" class="tb-btn tb-back pe-bar-back" title=${this.backLabel===void 0?"Back to the Status pages board":`Back to ${this.backLabel}`} @click=${()=>this.leave()}>${S("left")}<span>${this.backLabel??"All status pages"}</span></button>
      ${t===void 0?u:d`<span class="pe-bar-div" aria-hidden="true"></span>
        ${this.renderPagePicker(t)}
        ${this.renderBarTicks(t)}`}
      <span class="spacer"></span>
      <div class="pe-bar-right">
        <span class="pe-bar-div" aria-hidden="true"></span>
        ${e===void 0?u:d`${Tt({canUndo:e.canUndo,canRedo:e.canRedo,onUndo:()=>this.undo(),onRedo:()=>this.redo()})}
          ${Ot({dirty:e.dirty,saving:this.saving,reach:"A save reaches every device that has this status page.",onSave:()=>{this.save()}})}`}
        ${this.renderTopMenu(e)}
        ${Dt(this.helpOn,()=>{this.helpOn=!this.helpOn,Lt(this.helpOn)})}
        ${this.barActions}
      </div>
    </div>`}renderPagePicker(e){let t=$(e)||"Untitled page",i=xe(e).length,s=this.pickerOpen;return d`<div class="pe-pp-wrap">
        ${xt({open:s,title:"Pick a status page to edit, or make one",label:`Switch status page. Editing ${t}`,onClick:()=>this.togglePicker()})}
        ${s?this.renderPickerPopover(e):u}
      </div>
      ${wt(this.nameField(e))}
      ${Pt(`${i} ${i===1?"row":"rows"}`,"One status page for every device that has it. A save reaches all of them.")}`}renderPickerPopover(e){let i=this.libraryItem?.id??I(e),s=this.lib.library,n=s===void 0?[]:K(s,"status_pages"),l=p=>$t(p.map(y=>this.deviceName(y))),h={id:i,page:e,name:$(e)||"Untitled page",sub:l(s===void 0?[]:D(s,"status_pages",i))},c=n.map(p=>w(p.id,i)?h:{id:p.id,page:p.item,name:p.name,sub:l(p.owners)});c.includes(h)||c.unshift(h);let g=this.pickerFind.trim().toLowerCase(),b=g===""?c:c.filter(p=>p.name.toLowerCase().includes(g)),k=this.pickerMakeRefusal(),P=this.hass,N=ai/x.screen.width;return d`<div class="pe-pp-pop" role="dialog" aria-label="Switch status page">
      <div class="pe-pp-top">
        <strong>Pick a status page to edit</strong>
        <span class="pe-pp-count">${c.length} ${c.length===1?"status page":"status pages"}</span>
        <input type="search" class="pe-pp-find" placeholder="Find a status page" aria-label="Find a status page" .value=${ye(this.pickerFind)}
          @input=${p=>{this.pickerFind=p.target.value}} />
      </div>
      <div class="pe-pp-grid" role="group" aria-label="Status pages">
        ${Ue(b,p=>p.id.toUpperCase(),p=>{let y=w(p.id,i);return d`<button type="button" class="pe-pp-card ${y?"on":""}" data-pick-page=${p.id}
            aria-current=${y?"true":"false"} title=${y?`Editing ${p.name}`:`Open ${p.name}`}
            @click=${()=>this.openPickedPage(p.id)}>
            <span class="sp-pp-pic" aria-hidden="true">${P===void 0?u:rt({page:p.page,hass:P,icons:this.memoIcons(),screen:x.screen,scale:N})}</span>
            <span class="pe-pp-card-name">${p.name}</span>
            <span class="pe-pp-card-sub">${p.sub}</span>
            ${y?d`<span class="pe-pp-tag">Editing</span>`:u}
          </button>`})}
        <button type="button" class="pe-pp-card pe-pp-new" ?disabled=${k!==void 0}
          title=${k??"An empty status page in the library, on no device yet"} @click=${()=>{this.newPickedPage()}}>
          <span class="pe-pp-plus" aria-hidden="true">${S("plus")}</span><span class="pe-pp-card-name">New status page</span>
        </button>
      </div>
      ${b.length===0?d`<p class="pe-pp-none">No status page's name has "${this.pickerFind.trim()}" in it.</p>`:u}
      <div class="pe-pp-foot">
        <button type="button" class="pe-btn pe-pp-dup" ?disabled=${k!==void 0}
          title=${k??"A copy of this status page as it is now, in the library, on no device yet"}
          @click=${()=>{this.duplicatePage()}}>${S("duplicate")}<span>Duplicate</span></button>
        <button type="button" class="pe-link pe-pp-board" @click=${()=>{this.closePicker(!1),this.onBack?.()}}>Open the Status pages board</button>
      </div>
    </div>`}renderTopMenu(e){if(e===void 0)return u;let t=this.topMenuOpen,i=c=>()=>{this.topMenuOpen=!1,c()},s=t?this.viewHost():void 0,n=this.watches.find(c=>c.owner_watch_id===this.watchId),l=s?.phone===void 0?(C(n?.screen_size)??x).label:s.phone.model.label,h=s===void 0?[]:[...at(s),l];return d`<span class="side-menu pe-top-menu">
      <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${t?"true":"false"} aria-label="More actions" title="More"
        @click=${()=>{this.topMenuOpen=!t}}>···</button>
      ${t?d`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More actions">
        ${h.length===0?u:d`<div class="pe-menu-facts">
          ${n===void 0?u:d`<b class="pe-watch-crumb">${me(n,this.watches)}</b>`}
          <span>${h.join(" \xB7 ")}</span>
        </div>`}
        <button class="row" role="menuitem" ?disabled=${!this.dirty||this.saving}
          title="Go back to the copy Home Assistant holds. Undo brings the edits back."
          @click=${i(()=>this.discard())}>Discard edits</button>
      </div>`:u}
    </span>`}colorOf(e){return je(qe(this.owners.length>0?this.owners:this.ownList??[]),e)}fittedColumns(){return this.hostWidth>0&&this.hostWidth<=ei?this.columns:{left:0,right:Ee(this.hostWidth-ri,this.columns.right,ee)}}renderGutter(){return d`<div class="gutter right" role="separator" aria-orientation="vertical"
      aria-label="Resize the settings column"
      title="Drag to resize. Double-click to reset."
      @pointerdown=${e=>{Ne(e,{side:"right",base:this.fittedColumns().right,limits:ee,onWidth:t=>{this.columns={...this.columns,right:t}},onEnd:()=>F(ie,this.columns)})}}
      @dblclick=${()=>{this.columns={...this.columns,right:te.right},F(ie,this.columns)}}></div>`}get stageScale(){return this.zoom??this.stageFit.fit(q(this.narrow||this.stacked))}setZoom(e){this.zoom=e,Qe(e)}renderStage(e){let t=e.phone!==void 0,i=t?Ze(e.phone.model)?"phone":"iPhone":"watch",s=c=>Xe(t?c*R:c),n=this.stageScale,l=this.zoom===void 0,h=this.stageFit.fit(q(this.narrow||this.stacked));return d`<div class="card canvas-card lit sp-canvas" aria-label="Status page">
      <div class="stage-area sp-stage-area">
        <div class="pe-stage-top">${st(e)}</div>
        ${this.helpOn?d`<div class="under"><span class="tail">${et}</span></div>`:u}
        <div class="sp-stage-body">${this.renderLibraryStage(e)}</div>
        ${nt(e)}
        <div class="pe-dock-area">
          <div class="stage-tools pe-dock" role="toolbar" aria-label="Stage tools">
            <span class="tb-zoom" role="group" aria-label="Zoom">
              <button class="tb icon pe-zoom-out" ?disabled=${n<=V(n)} aria-label="Zoom out" title="Zoom out"
                @click=${()=>this.setZoom(V(n))}>−</button>
              <span class="pe-zoom-pct" role="status" title=${`The ${i} at ${s(n)} of its own points`}>${s(n)}</span>
              <button class="tb icon pe-zoom-in" ?disabled=${n>=j(n)} aria-label="Zoom in" title="Zoom in"
                @click=${()=>this.setZoom(j(n))}>+</button>
              <button class="tb pe-fit ${l?"lit":""}" aria-pressed=${l?"true":"false"}
                title=${l?`Fitting the ${i} to the stage (${s(h)})`:`Fit the ${i} to the stage again (${s(h)})`}
                @click=${()=>this.setZoom(void 0)}>Fit</button>
            </span>
            <span class="tb-sep" aria-hidden="true"></span>
            ${Ct({kind:this.previewKind,duo:this.sideBySide,phones:this.phones,onPick:c=>this.pickPreview(c),onBoth:()=>{this.sideBySide=!0}})}
          </div>
        </div>
      </div>
    </div>`}libraryNamesOf(e){let t=this.libraryItem;if(t===void 0)return[];let i=O(this.lib.library,t)??[];return this.linkDevices.filter(s=>s.kind===e&&i.some(n=>w(n,s.ownerId))).map(s=>s.name)}renderLibraryStage(e){let t=this.previewKind,i=(p,y,ti)=>d`<div class="lib-duo-side ${p}">
      <span class="lib-duo-l" title=${Q(p,this.libraryNamesOf(p))}>${Q(p,this.libraryNamesOf(p))}<span class="lib-duo-tag">${ti}</span></span>
      ${y}
    </div>`,s=Z(e);if(!this.sideBySide)return d`<div class="lib-duo">${i(t,s,"")}</div>`;let n=Gt(t),l=this.libraryItem,h=E(this.watches,n,[l?.from,...l===void 0?[]:O(this.lib.library,l)??[]]),c=this.watches.find(p=>p.owner_watch_id===h),g=n==="watch"?"watch":re("iphone",c?.platform==="android"?"android":null),b=n==="iphone"?B(U(c?.screen_size,c?.platform)):void 0,k=b!==void 0?z(b):(C(c?.screen_size)??x).screen,P={...e,still:!0,screen:k,scale:b===void 0?this.stageScale:this.stageScale*R},N=b===void 0?(({phone:p,...y})=>y)(P):{...P,phone:b};return d`<div class="lib-duo">
      ${i(t,s,"editing")}
      ${i(n,d`<button type="button" class="lib-duo-other" title=${`Click to edit on the ${g}`} aria-label=${`Edit on the ${g}`}
        @click=${()=>this.pickPreview(n,!0)}>${Z(N)}</button>`,"preview")}
    </div>`}renderDevicesCard(){let e=this.libraryItem;if(e===void 0)return u;let t="status-pages",i="devices",s=Ge(this.uiState,t,i),n=ut(this.lib.library,"status_pages",e.id,this.linkDevices,this.configSummary);return d`<div class="sp-devices">${fe({color:de.place,icon:S("layers"),title:"On each device",open:s,onToggle:()=>{Ye(this.uiState,t,i,!s),this.requestUpdate()},...s?{}:{summary:n.length===0?"On no device yet":`${n.length} ${n.length===1?"device":"devices"}`},id:`${t}:${i}`},s?vt({kind:"status_pages",lines:n,colorOf:l=>this.colorOf(l),busy:!1,onHide:()=>{},...this.onOpenBoard===void 0?{}:{onOpenBoard:this.onOpenBoard}}):d``)}</div>`}renderBody(){if(this.loading)return d`<div class="pe-empty">Loading…</div>`;if(this.loadError!==void 0){let n=this.recordKey;return d`<div class="pe-empty">
        <span>Could not read this status page: ${this.loadError}</span>
        ${n===void 0?u:d`<button class="pe-btn" @click=${()=>{this.load(n)}}>Try again</button>`}
      </div>`}if(this.record===void 0)return d`<div class="pe-empty">Loading…</div>`;if(this.draft===void 0)return d`<div class="pe-empty"><b>${Le}</b></div>`;let t=this.viewHost();if(t===void 0)return d`<div class="pe-empty">Loading…</div>`;let i=this.fittedColumns(),s=this.hostHeight>0?`--pe-view-h:${this.hostHeight}px;`:"";return d`<div class="layout pe-layout ${this.stacked?"cols-1":"sp-wide"}" style=${`--wa-right:${i.right}px;${s}`}>
      <div class="column canvas">
        ${this.renderStage(t)}
      </div>
      ${this.renderGutter()}
      <div class="column inspector card">
        ${ot(t)}
      </div>
    </div>`}static{this.styles=[we,pe,le,ce,he,ue,Ve,Je,Rt,se`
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
    /* On each device under the Name. */
    .sp-devices { margin-bottom: 10px; }
    .pe-chip:disabled { opacity: .55; cursor: default; }
  `,dt,ht,Wt,mt]}};o([m({attribute:!1})],a.prototype,"hass",2),o([m({attribute:!1})],a.prototype,"owners",2),o([m({type:Boolean,reflect:!0})],a.prototype,"narrow",2),o([m({attribute:!1})],a.prototype,"icons",2),o([m({attribute:!1})],a.prototype,"iconsTick",2),o([m({attribute:!1})],a.prototype,"haMenu",2),o([m({attribute:!1})],a.prototype,"onHaMenu",2),o([m({attribute:!1})],a.prototype,"onBack",2),o([m({attribute:!1})],a.prototype,"backLabel",2),o([m({attribute:!1})],a.prototype,"barActions",2),o([m({attribute:!1})],a.prototype,"phones",2),o([m({attribute:!1})],a.prototype,"libraryItem",2),o([m({attribute:!1})],a.prototype,"onOpenItem",2),o([m({attribute:!1})],a.prototype,"onOpenBoard",2),o([f()],a.prototype,"watchId",2),o([f()],a.prototype,"record",2),o([f()],a.prototype,"loading",2),o([f()],a.prototype,"loadError",2),o([f()],a.prototype,"note",2),o([f()],a.prototype,"untickAsk",2),o([f()],a.prototype,"ownList",2),o([f()],a.prototype,"deleteAsk",2),o([f()],a.prototype,"deletingAll",2),o([f()],a.prototype,"topMenuOpen",2),o([f()],a.prototype,"renaming",2),o([f()],a.prototype,"pickerOpen",2),o([f()],a.prototype,"pickerFind",2),o([f()],a.prototype,"pickerBusy",2),o([f()],a.prototype,"helpOn",2),o([f()],a.prototype,"zoom",2),o([f()],a.prototype,"columns",2),o([f()],a.prototype,"hostWidth",2),o([f()],a.prototype,"hostHeight",2),o([f()],a.prototype,"previewKind",2),o([f()],a.prototype,"sideBySide",2),o([f()],a.prototype,"configSummary",2);customElements.get("wa-status-pages-editor")||customElements.define("wa-status-pages-editor",a);export{ie as SP_COLUMNS_KEY,a as WaStatusPagesEditor};
