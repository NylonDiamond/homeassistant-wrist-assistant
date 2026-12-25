import{h as se,n as oe}from"./stacks-chunk-YCAALLYM.js";import{a as de}from"./stacks-chunk-NAMECOUM.js";import{a as ie,b as ae,c as re}from"./stacks-chunk-U63KPFKS.js";import"./stacks-chunk-XIMD3GNQ.js";import"./stacks-chunk-UYLMCXV6.js";import"./stacks-chunk-IRWRJJZB.js";import{X as ce,_a as A,da as pe,sa as le}from"./stacks-chunk-H4NIVUGG.js";import"./stacks-chunk-26FJGIL4.js";import"./stacks-chunk-BBBYKQF4.js";import{d as Q,f as ee,k as te}from"./stacks-chunk-EYJBNZCL.js";import{j as ne}from"./stacks-chunk-HG7G4FWA.js";import"./stacks-chunk-SHACI7FW.js";import{b as T,c as f}from"./stacks-chunk-IC6NNBQN.js";import{Lh as u,nh as Z,oh as X,ph as J}from"./stacks-chunk-KE44YIOZ.js";import"./stacks-chunk-WGYTIJHK.js";import"./stacks-chunk-5TO7LD3W.js";import"./stacks-chunk-NVJUZTQC.js";import{Pc as L,l as D,s as _}from"./stacks-chunk-DNNPUVBD.js";import"./stacks-chunk-MK36K5LQ.js";import{b as Y,f as o,i as d,l as W}from"./stacks-chunk-GHN5HH5K.js";import"./stacks-chunk-XRACYBPP.js";import"./stacks-chunk-RW4SHAZQ.js";import"./stacks-chunk-AMEPJECS.js";import{a as h}from"./stacks-chunk-2SQX62BC.js";var z={x:0,y:0,w:1,h:1},he=["nw","ne","sw","se"],C=(t,a,e)=>Math.min(e,Math.max(a,t)),P=(t,a)=>typeof t=="number"&&Number.isFinite(t)?t:a,g=t=>Math.round(t*1e4)/1e4;function Re(t){if(t==null)return{...z};let a=C(P(t.w,1),.12,1),e=C(P(t.h,1),.12,1),n=C(P(t.x,0),0,1-a),i=C(P(t.y,0),0,1-e);return{x:n,y:i,w:a,h:e}}function w(t){return t==null?!0:t.x<=.001&&t.y<=.001&&t.x+t.w>=1-.001&&t.y+t.h>=1-.001}function ue(t,a,e,n){let i=t.x,r=t.y,s=t.x+t.w,c=t.y+t.h;return(a==="nw"||a==="sw")&&(i=Math.min(Math.max(0,t.x+e),s-.12)),(a==="ne"||a==="se")&&(s=Math.max(Math.min(1,t.x+t.w+e),i+.12)),(a==="nw"||a==="ne")&&(r=Math.min(Math.max(0,t.y+n),c-.12)),(a==="sw"||a==="se")&&(c=Math.max(Math.min(1,t.y+t.h+n),r+.12)),{x:i,y:r,w:s-i,h:c-r}}function H(t,a,e){return{x:C(t.x+a,0,1-t.w),y:C(t.y+e,0,1-t.h),w:t.w,h:t.h}}function N(t){return{viewport:Re(t.viewport),openZoomed:t.open_zoomed===!0,stream:t.stream?.override??null}}function R(t){return t.openZoomed&&!w(t.viewport)}function Me(t,a){return w(t)&&w(a)?!0:g(t.x)===g(a.x)&&g(t.y)===g(a.y)&&g(t.w)===g(a.w)&&g(t.h)===g(a.h)}function fe(t,a){return Me(t.viewport,a.viewport)&&R(t)===R(a)&&t.stream===a.stream}function I(t,a,e){let n=t.all_entity_ids.length>0?[...t.all_entity_ids]:[t.entity_id],i=w(a.viewport),r=a.viewport,s={entity_ids:n,viewport:i?null:{x:g(r.x),y:g(r.y),w:g(r.w),h:g(r.h)},open_zoomed:R(a)};return a.stream!==e.stream&&(s.stream_entity=a.stream),s}function ve(t,a){let e=I(t,a,a);return{...t,viewport:e.viewport,open_zoomed:e.open_zoomed===!0,stream:{...t.stream,override:a.stream}}}function ge(t){return t?`Auto (detected: ${t})`:"Auto"}function be(t){return t.startsWith("camera.")?t.slice(7):t}function we(t,a){if(t.ok&&t.sent>0)return{ok:!0,text:a===void 0?`Sent to ${t.sent} ${t.sent===1?"device":"devices"}.`:`Sent to ${a}.`};switch(t.reason){case"no_devices":return{ok:!1,text:a===void 0?"No device of yours is paired with this Home Assistant.":`${a} is not paired to you any more.`};case"no_push_token":return{ok:!1,text:a===void 0?"Your devices have no push token yet. Open the app once.":`${a} has no push token yet. Open the app on it once.`};case void 0:case"":return{ok:!1,text:"Not sent. No device took the alert."};default:return{ok:!1,text:`Not sent: ${t.reason}`}}}function V(t,a){let e=a>0&&Number.isFinite(a)?a:1.7777777777777777;return t.w*e/Math.max(t.h,1e-4)}function xe(t,a){return!(t>0)||!(a>0)?{width:100,height:100}:t>=a?{width:100,height:a/t*100}:{width:t/a*100,height:100}}function ye(t){let a=Math.max(t.w,1e-4),e=Math.max(t.h,1e-4);return{width:100/a,height:100/e,left:-t.x/a*100,top:-t.y/e*100}}var m;function v(){return m}function $e(t,a){return m={entityId:t,base:a,edit:a},m}function U(t){m!==void 0&&(m={...m,edit:t})}function B(t,a){m!==void 0&&(m={...m,base:t,edit:a?m.edit:t})}function ke(){m!==void 0&&(m={...m,edit:m.base})}function b(){return m!==void 0&&!fe(m.edit,m.base)}function O(){m=void 0}pe({dirty:b,drop:O});typeof window<"u"&&window.addEventListener("beforeunload",t=>{b()&&(t.preventDefault(),t.returnValue="")});function q(){return D("How each camera's picture is cut in alerts, on iPhone and Apple Watch. Tiles on the watch have their own crop.","How each camera's picture is cut in alerts, on the phone and the watch. Tiles on the watch have their own crop.")}var De="No cameras in this Home Assistant.",Le="Update the integration to frame cameras here.";function Pe(t,a){let e=[],n=[],i=[];for(let r of t)a(r)?w(r.viewport)?n.push(r):e.push(r):i.push(r);return{framed:e,full:n,none:i}}function Ce(t){return`${t.filter(e=>!w(e.viewport)).length} of ${t.length} framed`}function ze(t,a=Ae){return t.length<=a?t.join(", "):`${t.slice(0,a).join(", ")}, and ${t.length-a} more`}var Ee="Motion detected",j=16/9,Oe=176/140,Se=272/300,Te=.01,Fe="The framing is the camera's, so a save reaches every device and person.",Ae=8;function He(){let t=document.activeElement;for(;t?.shadowRoot?.activeElement;)t=t.shadowRoot.activeElement;return t===null||t===document.body||t===document.documentElement}function x(t){return`${Math.round(t*1e3)/1e3}%`}var l=class extends W{constructor(){super(...arguments);this.narrow=!1;this.barHost=void 0;this.devices=[];this.headBar=new ie(this);this.unsupported=!1;this.loading=!1;this.saving=!1;this.testing=!1;this.testTo="";this.noPictureOpen=!1;this.topMenuOpen=!1;this.hostWidth=0;this.pictures=new de({fetch:e=>fetch(e),objectUrl:e=>URL.createObjectURL(e),revoke:e=>URL.revokeObjectURL(e),changed:()=>this.requestUpdate(),now:()=>Date.now()},200);this.aspects=new Map;this.loadSeq=0;this.askedOnce=!1;this.onWindowPointerDown=e=>{if(!this.topMenuOpen)return;e.composedPath().some(i=>i instanceof HTMLElement&&i.classList.contains("pe-top-menu"))||(this.topMenuOpen=!1)};this.onReconnect=()=>{this.isConnected&&this.load(!0)};this.onKeyDown=e=>{if(e.defaultPrevented)return;let n=e.composedPath();if(!(!n.includes(this)&&!this.headBar.holds(n)&&!He())){if(e.key==="Escape"&&this.topMenuOpen){e.preventDefault(),this.topMenuOpen=!1;return}(e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==="s"&&(e.preventDefault(),this.save())}}}connectedCallback(){super.connectedCallback(),this.barHost!==void 0&&this.requestUpdate(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.listenForReconnect(),this.watchSize(),this.askedOnce&&this.load(!0)}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(e=>{let n=e[0]?.contentRect;n!==void 0&&Math.abs(n.width-this.hostWidth)>=1&&(this.hostWidth=n.width)}),this.sizeObserver.observe(this))}get compact(){return this.narrow||this.hostWidth>0&&this.hostWidth<=640}disconnectedCallback(){super.disconnectedCallback(),this.headBar.clear(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.stopListeningForReconnect(),this.endDrag?.(),this.pictures.clear(),this.loadSeq++}willUpdate(e){this.hass&&(e.has("hass")&&this.listenForReconnect(),this.askedOnce||(this.askedOnce=!0,this.load()))}listenForReconnect(){let e=this.hass?.connection;e!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof e?.addEventListener!="function")&&(e.addEventListener("ready",this.onReconnect),this.readyConnection=e))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}async load(e=!1){let n=this.hass;if(!n)return;let i=++this.loadSeq;e||(this.loading=this.cameras===void 0,this.loadError=void 0);try{let r=await Z(n);if(i!==this.loadSeq)return;this.unsupported=!1,this.loadError=void 0,this.show(Array.isArray(r?.cameras)?r.cameras:[])}catch(r){if(i!==this.loadSeq)return;let{code:s,message:c}=L(r);s==="unknown_command"?(this.unsupported=!0,this.loadError=void 0):(!e||this.cameras===void 0)&&(this.loadError=c)}this.loading=!1}show(e){this.cameras=e;let n=v();if(n===void 0)return;let i=e.find(r=>r.entity_id===n.entityId);if(i===void 0){let r=b();O(),r&&(this.note={kind:"warn",text:"That camera is no longer in Home Assistant, so its unsaved framing was dropped."});return}B(N(i),b())}cameraOf(e){return this.cameras?.find(n=>n.entity_id===e)}pictureAddress(e){let n=this.hass?.states[e]?.attributes?.entity_picture;return typeof n=="string"&&n!==""?n:void 0}refreshPictures(){for(let e of this.cameras??[]){let n=this.pictureAddress(e.entity_id);n!==void 0&&this.pictures.refresh(e.entity_id,n)}this.requestUpdate()}openCamera(e){if(v()?.entityId===e.entity_id){this.requestUpdate();return}b()&&!window.confirm("You have unsaved changes. Discard them?")||($e(e.entity_id,N(e)),this.note=void 0,this.testLine=void 0,this.requestUpdate(),this.scrollTop=0)}closeCamera(){this.saving||this.testing||b()&&!window.confirm("You have unsaved changes. Discard them?")||(O(),this.note=void 0,this.testLine=void 0,this.requestUpdate())}setEdit(e){this.saving||(U(e),this.note?.undo!==void 0&&(this.note=void 0),this.requestUpdate())}discard(){if(this.saving||!b())return;let e=v();ke(),this.note={kind:"ok",text:"Framing discarded. Undo brings it back.",...e===void 0?{}:{undo:()=>{this.saving||v()?.entityId!==e.entityId||(U(e.edit),this.note=void 0,this.requestUpdate())}}},this.requestUpdate()}async save(){let e=this.hass,n=v(),i=n===void 0?void 0:this.cameraOf(n.entityId);if(!e||n===void 0||i===void 0||this.saving)return!1;if(!b())return!0;let r=n.edit;this.saving=!0,this.note=void 0,this.loadSeq++;let s=!1;try{await X(e,I(i,r,n.base)),s=!0,this.cameras=(this.cameras??[]).map(c=>c.entity_id===i.entity_id?ve(c,r):c),v()?.entityId===i.entity_id&&B(r,!1)}catch(c){this.note={kind:"err",text:`Not saved. ${L(c).message}`}}return this.saving=!1,this.load(!0),s}async sendTest(){let e=this.hass,n=v(),i=n===void 0?void 0:this.cameraOf(n.entityId);if(!e||i===void 0||this.testing||this.saving||(this.testLine=void 0,b()&&!await this.save()))return;this.testing=!0;let r=this.testDevice();try{let s=await J(e,i.entity_id,i.name,Ee,r===void 0?void 0:[r.id]);this.testLine=we(s,r?.name)}catch(s){this.testLine={ok:!1,text:`Not sent. ${L(s).message}`}}this.testing=!1}testDevice(){return this.testTo===""?void 0:this.devices.find(e=>e.id===this.testTo)}beginDrag(e,n){if(e.button!==0||this.saving)return;let i=v(),s=this.renderRoot.querySelector(".cm-overlay")?.getBoundingClientRect();if(i===void 0||s===void 0||s.width<=0||s.height<=0)return;e.preventDefault(),e.stopPropagation(),this.endDrag?.();let c=e.currentTarget,p=i.edit.viewport,y=e.clientX,$=e.clientY;try{c.setPointerCapture(e.pointerId)}catch{}let k=E=>{if(E.pointerId!==e.pointerId)return;let F=v();if(F===void 0||F.entityId!==i.entityId)return;let K=(E.clientX-y)/s.width,G=(E.clientY-$)/s.height,_e=n===void 0?H(p,K,G):ue(p,n,K,G);this.setEdit({...F.edit,viewport:_e})},M=E=>{E.pointerId===e.pointerId&&S()},S=()=>{c.removeEventListener("pointermove",k),c.removeEventListener("pointerup",M),c.removeEventListener("pointercancel",M);try{c.releasePointerCapture(e.pointerId)}catch{}this.endDrag===S&&(this.endDrag=void 0)};c.addEventListener("pointermove",k),c.addEventListener("pointerup",M),c.addEventListener("pointercancel",M),this.endDrag=S}onBoxKey(e){let n=v();if(n===void 0)return;let i=e.shiftKey?Te*5:Te,s={ArrowLeft:[-i,0],ArrowRight:[i,0],ArrowUp:[0,-i],ArrowDown:[0,i]}[e.key];s!==void 0&&(e.preventDefault(),this.setEdit({...n.edit,viewport:H(n.edit.viewport,s[0],s[1])}))}updated(){this.headBar.draw(this.barHost,()=>{let e=v();return this.renderBar(e,e===void 0?void 0:this.cameraOf(e.entityId))})}render(){let e=v(),n=e===void 0?void 0:this.cameraOf(e.entityId);return o`
      <div class="cm-top">
        ${this.barHost===void 0?this.renderBar(e,n):e!==void 0&&n!==void 0?o`<div class="cm-crumbline">${this.renderCrumb(n)}</div>`:d}
        ${this.note?o`<div class="cm-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          ${this.note.undo===void 0?d:o`<button class="cm-link" @click=${this.note.undo}>Undo</button>`}
          <button class="cm-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:d}
      </div>
      ${e!==void 0&&n!==void 0?this.renderEditor(n,e):this.renderBody()}
    `}renderMeta(){let e=this.cameras;return e===void 0||e.length===0?d:o`<span class="pe-bar-meta cm-meta" title=${q()}>${Ce(e)} · how each picture is cut in alerts</span>`}renderBar(e,n){let i=e!==void 0&&n!==void 0,r=i&&b(),s=this.barHost!==void 0,c=!s&&this.compact,p=!i&&this.cameras!==void 0&&this.cameras.length>0?o`<button class="tb-btn cm-btn cm-refresh" title="Take a new frame from every camera" aria-label="Refresh pictures"
          @click=${()=>this.refreshPictures()}>${u("reset")}<span>Refresh pictures</span></button>`:d,y=i?se({dirty:r,saving:this.saving,reach:Fe,onSave:()=>{this.save()}}):d,$=s?"in-head":`pe-bar cm-bar ${c?"pe-compact":""}`;return s?o`<div class="wa-bar ${$}" role="toolbar" aria-label="Camera framing">
        ${i?ae({newWatch:!1,dirty:r}):o`<span class="tb-note" title=${q()}>${this.cameras===void 0||this.cameras.length===0?d:Ce(this.cameras)}</span>`}
        ${i?y:p}
        ${this.renderTopMenu(i,r)}
      </div>`:o`<div class="wa-bar ${$}" role="toolbar" aria-label="Camera framing">
      ${i?o`<button type="button" class="tb-btn tb-back pe-bar-back" ?disabled=${this.saving||this.testing} title="Back to every camera"
            @click=${()=>this.closeCamera()}>${u("left")}<span>Cameras</span></button>`:o`<button type="button" class="tb-btn tb-back pe-bar-back" title="Back to Shared"
            @click=${()=>A(void 0,le)}>${u("left")}<span>Shared</span></button>`}
      <span class="pe-bar-div" aria-hidden="true"></span>
      <h2 class="cm-bar-name">${i?n.name:"Camera framing"}</h2>
      ${i?o`<span class="pe-bar-meta cm-meta">${w(e.edit.viewport)?"Full frame":"Framed"}</span>`:this.renderMeta()}
      <span class="spacer"></span>
      <div class="pe-bar-right">
        ${i?o`<span class="pe-bar-div" aria-hidden="true"></span>${y}`:d}
        ${this.renderTopMenu(i,r)}
        ${p}
      </div>
    </div>`}renderTopMenu(e,n){let i=()=>{this.topMenuOpen=!1};return o`<span class="pe-top-menu">
      <button type="button" class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${this.topMenuOpen?"true":"false"} aria-label="More" title="More"
        @click=${()=>{this.topMenuOpen=!this.topMenuOpen}}>···</button>
      ${this.topMenuOpen?o`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More">
        <div class="pe-menu-facts"><b>Camera framing</b><span>${q()}</span></div>
        ${e?o`<button class="row" role="menuitem" ?disabled=${!n||this.saving} title="Go back to the framing Home Assistant holds"
          @click=${()=>{i(),this.discard()}}>Discard edits</button>`:d}
        <button class="row" role="menuitem" title="Web requests a watch or a phone asks Home Assistant to send"
          @click=${()=>{i(),A(void 0,ce)}}>HTTP actions</button>
      </div>`:d}
    </span>`}renderCrumb(e){return o`<span class="cm-crumb">
      <button class="cm-back" ?disabled=${this.saving||this.testing} title="Back to every camera" @click=${()=>this.closeCamera()}>${u("left")}<span>All cameras</span></button>
      <span class="cm-cur">${e.name}</span></span>`}hasPicture(e){return this.pictureAddress(e.entity_id)!==void 0&&!this.pictures.failing(e.entity_id)}renderBody(){if(this.unsupported)return o`<div class="cm-calm"><div class="cm-empty"><b>${Le}</b></div></div>`;if(this.loadError!==void 0)return o`<div class="cm-calm"><div class="cm-empty">
        <span>Could not read the cameras: ${this.loadError}</span>
        <button class="cm-btn" @click=${()=>{this.load()}}>Try again</button>
      </div></div>`;let e=this.cameras;if(this.loading||e===void 0)return o`<div class="cm-calm"><div class="cm-empty">Loading…</div></div>`;if(e.length===0)return o`<div class="cm-calm"><div class="cm-empty"><b>${De}</b></div></div>`;let{framed:n,full:i,none:r}=Pe(e,s=>this.hasPicture(s));return o`<div class="cm-groups">
      ${n.length===0?d:o`<section class="cm-group" aria-labelledby="cm-g-framed" style="--h: var(--wa-hue-green)">
        ${this.groupHead("cm-g-framed","check","Framed",`${n.length} \xB7 cut to fit the alert`)}
        <div class="cm-grid" role="list">${n.map(s=>this.renderCard(s,!0))}</div>
      </section>`}
      ${i.length===0?d:o`<section class="cm-group" aria-labelledby="cm-g-full" style="--h: var(--wa-hue-grey)">
        ${this.groupHead("cm-g-full","image","Full frame",`${i.length} \xB7 the whole picture`)}
        <div class="cm-grid" role="list">${i.map(s=>this.renderCard(s,!1))}</div>
      </section>`}
      ${r.length===0?d:this.renderNoPicture(r)}
    </div>`}groupHead(e,n,i,r){return o`<div class="cm-ghead">
      <span class="cm-ghead-ic" aria-hidden="true">${u(n)}</span>
      <h3 class="cm-ghead-t" id=${e}>${i}</h3>
      <small class="cm-ghead-n">${r}</small>
      <span class="cm-ghead-line" aria-hidden="true"></span>
    </div>`}renderCard(e,n){let i=e.viewport??z,r=e.stream?.override??null,s=n?e.open_zoomed?"Opens zoomed":"Edit crop":"Full frame";return o`<button type="button" role="listitem" class="cm-card" data-camera=${e.entity_id}
      title=${n?e.open_zoomed?"Framed, the watch opens its live view zoomed":"Framed":"Full frame"}
      @click=${()=>this.openCamera(e)}>
      <span class="cm-card-pic">
        ${this.renderPicture(e.entity_id,i,j)}
        ${n?o`<span class="cm-badge"><i aria-hidden="true"></i>Framed</span>`:d}
      </span>
      <span class="cm-card-text">
        <span class="cm-card-name"><b>${e.name}</b><small>${s}</small></span>
        ${r===null?d:o`<span class="cm-card-sub">Tap opens ${be(r)}</span>`}
      </span>
    </button>`}renderNoPicture(e){let n=this.noPictureOpen;return o`<section class="cm-nopic ${n?"open":""}" style="--h: var(--wa-hue-grey)" aria-label="No picture yet">
      <button type="button" class="cm-nopic-h" aria-expanded=${n?"true":"false"} aria-controls="cm-nopic-list"
        @click=${()=>{this.noPictureOpen=!n}}>
        <span class="cm-ghead-ic" aria-hidden="true">${u("image")}</span>
        <span class="cm-nopic-t"><b>No picture yet</b><small>${ze(e.map(i=>i.name))}</small></span>
        <span class="cm-nopic-n">${e.length}</span>
        <span class="cm-nopic-ch" aria-hidden="true">${u("right")}</span>
      </button>
      ${n?o`<div class="cm-nopic-list" id="cm-nopic-list" role="list">
        ${e.map(i=>{let r=!w(i.viewport);return o`<button type="button" role="listitem" class="cm-nopic-row" data-camera=${i.entity_id} @click=${()=>this.openCamera(i)}>
            <span class="cm-nopic-name">${i.name}</span>
            <small>${r?"Framed":"Full frame"}</small>
            <span class="cm-nopic-go" aria-hidden="true">${u("right")}</span>
          </button>`})}
      </div>`:d}
    </section>`}renderPicture(e,n,i,r=""){let s=this.pictureAddress(e),c=s===void 0?void 0:this.pictures.urlFor(e,s),p=`aspect-ratio: ${i}`;if(c===void 0){let k=s===void 0||this.pictures.failing(e);return o`<span class="cm-pic ${r} ${k?"none":"wait"}" style=${p}>${k?o`<span>No picture</span>`:d}</span>`}let y=xe(V(n,this.aspects.get(e)??j),i),$=ye(n);return o`<span class="cm-pic ${r}" style=${p}>
      <span class="cm-crop" style=${`width:${x(y.width)};height:${x(y.height)}`}>
        <img alt="" draggable="false" src=${c} @load=${k=>this.noteAspect(e,k.target)}
          style=${`width:${x($.width)};height:${x($.height)};left:${x($.left)};top:${x($.top)}`}>
      </span>
    </span>`}noteAspect(e,n){if(!(n.naturalWidth>0)||!(n.naturalHeight>0))return;let i=n.naturalWidth/n.naturalHeight;Math.abs((this.aspects.get(e)??0)-i)<.001||(this.aspects.set(e,i),this.requestUpdate())}renderEditor(e,n){let i=n.edit,r=w(i.viewport);return o`<div class="cm-edit">
      <section class="sec cm-stage-sec" style=${`--c:${_.position}`}>
        ${this.secHead(u("image"),"Framing",r?"Full frame":"Cropped")}
        <div class="sec-b">
          ${this.renderStage(e,i)}
          <p class="hint keep">Drag a corner to resize the box, or drag inside it to move it. Arrow keys move it too.</p>
          <div class="cm-row">
            <button class="cm-btn" ?disabled=${r||this.saving} @click=${()=>this.setEdit({...i,viewport:{...z}})}>
              ${u("reset")}<span>Reset to full frame</span></button>
          </div>
        </div>
      </section>
      <div class="cm-side">
        <section class="sec" style=${`--c:${_.tap}`}>
          ${this.secHead(u("tap"),"Live stream on tap")}
          <div class="sec-b">
            ${this.renderStreamSelect(e,i)}
            <p class="hint keep">The stream the watch opens when the alert's picture is tapped.</p>
            <label class="cm-check">
              <input type="checkbox" .checked=${R(i)} ?disabled=${r||this.saving}
                @change=${s=>this.setEdit({...i,openZoomed:s.target.checked})}>
              <span>Open the watch's live view zoomed to this crop</span>
            </label>
            ${r?o`<p class="hint keep">Set a crop first.</p>`:d}
          </div>
        </section>
        <section class="sec" style=${`--c:${_.numbers}`}>
          ${this.secHead(u("check"),"Test")}
          <div class="sec-b">
            <p class="hint keep">Sends a real alert with this camera's picture to ${this.devices.length>1?"the device you pick":"every device of yours paired with this Home Assistant"}.${b()?" Your changes are saved first.":""}</p>
            ${this.devices.length>1?o`<label class="cm-to"><span>Send to</span>
              <select class="cm-select" ?disabled=${this.testing||this.saving}
                @change=${s=>{this.testTo=s.target.value,this.testLine=void 0}}>
                <option value="" ?selected=${this.testDevice()===void 0}>Every device of yours</option>
                ${this.devices.map(s=>o`<option value=${s.id} ?selected=${this.testDevice()?.id===s.id}>${s.name}</option>`)}
              </select></label>`:d}
            <div class="cm-row">
              <button class="cm-btn" ?disabled=${this.testing||this.saving} @click=${()=>{this.sendTest()}}>
                ${this.testing?"Sending\u2026":"Send a test alert"}</button>
            </div>
            ${this.testLine?o`<p class="cm-result ${this.testLine.ok?"ok":"err"}" role="status">${this.testLine.text}</p>`:d}
          </div>
        </section>
        <section class="sec" style=${`--c:${_.look}`}>
          ${this.secHead(u("phone"),"Preview")}
          <div class="sec-b cm-previews">
            ${this.renderAlert(e,i.viewport,"phone")}
            ${this.renderAlert(e,i.viewport,"watch")}
          </div>
        </section>
      </div>
    </div>`}secHead(e,n,i){return o`<div class="sec-h pinned">
      <span class="swatch">${e}</span>
      <span class="tt"><h4>${n}</h4>${i?o`<span class="sum">${i}</span>`:d}</span>
    </div>`}renderStage(e,n){let i=this.pictureAddress(e.entity_id),r=i===void 0?void 0:this.pictures.urlFor(e.entity_id,i);if(r===void 0){let p=i===void 0||this.pictures.failing(e.entity_id);return o`<div class="cm-stage"><span class="cm-pic cm-stage-wait ${p?"none":"wait"}">
        <span>${p?"No picture from this camera, so there is nothing to frame against.":"Loading the picture\u2026"}</span></span></div>`}let s=n.viewport,c=`left:${x(s.x*100)};top:${x(s.y*100)};width:${x(s.w*100)};height:${x(s.h*100)}`;return o`<div class="cm-stage">
      <div class="cm-frame">
        <img class="cm-still" alt="" draggable="false" src=${r} @load=${p=>this.noteAspect(e.entity_id,p.target)}>
        <div class="cm-dim" aria-hidden="true"><span class="cm-hole" style=${c}></span></div>
        <div class="cm-overlay">
          <div class="cm-box" style=${c} tabindex="0" role="group" aria-label="Crop box"
            @pointerdown=${p=>this.beginDrag(p)} @keydown=${p=>this.onBoxKey(p)}>
            ${he.map(p=>o`<span class="cm-handle ${p}" aria-hidden="true"
              @pointerdown=${y=>this.beginDrag(y,p)}></span>`)}
          </div>
        </div>
      </div>
    </div>`}renderStreamSelect(e,n){let i=[...e.stream_choices??[]];return n.stream!==null&&!i.includes(n.stream)&&i.push(n.stream),o`<select class="cm-select" aria-label="Live stream on tap" ?disabled=${this.saving}
      @change=${r=>{let s=r.target.value;this.setEdit({...n,stream:s===""?null:s})}}>
      <option value="" ?selected=${n.stream===null}>${ge(e.stream?.auto)}</option>
      ${i.map(r=>o`<option value=${r} ?selected=${n.stream===r}>${r}</option>`)}
    </select>`}renderAlert(e,n,i){let r=V(n,this.aspects.get(e.entity_id)??j),s=Math.max(r,i==="watch"?Oe:Se);return o`<figure class="cm-alert ${i}">
      <div class="cm-alert-card">
        <b>${e.name}</b>
        <span>${Ee}</span>
        ${this.renderPicture(e.entity_id,n,s,"cm-alert-pic")}
        <span class="cm-alert-done">Done</span>
      </div>
      <figcaption>${i==="watch"?D("Apple Watch","Watch"):D("iPhone","Phone")}</figcaption>
    </figure>`}static{this.styles=[ne,Q,ee,te,oe,Y`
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
    .cm-top {
      flex: none; display: flex; flex-direction: column;
      position: sticky; top: calc(-1 * var(--cf-pad, 16px)); z-index: 7;
      margin: calc(-1 * var(--cf-pad, 16px)) calc(-1 * var(--cf-pad, 16px)) 12px;
      padding: 0 0 10px;
      background: var(--wa-bg);
    }
    /* The bar: the page editor's, with the screen's name in its place. */
    .cm-bar-name { flex: 0 1 auto; min-width: 0; margin: 0; padding: 0 6px; font-size: 18px; font-weight: 600; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cm-meta { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .pe-bar button.tb-btn.cm-refresh { border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-ink); font-weight: 600; }
    .pe-bar button.tb-btn.cm-refresh:hover { background: var(--wa-hover); }
    .pe-bar button.tb-btn.tb-more { width: 32px; padding: 0; display: inline-grid; place-items: center; letter-spacing: .04em; }
    .pe-bar .pe-bar-right { gap: 6px; }
    /* On a phone: one row, the way back and Refresh without their words. */
    .wa-bar.pe-bar.pe-compact { flex-wrap: nowrap; gap: 2px; min-height: 52px; padding: 6px 8px 6px 4px; }
    .pe-compact .pe-bar-div, .pe-compact .cm-meta { display: none; }
    .pe-compact button.tb-btn.pe-bar-back:has(> svg.ui-icon), .pe-compact button.tb-btn.cm-refresh { width: 32px; padding: 0; justify-content: center; flex: none; }
    .pe-compact button.tb-btn.pe-bar-back > span, .pe-compact button.tb-btn.cm-refresh > span { display: none; }
    .pe-compact .cm-bar-name { flex: 1 1 auto; font-size: 16.5px; padding: 0 4px; }
    .pe-compact .pe-bar-right { gap: 2px; margin-left: 4px; }
    .pe-compact .pe-saved > span, .pe-compact .pe-unsaved {
      position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
    }
    .wa-bar.pe-bar.pe-compact button.primary.save.pe-save { padding: 0 12px; margin: 0 2px; }
    .cm-crumb { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
    button.cm-back {
      display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 8px 0 4px; border-radius: 999px; cursor: pointer;
      font: inherit; font-size: 13px; color: var(--wa-muted); background: transparent; border: 1px solid var(--wa-line-strong);
    }
    button.cm-back:hover:not(:disabled) { color: var(--wa-ink); background: var(--wa-hover); }
    button.cm-back:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.cm-back:disabled { opacity: .45; cursor: default; }
    .cm-cur { font-size: 14px; font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
    .cm-crumbline { display: flex; align-items: center; padding: 10px var(--cf-pad, 16px) 0; }
    .wa-bar.in-head button.primary.save:disabled { opacity: .45; cursor: default; }
    .cm-note {
      display: flex; align-items: center; gap: 10px; margin: 10px var(--cf-pad, 16px) 0; padding: 10px 12px;
      border-radius: var(--wa-r-md, 12px); border: 1px solid var(--wa-line); background: var(--wa-card); font-size: 13px;
    }
    .cm-note > span { flex: 1; min-width: 0; }
    .cm-note.ok { border-color: color-mix(in srgb, var(--wa-green) 40%, transparent); }
    .cm-note.warn { border-color: var(--wa-amber-line); background: var(--wa-amber-bg); }
    .cm-note.err { border-color: color-mix(in srgb, var(--wa-need) 45%, transparent); }
    .cm-link { border: 0; background: none; padding: 0; color: var(--wa-accent); font: inherit; font-size: 13px; cursor: pointer; }
    .cm-link:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 4px; }
    .cm-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      flex: none; min-height: 30px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-sm, 8px);
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap;
    }
    .cm-btn:hover:not(:disabled) { background: var(--wa-hover); }
    .cm-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .cm-btn:disabled { opacity: .5; cursor: default; }
    /* Nothing to list yet: one calm card in the middle. */
    .cm-calm { flex: 1 1 auto; min-height: 280px; display: flex; align-items: center; justify-content: center; padding: 24px 0; }
    .cm-empty {
      display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; max-width: 520px;
      padding: 28px 24px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px); background: var(--wa-card);
    }
    .cm-empty > b { font-size: 15px; }

    /* The list: the framed cameras, then the rest with a picture, each
       group under a head like the Menus tab's (an icon square in its
       colour, the title, how many, a thin line), then the cameras with no
       picture as one row that opens. */
    .cm-groups { display: flex; flex-direction: column; gap: 22px; padding: 4px 2px 12px; }
    .cm-group { display: flex; flex-direction: column; gap: 12px; }
    .cm-ghead { display: flex; align-items: center; gap: 11px; padding: 0 2px; }
    .cm-ghead-ic {
      flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px;
      background: var(--h); color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .22);
    }
    .cm-ghead-ic svg.ui-icon { width: 16px; height: 16px; }
    .cm-ghead-t { margin: 0; font-size: 15px; font-weight: 620; color: var(--wa-ink); }
    .cm-ghead-n { font-size: 13px; color: var(--wa-muted); white-space: nowrap; }
    .cm-ghead-line { flex: 1; min-width: 12px; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--h) 45%, transparent), transparent); }
    .cm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; align-content: start; }
    button.cm-card {
      display: flex; flex-direction: column; min-width: 0; padding: 0; overflow: hidden; text-align: left;
      border-radius: 18px; border: 1px solid var(--wa-line); background: var(--wa-card);
      font: inherit; color: var(--wa-ink); cursor: pointer;
    }
    button.cm-card:hover { border-color: var(--wa-line-strong); background: var(--wa-hover); }
    button.cm-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .cm-card-pic { position: relative; display: block; }
    .cm-card-pic > .cm-pic { border-radius: 0; }
    .cm-badge {
      position: absolute; left: 10px; top: 10px; display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 9px;
      border-radius: 8px; background: rgb(13 16 20 / .8); color: #fff; font-size: 11.5px; font-weight: 600;
    }
    .cm-badge > i { width: 7px; height: 7px; border-radius: 50%; background: var(--wa-hue-green); }
    .cm-card-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 11px 14px 12px; }
    .cm-card-name { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .cm-card-name b { font-size: 14px; font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cm-card-name small { flex: none; margin-left: auto; font-size: 12.5px; color: var(--wa-muted); white-space: nowrap; }
    .cm-card-sub { font-size: 12.5px; color: var(--wa-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* No picture yet: one row with the names, that opens to list them. */
    .cm-nopic { border-radius: 18px; border: 1px solid var(--wa-line); background: var(--wa-card); overflow: hidden; }
    button.cm-nopic-h {
      display: flex; align-items: center; gap: 13px; width: 100%; padding: 12px 16px 12px 14px; border: 0; background: none;
      color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
    }
    button.cm-nopic-h:hover { background: var(--wa-hover); }
    button.cm-nopic-h:focus-visible { outline: none; box-shadow: inset var(--wa-ring); border-radius: 18px; }
    .cm-nopic-t { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1 1 auto; }
    .cm-nopic-t > b { font-size: 14px; font-weight: 600; }
    .cm-nopic-t > small { font-size: 12.5px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cm-nopic-n { flex: none; font-size: 12.5px; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
    .cm-nopic-ch { flex: none; display: inline-flex; color: var(--wa-muted); transition: transform .2s ease-out; }
    .cm-nopic.open .cm-nopic-ch { transform: rotate(90deg); }
    .cm-nopic.open .cm-nopic-t > small { display: none; }
    .cm-nopic-list { display: flex; flex-direction: column; border-top: 1px solid var(--wa-line); }
    button.cm-nopic-row {
      display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 0 16px 0 55px; border: 0; background: none;
      color: var(--wa-ink); font: inherit; font-size: 13.5px; text-align: left; cursor: pointer;
    }
    button.cm-nopic-row + button.cm-nopic-row { border-top: 1px solid var(--wa-line); }
    button.cm-nopic-row:hover { background: var(--wa-hover); }
    button.cm-nopic-row:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
    .cm-nopic-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    button.cm-nopic-row small { flex: none; font-size: 12px; color: var(--wa-muted); }
    .cm-nopic-go { flex: none; display: inline-flex; color: var(--wa-muted); }
    @media (prefers-reduced-motion: reduce) { .cm-nopic-ch { transition: none; } }

    /* A picture well: black, the crop centred in it, the full frame drawn
       inside the crop and clipped by it. */
    .cm-pic {
      position: relative; display: flex; align-items: center; justify-content: center; width: 100%;
      overflow: hidden; border-radius: 6px; background: #000;
    }
    .cm-pic.none, .cm-pic.wait { background: var(--wa-field); }
    .cm-pic.none > span { font-size: 12.5px; color: var(--wa-muted); padding: 0 12px; text-align: center; }
    .cm-crop { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: block; overflow: hidden; }
    .cm-crop > img { position: absolute; display: block; max-width: none; user-select: none; -webkit-user-drag: none; }

    /* The editor: the still and its box on the left, the rest beside it. */
    .cm-edit { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(280px, 1fr); gap: 12px; align-items: start; }
    .cm-side { display: flex; flex-direction: column; gap: 0; min-width: 0; }
    .cm-edit .sec { margin: 0 0 12px; }
    .cm-edit .sec-b { display: flex; flex-direction: column; gap: 8px; }
    .cm-edit .sec-b > .hint { margin: 0; font-size: 12.5px; color: var(--wa-muted); }
    .cm-row { display: flex; flex-wrap: wrap; gap: 8px; }
    /* Room round the still for the corner handles, which reach past it. */
    .cm-stage { display: flex; justify-content: center; padding: 10px 0; }
    .cm-stage-wait { aspect-ratio: 16 / 9; }
    /* The frame hugs the still, so the box's percentages are the still's. */
    .cm-frame { position: relative; display: inline-block; line-height: 0; max-width: 100%; }
    .cm-still { display: block; max-width: 100%; max-height: min(62vh, 620px); border-radius: 6px; user-select: none; -webkit-user-drag: none; }
    .cm-dim { position: absolute; inset: 0; overflow: hidden; border-radius: 6px; pointer-events: none; }
    .cm-hole { position: absolute; box-shadow: 0 0 0 9999px rgba(0, 0, 0, .55); }
    .cm-overlay { position: absolute; inset: 0; }
    .cm-box { position: absolute; border: 2px solid #fff; cursor: move; touch-action: none; }
    .cm-box:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--wa-accent); }
    .cm-handle { position: absolute; width: 28px; height: 28px; margin: -14px 0 0 -14px; touch-action: none; }
    .cm-handle::after {
      content: ""; position: absolute; left: 6px; top: 6px; width: 16px; height: 16px; border-radius: 50%;
      background: #fff; box-shadow: 0 0 0 1px rgba(0, 0, 0, .35), 0 1px 3px rgba(0, 0, 0, .4);
    }
    .cm-handle.nw { left: 0; top: 0; cursor: nwse-resize; }
    .cm-handle.ne { left: 100%; top: 0; cursor: nesw-resize; }
    .cm-handle.sw { left: 0; top: 100%; cursor: nesw-resize; }
    .cm-handle.se { left: 100%; top: 100%; cursor: nwse-resize; }
    select.cm-select { width: 100%; min-width: 0; }
    .cm-to { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; font-size: 12px; color: var(--wa-muted); }
    label.cm-check { display: flex; align-items: center; gap: 10px; font-size: 13px; cursor: pointer; }
    label.cm-check:has(input:disabled) { color: var(--wa-muted); cursor: default; }
    .cm-result { font-size: 13px; }
    .cm-result.ok { color: var(--wa-green); }
    .cm-result.err { color: var(--wa-need); }

    /* The alert previews: the notification's own black card, on either skin. */
    .cm-previews { flex-direction: row !important; flex-wrap: wrap; align-items: flex-start; justify-content: center; gap: 16px !important; }
    figure.cm-alert { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
    figure.cm-alert.phone { width: 260px; max-width: 100%; }
    figure.cm-alert.watch { width: 176px; }
    figure.cm-alert figcaption { font-size: 11.5px; color: var(--wa-muted); }
    .cm-alert-card {
      display: flex; flex-direction: column; gap: 2px; width: 100%; padding: 12px; border-radius: 20px;
      background: #000; color: #fff; border: 1px solid rgba(255, 255, 255, .18);
    }
    .watch .cm-alert-card { padding: 9px; border-radius: 24px; }
    .cm-alert-card > b { font-size: 15px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .watch .cm-alert-card > b { font-size: 13.5px; }
    .cm-alert-card > span:not(.cm-pic):not(.cm-alert-done) { font-size: 13px; color: rgba(255, 255, 255, .5); margin-bottom: 6px; }
    .watch .cm-alert-card > span:not(.cm-pic):not(.cm-alert-done) { font-size: 11.5px; }
    .cm-alert-card .cm-pic { border-radius: 12px; }
    .cm-alert-card .cm-pic.none, .cm-alert-card .cm-pic.wait { background: #1c1c1e; }
    .cm-alert-done {
      margin-top: 8px; padding: 8px 0; text-align: center; border-radius: 14px; font-size: 14px; font-weight: 600;
      color: rgba(255, 255, 255, .85); background: rgba(255, 255, 255, .1);
    }
    .watch .cm-alert-done { font-size: 13px; padding: 6px 0; }

    @container (max-width: 820px) {
      .cm-edit { grid-template-columns: minmax(0, 1fr); }
    }
    :host([narrow]) { --cf-pad: 12px; }
  `,re]}};h([T({attribute:!1})],l.prototype,"hass",2),h([T({type:Boolean,reflect:!0})],l.prototype,"narrow",2),h([T({attribute:!1})],l.prototype,"barHost",2),h([T({attribute:!1})],l.prototype,"devices",2),h([f()],l.prototype,"cameras",2),h([f()],l.prototype,"unsupported",2),h([f()],l.prototype,"loading",2),h([f()],l.prototype,"loadError",2),h([f()],l.prototype,"note",2),h([f()],l.prototype,"saving",2),h([f()],l.prototype,"testing",2),h([f()],l.prototype,"testLine",2),h([f()],l.prototype,"testTo",2),h([f()],l.prototype,"noPictureOpen",2),h([f()],l.prototype,"topMenuOpen",2),h([f()],l.prototype,"hostWidth",2);customElements.get("wa-cameras-editor")||customElements.define("wa-cameras-editor",l);export{De as CAMERAS_EMPTY_TEXT,Le as CAMERAS_UPDATE_TEXT,l as WaCamerasEditor,Pe as cameraGroups,q as camerasLead,Ce as framedCountText,ze as noPictureNames};
