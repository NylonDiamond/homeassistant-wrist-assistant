import"./chunk-RITI4JZO.js";import"./chunk-54O2NPCB.js";import{e as ze}from"./chunk-L4YAOJTJ.js";import{a as it,b as st}from"./chunk-KFNANK4P.js";import{d as Ye,e as Xe}from"./chunk-IAVAJJJR.js";import"./chunk-STRDPDUZ.js";import{F as Qe,G as N,H as Ze,I as H,J as We,K as et,L as K,P as tt,Q as nt,b as Je,c as Ge}from"./chunk-W4DKJRMF.js";import"./chunk-DOPIZUPM.js";import{a as fe,b as be,c as ve,d as ye,e as ge,f as ke,g as U,h as C,i as $e,j as P,k as Te,l as B,m as _,n as V,o as De,p as x,q as Le,r as xe,s as Me,t as Ne,u as Ie,v as Fe,w as M,x as Oe,y as Se,z as Re}from"./chunk-UCRB6ZUA.js";import"./chunk-RCMDLSRR.js";import"./chunk-GUC54NFQ.js";import"./chunk-RTPTWMWI.js";import"./chunk-6J7SBJFK.js";import{a as ce,b as ue,c as pe}from"./chunk-BTJNVUST.js";import{i as L,j as he,r as E,s as me,u as we}from"./chunk-7EI2M4XR.js";import{f as le}from"./chunk-OO5TLZMA.js";import"./chunk-HSDQZN5A.js";import"./chunk-KGEDH7ZX.js";import"./chunk-UK7LKASB.js";import"./chunk-6EPLOXYX.js";import{b as Ee,c as A,d as Ue,e as Ce,f as Pe,h as Be,i as _e,j as Ve,k as Ae,m as He,o as Ke,p as qe,q as je}from"./chunk-MVX2ID7Z.js";import{c as ae,d as oe,i as de}from"./chunk-NZ44SCSN.js";import"./chunk-TNQARCC6.js";import"./chunk-FECSIGQZ.js";import"./chunk-TPT75OK2.js";import{b as se,c as re}from"./chunk-5B4U5LQD.js";import"./chunk-4AECP7LX.js";import"./chunk-IFUZIEV2.js";import{a as b,g as O,j as te,z as ne}from"./chunk-SN3ZVYHP.js";import"./chunk-TWXSDWRP.js";import{c as S,e as R,f as ie}from"./chunk-G3YZPZG7.js";import"./chunk-BZ3BFAI3.js";import"./chunk-R2ZXRPSJ.js";import{X as w,ba as D,da as G,fa as Q,ja as g,la as Z,ma as F,na as W}from"./chunk-RUDL5MTL.js";import"./chunk-C6K36PU4.js";import"./chunk-ZDFKH74C.js";import"./chunk-IFLZQ23H.js";import"./chunk-ZBJBJE7C.js";import{D as ee}from"./chunk-2M537VHS.js";import"./chunk-AFFZRF7O.js";import"./chunk-QVNRXMEY.js";import{a as X,d as I,k as J}from"./chunk-7245FUSS.js";import"./chunk-CKQVZOD4.js";import"./chunk-OMVDMXIT.js";import"./chunk-OHX6YOZB.js";import{b as h,c as y}from"./chunk-CXCZMY4F.js";import"./chunk-U6FPEY2R.js";import{kh as $}from"./chunk-YYQLKL2J.js";import"./chunk-NX34QJCH.js";import"./chunk-X4PLDAS7.js";import"./chunk-W7IMGKC7.js";import{b as z,f as d,i as p,l as Y}from"./chunk-6ZDBXU6B.js";import{a as u}from"./chunk-LO2NM3CE.js";var rt=180,ct=ee.screen,ut=2e3,pt=50,ot="wrist-assistant-panel.all-menus.v2",T;function dt(){if(T!==void 0)return T;let m={view:"cards"};try{let k=window.localStorage.getItem(ot);(k?JSON.parse(k):{}).view==="board"&&(m.view="board")}catch{}return T=m,m}function ht(m){T={...dt(),...m};try{window.localStorage.setItem(ot,JSON.stringify(T))}catch{}}var mt=m=>ze(m)?.dirty??!1;function wt(m,k){let t=k.filter(e=>m.owners.some(n=>w(n,e.ownerId))).map(e=>e.name);return t.length===0?"No device uses it yet":`Used by ${I(t)}`}var at=new WeakMap,c=class extends Y{constructor(){super(...arguments);this.owners=[];this.ownersReady=!1;this.phones=!1;this.iconsTick=0;this.embedded=!1;this.searchText="";this.search="";this.hassDrawnAt=0;this.lib=new ne(this,()=>this.hassNow,()=>this.devices.map(t=>t.ownerId));this.roomy=new Be(this);this.tabsMenu=new tt(this);this.colorsFor=re();this.colorOf=t=>se(this.colorsFor(this.owners),t);this.onKeyDown=t=>{t.key==="Escape"&&(this.newForm!==void 0&&!this.newForm.busy?(t.preventDefault(),this.newForm=void 0):this.deleteAsk!==void 0&&(t.preventDefault(),this.deleteAsk=void 0))}}get hass(){return this.hassNow}set hass(t){let e=this.hassNow===void 0;this.hassNow=t;let n=Date.now();(e||n-this.hassDrawnAt>=ut)&&(this.hassDrawnAt=n,this.requestUpdate())}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.onKeyDown)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.onKeyDown)}willUpdate(t){this.embedded&&t.has("searchText")&&(this.search=this.searchText)}get devices(){return X(this.owners,this.phones)}get filter(){return he(this.focusOwner,this.devices)}filterDevice(){let t=this.filter;return t===L?void 0:this.devices.find(e=>e.ownerId===t)}get view(){return this.embedded||et("menus",this.filterDevice()?.ownerId)?"board":Ce("menus",dt().view)}waiting(t){let e=new Map;for(let n of this.devices)e.set(n.ownerId,{held:Q(t,n.ownerId,"menus"),free:!1});return J(this.owners,e)}setFocus(t){this.newForm=void 0,this.deleteAsk=void 0,K("menus",t),this.onFocus?.(t)}setView(t){Pe("menus",t),ht({view:t}),t==="cards"&&K("menus",void 0),this.requestUpdate()}pickTab(t){this.deleteAsk=void 0,We("menus",t===N),this.onFocus?.(t===L||t===N?void 0:t),this.requestUpdate()}renderTabs(t,e){let n=this.filterDevice()?.ownerId??(H("menus")?N:L),s=D(t);return Qe({tabs:Ze({devices:e,current:n,total:s.length,countOf:i=>W(t,i,"menus"),shelved:s.filter(i=>i.owners.length===0).length}),current:n,open:this.tabsMenu.open,onToggle:this.tabsMenu.toggle,onPick:i=>this.pickTab(i),styleOf:i=>{let r=this.colorOf(i);return r===void 0?p:`--dc:${r}`}})}open(t){this.onOpenLibrary?.(t.id,this.focusOwner)}async duplicate(t,e){let n=this.lib.store;if(n===void 0||this.copying!==void 0||!R(this.owners,this.lib.library,e.ownerId,"menus"))return;let s=le(e.name);this.copying=t.id,this.newNote=void 0;let i,r=await n.copyMenu(e.ownerId,t.unit,s,{device:e.name,onUndone:()=>{this.newNote===i&&(this.newNote=void 0)}});this.copying=void 0,i=r.ok?{kind:"ok",text:Re(s,e.name)}:{kind:"err",text:`Not copied. ${r.text}`},this.newNote=i}use(t,e){let n=this.lib.store;if(n===void 0||!R(this.owners,this.lib.library,e,"menus"))return;let s=this.devices.find(i=>w(i.ownerId,e))?.name??"The device";n.pickMenu(e,t.unit,t.id,{device:s})}unuse(t,e){let n=this.lib.store;if(n===void 0)return;let s=this.devices.find(i=>w(i.ownerId,e))?.name??"The device";n.unpickMenu(e,t.unit,t.id,{device:s})}tick(t,e,n){n?this.use(t,e):this.unuse(t,e)}get mayMake(){return this.hassNow?.user?.is_admin!==!1}get makesOn(){return this.mayMake?void 0:this.filterDevice()}get makeHint(){return this.mayMake?void 0:Ne(this.makesOn!==void 0)}usedUnits(t){let e=this.lib.library;return e===void 0?[]:b.filter(n=>g(e,t.ownerId,n)!==void 0)}toggleNew(){if(this.newForm?.busy)return;if(this.newForm!==void 0){this.newForm=void 0;return}let t=this.makesOn,e=t===void 0?[]:this.usedUnits(t),n=b.find(s=>!e.includes(s))??"anywhere";this.newNote=void 0,this.newForm={unit:n,name:x(this.lib.library,n),busy:!1,...t===void 0?{}:{onDevice:t.name,usedUnits:e}},this.updateComplete.then(()=>ue(this.renderRoot))}setNewUnit(t,e){let n=this.lib.library,s=t.name===x(n,t.unit)?x(n,e):t.name;this.newForm={...t,unit:e,name:s}}async makeMenu(){let t=this.newForm,e=this.lib.store;if(t===void 0||t.busy||e===void 0)return;let n=t.name.trim();if(n===""){this.newForm={...t,note:{kind:"warn",text:"Give the menu a name."}};return}let s=this.makesOn;if(s!==void 0){let a=ie(this.owners,this.lib.library,s.ownerId,"menus");if(!a.go){a.note!==void 0&&(this.newForm={...t,note:{kind:"warn",text:`Not made on ${s.name}. ${a.note}`}});return}}let{note:i,...r}=t;this.newForm={...r,busy:!0};let o=await e.createMenu(t.unit,n,Fe(t.unit),s?.ownerId);if(!o.ok){this.newForm={...t,busy:!1,note:{kind:"err",text:`Not made. ${o.text}`}};return}this.newForm=void 0,this.onOpenLibrary!==void 0?s===void 0?this.onOpenLibrary(o.reply.id):this.onOpenLibrary(o.reply.id,s.ownerId):this.newNote={kind:"ok",text:xe(n)}}deleteMenu(t){let e=this.lib.store;e!==void 0&&(this.deleteAsk=void 0,e.deleteItemLater("menus",t.id,`Deleted ${t.name}.`))}render(){let t=this.devices;if(t.length===0&&!this.ownersReady)return d`<div class="ap-page"><div class="ap-wrap"><p class="ap-empty">Loading…</p></div></div>`;if(this.embedded)return this.renderEmbedded();let e=this.lib.library,n=this.lib.readState,s=this.filterDevice(),i=this.view,r=e===void 0?n==="unsupported"?O:n==="failed"?this.lib.store?.readError??"Could not read the library.":"Reading the menus\u2026":fe(D(e).length),o=e!==void 0&&n==="failed";return d`<div class="ap-page"><div class="ap-wrap">
      <div class="ap-head">
        <div class="ap-head-text">
          <h1>Menus</h1>
          <p class="ap-lead">${r}</p>
        </div>
        ${e===void 0?p:this.renderNewButton()}
      </div>
      ${this.newForm===void 0?p:this.renderNewDialog(this.newForm)}
      ${this.newNote===void 0?p:d`<p class="lt-line ${this.newNote.kind}" role="status">${this.newNote.text}</p>`}
      ${o?d`<p class="ap-warn" role="status">Could not read the library again: ${this.lib.store?.readError??""} It shows as last read.</p>`:p}
      ${e===void 0?p:S(this.hassNow,this.owners,e,"menus")}
      ${e!==void 0&&t.length>0&&D(e).length===0?this.renderTeach():p}
      <div class="pk-surface pk-page ${i==="board"?"on-board":""}" role="region" aria-label="Your menus">
        <div class="pk-pin">
          ${this.renderHead(i)}
          ${i==="cards"&&e!==void 0&&t.length>0?this.renderTabs(e,t):p}
        </div>
        <div class="pk-body" id=${i==="cards"?"pk-tabpanel":p} role=${i==="cards"?"tabpanel":p}>
          ${e===void 0?d`<p class="ap-empty">${r}</p>`:t.length===0?d`<p class="ap-empty">${M(t,this.search)}</p>`:i==="cards"?this.renderSections(e,t):s!==void 0?this.renderFocus(e,s,t):this.renderBoardAll(e,t)}
        </div>
        <div class="pk-foot"><span class="pk-foot-hint">${i==="cards"?this.makesOn!==void 0?ve:be:s===void 0?ye:ke(s)}</span></div>
      </div>
    </div></div>`}renderEmbedded(){let t=this.lib.library,e=this.devices,n=this.lib.readState;if(t===void 0){let s=n==="unsupported"?O:n==="failed"?this.lib.store?.readError??"Could not read the library.":"Reading the menus\u2026";return d`<p class="ap-empty">${s}</p>`}return e.length===0?d`<p class="ap-empty">No device can have menus.</p>`:d`${S(this.hassNow,this.owners,t,"menus")}${this.renderBoardAll(t,e)}`}renderSections(t,e){let n=this.filterDevice(),s=H("menus"),i=B(t,this.search,e).filter(o=>n!==void 0?o.owners.some(a=>w(a,n.ownerId)):!s||o.owners.length===0),r=this.waiting(t);return d`${_(i).map(({unit:o,menus:a})=>d`<section class="am-section" aria-labelledby=${`am-section-${o}`}>
      <div class="am-section-head">
        <h2 class="am-section-title" id=${`am-section-${o}`}>${U[o]} <span class="am-section-n">${a.length}</span></h2>
      </div>
      ${a.length===0?d`<p class="ap-empty">${M(e,this.search,r,this.makeHint)}</p>`:d`<div class="ap-grid" role="list">${a.map(f=>this.renderCard(t,f,e,r))}</div>`}
    </section>`)}`}renderTeach(){return d`<div class="am-teach">${Je("menus",{note:d`<p class="am-teach-note">Until you make one, each watch uses its starting menus.</p>`,actions:this.mayMake?d`<button type="button" class="am-new-btn" ?disabled=${this.newForm?.busy===!0} @click=${()=>this.toggleNew()}>
        ${$("plus")}<span>New menu</span></button>`:p})}</div>`}renderNewButton(){let t=this.makesOn,e=t!==void 0&&this.usedUnits(t).length<b.length,n=this.mayMake||e,s=this.newForm!==void 0,i=this.mayMake?"Make a new menu no device uses yet":t===void 0?Me():e?`Make a menu for ${t.name}`:Ie(t.name);return d`<button type="button" class="am-new-btn ${s?"on":""}" aria-expanded=${s?"true":"false"}
      ?disabled=${!n||this.newForm?.busy===!0} title=${i}
      @click=${()=>this.toggleNew()}>${$("plus")}<span>New menu</span></button>`}renderNewDialog(t){return ce("menus",t,[],{onName:e=>{this.newForm={...t,name:e}},onUnit:e=>this.setNewUnit(t,e),onMake:()=>{this.makeMenu()},onClose:()=>{t.busy||(this.newForm=void 0)}})}renderHead(t){return d`<div class="pk-head">
      ${_e(t,e=>this.setView(e),"menus")}
      ${t==="board"?Ve(A(),e=>{Ue(e),this.requestUpdate()}):p}
      <label class="pk-search">
        ${$("search")}
        <input type="search" class="pk-search-input" .value=${this.search} placeholder="Search by menu or device" aria-label="Search menus"
          @input=${e=>{this.search=e.target.value}} />
      </label>
    </div>`}ticksInput(t,e,n,s){let i=this.lib.store,r=i?.noteFor("menus",e.id),o=this.hassNow?.user?.is_admin;return{library:t,kind:"menus",itemId:e.id,devices:n,colorOf:this.colorOf,...i===void 0?{}:{pending:i.pending},...r===void 0?{}:{note:r},...o===void 0?{}:{admin:o},locked:a=>{if(!G(t,a,"menus",e.id)){if(mt(a))return $e(n.find(f=>f.ownerId===a)?.name??"This device");if(s.has(a)){let f=n.find(v=>v.ownerId===a);return C(f?.appVersion,f?.phoneMoves)}}}}}renderCardTicks(t,e,n,s){return oe(this.ticksInput(t,e,n,s),(i,r)=>this.tick(e,i,r))}renderCard(t,e,n,s){let i=this.filterDevice()??V(e,n),r=E(e.name),o=this.deleteAsk===e.id;return d`<div class="ap-card ${o?"asking":""}" role="listitem" data-card=${e.id}>
      <div class="ap-top">
        <button type="button" class="ap-open" title=${r} @click=${()=>this.open(e)}>
          <b class="ap-name">${e.name}</b>
          <small class="ap-detail">${P(e)}</small>
        </button>
        ${this.renderDeleteButton(e,"ap-del")}
      </div>
      <button type="button" class="ap-thumb" tabindex="-1" aria-hidden="true" title=${r} @click=${()=>this.open(e)}>
        ${this.renderThumb(t,e,i,rt)}
      </button>
      ${this.renderCardTicks(t,e,n,s)}
      ${o?this.renderDeleteAsk(e,n):p}
    </div>`}renderDeleteButton(t,e){return d`<button type="button" class=${e} title=${`Delete ${t.name}`} aria-label=${`Delete ${t.name}`}
      @click=${n=>{n.stopPropagation(),this.deleteAsk=t.id}}>${$("delete")}</button>`}renderDeleteAsk(t,e){let n=()=>{this.deleteAsk=void 0},s=[...new Set(t.owners.map(r=>e.find(o=>w(o.ownerId,r))?.name??"A device"))],i=s.length===0;return d`<div class="ap-ask" role="alertdialog" aria-label=${`Delete ${t.name}?`} @click=${r=>r.stopPropagation()}>
      ${i?d`<span><b>Delete ${t.name}?</b> It is on no device yet. ${te}</span>`:d`<span><b>${t.name} is in use.</b> ${Le(s)}</span>`}
      <span class="ap-ask-acts">
        ${i?d`<button type="button" class="ap-ask-btn danger" @click=${()=>this.deleteMenu(t)}>Really delete</button>`:p}
        <button type="button" class="ap-ask-btn" @click=${n}>${i?"Cancel":"Close"}</button>
      </span>
    </div>`}renderThumb(t,e,n,s){let i=this.hassNow;if(i===void 0||this.icons===void 0)return p;let r=at.get(e);r===void 0&&(r=Z(e),at.set(e,r));let o=n===void 0?void 0:F(t,n.ownerId);return d`<wa-menu-thumbs .hass=${i} .icons=${this.icons} .tick=${this.iconsTick} .menus=${r}
      .pages=${o} .screen=${ct} .height=${s} menu=${e.unit}></wa-menu-thumbs>`}renderBoardOf(t,e,n,s){let i=this.waiting(t);return He({label:"Menus on each device",thing:"Menu",columns:e.map(r=>({device:r,color:this.colorOf(r.ownerId),count:b.filter(o=>g(t,r.ownerId,o)!==void 0).length,...i.has(r.ownerId)?{blocked:Ae(r.appVersion,C(r.appVersion,r.phoneMoves))}:{}})),...s===void 0?{}:{focus:s},onFocus:r=>this.setFocus(r),wide:this.roomy.wide,focusTitle:r=>`Show the menus ${r.name} uses first`,sections:n,...this.embedded?{}:{legend:{round:!0,tick:"the menu that device uses",focus:"a device to see its menus first",saves:"Picks save at once, with Undo"}}})}renderBoardAll(t,e){let n=B(t,this.search,e),s=this.waiting(t);return this.renderBoardOf(t,e,_(n).map(({unit:i,menus:r})=>({key:i,title:U[i],count:r.length,hint:ge,rows:r.map(o=>this.boardRow(t,o,e,s)),empty:M(e,this.search,s,this.makeHint)})))}boardRow(t,e,n,s,i){let r=this.ticksInput(t,e,n,s),o=ae(r).map(l=>{if(!l.on&&!l.busy&&s.has(l.ownerId))return{dashTitle:l.title};let j=l.on?void 0:g(t,l.ownerId,e.unit),lt=j===void 0||l.next===void 0?l.title:`${l.title.replace(/\.$/,"")}. Replaces ${j.name} there.`;return{chip:{...l,title:lt},onPick:()=>this.tick(e,l.ownerId,l.next!==!1)}}),a=i!==void 0&&e.owners.some(l=>w(l,i.ownerId))?i:V(e,n),f=A()==="compact",v={key:e.id,name:e.name,detail:P(e),picture:Ye({menu:e,hass:this.hassNow,icons:this.icons,tick:this.iconsTick,onReady:()=>this.requestUpdate(),height:f?Ee:this.roomy.size(pt),...e.unit==="anywhere"&&a!==void 0?{pages:F(t,a.ownerId)}:{}}),openTitle:E(e.name),onOpen:()=>this.open(e),cells:o,...i!==void 0&&!e.owners.some(l=>w(l,i.ownerId))?{dim:!0}:{},...r.note===void 0?{}:{note:{text:r.note,kind:"warn"}},peek:()=>({picture:this.renderThumb(t,e,a,rt),where:wt(e,n)})},q=[{label:"Open",onPick:()=>this.open(e)}];if(i!==void 0&&e.owners.some(l=>w(l,i.ownerId))&&e.owners.some(l=>!w(l,i.ownerId))&&i!==void 0){let l=this.copying!==void 0;q.push({label:l?"Duplicating\u2026":`Duplicate for ${i.name}`,disabled:l,title:Se(e.name,i.name),onPick:()=>{this.duplicate(e,i)}})}return v.more=q,v.actions=this.renderDeleteButton(e,"bd-act danger"),this.deleteAsk===e.id&&(v.under=this.renderDeleteAsk(e,n)),v}renderFocus(t,e,n){let s=this.waiting(t),i=b.map(a=>g(t,e.ownerId,a)).filter(a=>a!==void 0&&Te(a,this.search,n)),r=De(t,e.ownerId,this.search,n),o=b.map(a=>g(t,e.ownerId,a)?.name).filter(a=>a!==void 0);return d`${Ke({device:e,color:this.colorOf(e.ownerId),text:o.length===0?"uses no menu yet":`uses ${I(o)}`,...this.onOpenScreen===void 0?{}:{onOwn:a=>this.onOpenScreen?.(e.ownerId,e.kind,a)},onAll:()=>this.setFocus(void 0)})}
      ${this.renderBoardOf(t,n,[{key:"on",title:me(e),count:i.length,hint:"One of each kind. Untick one to go back to the standard menu.",rows:i.map(a=>this.boardRow(t,a,n,s,e)),empty:Oe(e,this.search,s.has(e.ownerId))},{key:"rest",title:we(e),count:r.length,hint:`Tick its box under ${e.name} to use it there.`,rows:r.map(a=>this.boardRow(t,a,n,s,e)),empty:this.search.trim()===""?`${e.name} uses every menu in your home.`:"No other menu has that name."}],e.ownerId)}`}static{this.styles=[st,it,de,Xe,pe,qe,je,nt,Ge,z`
    .am-teach { margin: 0 0 16px; }
    .am-teach-note { margin: 0 0 6px; font-size: 12.5px; color: var(--wa-muted); }
    :host([embedded]) { position: relative; }
    /* On the board the device heads are what stays on screen, right under
       the tab bar, so the toolbar scrolls away (\`.bd-pin\`). */
    .ap-page { --bd-pin-top: calc(-1 * var(--ap-top, 0px)); }
    .pk-surface.pk-page.on-board > .pk-pin { position: static; }
    /* The menu's picture: the watch screen alone, as the Pages tab's cards
       draw a page. */
    .ap-thumb wa-menu-thumbs { flex: none; width: 100%; }
    /* The two sections, Anywhere menus and Entity quick menus, each under
       a small heading with its count. */
    .am-section { display: flex; flex-direction: column; gap: 10px; }
    .am-section + .am-section { margin-top: 22px; padding-top: 18px; border-top: 1px solid var(--wa-line); }
    .am-section-head { display: flex; align-items: center; gap: 10px; padding: 0 2px; }
    .am-section-title { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: .01em; color: var(--wa-ink); }
    .am-section-n { margin-left: 4px; font-weight: 500; color: var(--wa-muted); }
    /* "+ New menu", at the right of the tab's head, beside the lead. */
    .am-new-btn {
      display: inline-flex; align-items: center; gap: 5px; margin-left: auto; height: 30px; padding: 0 11px; border-radius: 999px;
      border: 1px solid transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink);
      font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; flex: none;
    }
    .am-new-btn svg { width: 13px; height: 13px; }
    .am-new-btn:hover:not(:disabled), .am-new-btn.on { filter: brightness(1.1); }
    .am-new-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .am-new-btn:disabled { opacity: .45; cursor: default; }
    .am-new-acts { display: inline-flex; gap: 6px; flex: none; }
    .am-btn {
      display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border-radius: 999px;
      border: 1px solid var(--wa-line-strong); background: var(--wa-panel, var(--wa-card)); color: var(--wa-ink);
      font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
    }
    .am-btn svg { width: 13px; height: 13px; }
    .am-btn:hover:not(:disabled) { background: var(--wa-hover); }
    .am-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .am-btn:disabled { opacity: .45; cursor: default; }
    .am-btn.primary { background: var(--wa-primary-bg); color: var(--wa-primary-ink); border-color: transparent; }
    .am-btn.danger {
      color: var(--error-color, #b42318);
      border-color: color-mix(in srgb, var(--error-color, #b42318) 45%, var(--wa-line));
      background: color-mix(in srgb, var(--error-color, #b42318) 10%, var(--wa-panel, var(--wa-card)));
    }
  `]}};u([h({attribute:!1})],c.prototype,"owners",2),u([h({attribute:!1})],c.prototype,"ownersReady",2),u([h({attribute:!1})],c.prototype,"phones",2),u([h({attribute:!1})],c.prototype,"icons",2),u([h({attribute:!1})],c.prototype,"iconsTick",2),u([h({attribute:!1})],c.prototype,"onOpenLibrary",2),u([h({attribute:!1})],c.prototype,"focusOwner",2),u([h({attribute:!1})],c.prototype,"onFocus",2),u([h({attribute:!1})],c.prototype,"onOpenScreen",2),u([h({type:Boolean,reflect:!0})],c.prototype,"embedded",2),u([h({attribute:!1})],c.prototype,"searchText",2),u([y()],c.prototype,"search",2),u([y()],c.prototype,"newForm",2),u([y()],c.prototype,"newNote",2),u([y()],c.prototype,"deleteAsk",2),u([y()],c.prototype,"copying",2);customElements.get("wa-all-menus")||customElements.define("wa-all-menus",c);export{c as WaAllMenus};
