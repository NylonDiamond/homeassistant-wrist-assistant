import{h as E,i as j}from"./stacks-chunk-SZ6NZXIM.js";import{h as v}from"./stacks-chunk-VWFGNHH2.js";import{a as g}from"./stacks-chunk-NHICK6DS.js";import{d as U,g as u}from"./stacks-chunk-EEGWIMY5.js";import{hg as T,ig as H}from"./stacks-chunk-BBBTHWXK.js";import{oa as L,xa as R}from"./stacks-chunk-T22MHD6C.js";import{ga as I,m as y}from"./stacks-chunk-RUVITHB3.js";import{b as W,c as N}from"./stacks-chunk-NGV2FYV3.js";import{a as _,b as x,f as a,g as h,i as s,k as $}from"./stacks-chunk-HLU4S7DW.js";import{f as O,g as D,r as A,u as K}from"./stacks-chunk-347HX2DE.js";var V=W(class extends N{constructor(){super(...arguments),this.key=s}render(e,i){return this.key=e,i}update(e,[i,t]){return i!==this.key&&(U(e),this.key=i),t}});var Ue=32,X="wrist-assistant-panel.board-density.v1",m;function J(e=()=>window.localStorage){if(m!==void 0)return m;try{m=e().getItem(X)==="compact"?"compact":"large"}catch{m="large"}return m}function je(e,i=()=>window.localStorage){m=e;try{i().setItem(X,e)}catch{}}var Y="(max-width: 640px)",C=new Set;function Ve(e,i,t=Z()){return i==="board"&&t&&!C.has(e)?"cards":i}function qe(e,i){i==="board"?C.add(e):C.delete(e)}function Z(){try{return window.matchMedia(Y).matches}catch{return!1}}var z=1800,ee=1500,te=2.2,ne=1900,ie=3.2,oe=900,re=1.5,ae=560,de=.8,q=class{constructor(i,t=!1){this.host=i;this.follow=t;this.wide=!1;this.width=0;this.scale=1;i.addController(this)}hostConnected(){typeof ResizeObserver>"u"||(this.seen=new ResizeObserver(i=>{let t=i[0]?.contentRect.width??0,o=t>=ee,n=t>=ne?ie:o?te:t>=oe?re:t>0&&t<ae?de:1,r=this.follow&&Math.floor(t)!==this.width;this.width=Math.floor(t),!(o===this.wide&&n===this.scale&&!r)&&(this.wide=o,this.scale=n,this.host.requestUpdate())}),this.seen.observe(this.host))}hostDisconnected(){this.seen?.disconnect(),this.seen=void 0}size(i){return Math.round(i*this.scale)}};function Fe(e,i,t){let o=(n,r,d)=>a`<button type="button" class="bd-view-opt ${e===n?"on":""}"
    aria-pressed=${e===n?"true":"false"} title=${d} @click=${()=>{e!==n&&i(n)}}>${r}</button>`;return a`<span class="bd-view" role="group" aria-label=${`How to show the ${t}`}>
    ${o("cards","Pictures",`Every ${t.replace(/s$/,"")} with its picture`)}${o("board","Who has what",`Every ${t.replace(/s$/,"")} as a row, every device as a column`)}
  </span>`}function Xe(e,i){let t=(o,n,r,d)=>a`<button type="button" class="bd-view-opt ${e===o?"on":""}"
    aria-pressed=${e===o?"true":"false"} aria-label=${n} title=${`${n}: ${r.charAt(0).toLowerCase()}${r.slice(1)}`} @click=${()=>{e!==o&&i(o)}}>${d}<span>${n}</span></button>`;return a`<span class="bd-view bd-density" role="group" aria-label="How big the rows are">
    ${t("compact","Compact","Small rows, so more fit on one screen. Hover a picture to see it big.",se)}${t("large","Large","Big rows with big pictures",le)}
  </span>`}var M=e=>a`<svg class="bd-i" viewBox="0 0 16 16" aria-hidden="true">${e}</svg>`,se=M(h`<path d="M2.5 3.5h11M2.5 6.5h11M2.5 9.5h11M2.5 12.5h11"/>`),le=M(h`<rect x="2.5" y="2.5" width="11" height="4.6" rx="1.2"/><rect x="2.5" y="9" width="11" height="4.6" rx="1.2"/>`),G=M(h`<path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5"/>`);function Ye(e,i){return{badge:I(e)?"Update app":"Waiting",text:i}}function Ge(e){if(e.next===void 0||e.shape==="round")return e.title;let i=`${e.next?"Put on":"Take off"} ${e.name}`,t=[...e.hidden?["It is hidden there."]:[],...e.skips===void 0?[]:[e.skips.title]];return t.length===0?i:`${i}. ${t.join(" ")}`}function Qe(e){let i=e.columns.length+1,t=e.density??J(),o=e.wide===!0&&t==="large";return a`<wa-board-frame class="bd-frame ${t} ${o?"wide":""}" style=${`--bd-n:${e.columns.length}`} data-n=${e.columns.length}>
    <div class="bd-pin">
      ${e.pinned??s}
      <div class="bd-head-scroll">
        <div class="bd-head" role="group" aria-label="Devices">
          <div class="bd-hthing">${e.thing}</div>
          ${e.columns.map(n=>he(n,e))}
        </div>
      </div>
      <button type="button" class="bd-more" hidden><span class="bd-more-t"></span>${G}</button>
    </div>
    ${e.legend===void 0?s:pe(e.legend)}
    <div class="bd-scroll">
      <table class="bd ${t} ${o?"wide":""}" aria-label=${e.label}>
        <thead class="bd-thead"><tr>
          <th scope="col" class="bd-thing"><span class="bd-sr">${e.thing}</span></th>
          ${e.columns.map(n=>a`<th scope="col" class="bd-col"><span class="bd-sr">${n.device.name}</span></th>`)}
        </tr></thead>
        ${e.sections.map(n=>a`<tbody class="bd-sect-body" data-section=${n.key}>
          ${n.title===void 0?s:a`<tr class="bd-sect"><th colspan=${i} scope="colgroup">
            <span class="bd-sect-t">${n.title}${n.count===void 0?s:a` <small>${n.count}</small>`}</span>
            ${n.hint===void 0?s:a`<span class="bd-sect-r">${n.hint}</span>`}
            ${n.note===void 0?s:a`<span class="bd-sect-note">${u("info")}<span>${n.note}</span></span>`}
          </th></tr>`}
          ${n.rows.length===0&&n.empty!==void 0?a`<tr class="bd-none"><td colspan=${i}>${n.empty}</td></tr>`:n.rows.map((r,d)=>a`${r.group!==void 0&&r.group!==n.rows[d-1]?.group?ce(r.group,r.groupMark,n.rows.slice(d).findIndex(l=>l.group!==r.group),n.rows.length-d,i):s}${be(r,e,i,t)}`)}
        </tbody>`)}
      </table>
    </div>
    <div class="bd-peek" hidden aria-hidden="true"></div>
    <div class="bd-pop" hidden></div>
  </wa-board-frame>`}function pe(e){return a`<div class="bd-legend">
    <span><span class="bd-legend-box ${e.round===!0?"rd":""}" aria-hidden="true">${e.round===!0?s:E}</span> ${e.tick}</span>
    <span>${G} ${e.device}</span>
    <span>${e.saves}</span>
  </div>`}function ce(e,i,t,o,n){return a`<tr class="bd-group"><th colspan=${n} scope="rowgroup">
    <span class="bd-group-t">${i===void 0?s:a`<span class="bd-group-ic" style=${`--h:${i.color}`} aria-hidden="true">${u(i.icon)}</span>`}${e} <small>${t<0?o:t}</small></span>
  </th></tr>`}function he(e,i){let t=e.device,o=e.blocked;return a`<div class="bd-hcol" style=${e.color===void 0?s:`--dc:${e.color}`}>
    <button type="button" class="bd-dev" title=${`${t.name}. ${i.deviceTitle(t)}`} @click=${()=>i.onDevice(t.ownerId)}>
      <span class="bd-dev-ic" aria-hidden="true">${u(A(t))}</span><span class="bd-col-name">${t.name}</span></button>
    ${o===void 0?s:a`<button type="button" class="bd-upd" title=${o.text} aria-label=${`${o.badge}. ${o.text}`}
      @click=${n=>k(n)?.openNote(n.currentTarget,o.text)}>${o.badge}${u("info")}</button>`}
    <span class="bd-col-n">${e.count}</span>
  </div>`}function be(e,i,t,o){let n=i.columns,r=`bd-row ${e.select?.picked?"picked":""}`,d=o==="compact"?e.peek:void 0,l=p=>{d!==void 0&&k({currentTarget:p})?.showPeek(p,()=>me(e,d()))},c=p=>{d!==void 0&&k(p)?.hidePeek()},w=e.more,b=a`<tr class=${r} data-row=${e.key}>
    <th scope="row" class="bd-thing">
      <span class="bd-thing-in">
        ${e.select===void 0?s:a`<input type="checkbox" class="pk-card-pick" .checked=${e.select.picked}
          ?disabled=${e.select.disabled} aria-label=${e.select.label}
          @click=${p=>{p.stopPropagation(),e.select.onPick(p)}} />`}
        <button type="button" class="bd-open" title=${e.openTitle} @click=${p=>e.onOpen(p)}
          @focusin=${p=>{let f=p.currentTarget;f.matches(":focus-visible")&&l(f.querySelector(".bd-pic")??f)}}
          @focusout=${c}>
          ${e.picture===void 0?s:a`<span class="bd-pic"
            @pointerenter=${p=>{p.pointerType!=="touch"&&l(p.currentTarget)}}
            @pointerleave=${c}>${e.picture}</span>`}
          <span class="bd-nm"><span class="bd-n">${e.name}</span><span class="bd-m">${e.detail}</span></span>
        </button>
        ${e.actions===void 0&&w===void 0?s:a`<span class="bd-row-acts">
          ${e.actions??s}
          ${w===void 0?s:a`<button type="button" class="bd-act" title="More" aria-label=${`More for ${e.name}`} aria-haspopup="menu"
            @click=${p=>{p.stopPropagation(),k(p)?.openMenu(p.currentTarget,`More for ${e.name}`,w)}}>${u("more")}</button>`}
        </span>`}
      </span>
    </th>
    ${n.map((p,f)=>ue(e,e.cells[f],p))}
  </tr>`;return e.ask!==void 0||e.note!==void 0||e.under!==void 0?a`${b}<tr class="bd-under"><td colspan=${t}>
    ${e.ask===void 0?s:j(e.ask)}
    ${e.note===void 0?s:e.note.kind==="ok"?a`<p class="lt-note ok" role="status">${e.note.text}</p>`:a`<p class="lt-note" role="alert">${e.note.text}</p>`}
    ${e.under??s}
  </td></tr>`:b}function ue(e,i,t){let o=t.color===void 0?s:`--dc:${t.color}`,n=i?.chip;if(n===void 0){let d=i?.dashTitle??`Does not fit ${t.device.name}`;return a`<td class="bd-cell ${i?.grey?"grey":""}" style=${o}>
      <span class=${i?.grey?"bd-grey":"bd-dash"} role="img" aria-label=${d} title=${d}></span>
    </td>`}let r=n.shape==="round";return a`<td class="bd-cell" style=${o}>
    <span class="bd-cell-in">
      <button type="button" role="checkbox" class="bd-box ${n.on?"ticked":""} ${r?"rd":""} ${n.busy?"busy":""} ${n.stuck===void 0?"":"stuck"} ${n.hidden?"dim":""}"
        title=${n.title} aria-label=${`${e.name} on ${n.name}`}
        aria-checked=${n.on?"true":"false"} aria-disabled=${n.next===void 0?"true":"false"}
        @click=${d=>{d.stopPropagation(),n.next!==void 0&&i?.onPick?.(n.next)}}><span class="bd-mark" aria-hidden="true">${n.on&&!r?E:s}</span></button>
    </span>
    ${n.hidden&&i?.note===void 0?a`<em class="bd-note">hidden</em>`:s}
    ${i?.note===void 0?s:a`<em class="bd-note ${i.noteWarn?"warn":""}" title=${i.noteTitle??s}>${i.note}</em>`}
  </td>`}function me(e,i){return a`<div class="bd-peek-h"><b>${e.name}</b><span>${e.detail}</span></div>
    <div class="bd-peek-pic">${i.picture}</div>
    ${i.where===void 0?s:a`<div class="bd-peek-w">${i.where}</div>`}
    <div class="bd-peek-k">Click the row to open the editor</div>`}function we(e,i){return e.filter(t=>t.right-i>(t.right-t.left)/2).length}function F(e){return`+${e} ${e===1?"device":"devices"}`}var fe=180,xe=380,ge=typeof HTMLElement>"u"?class{}:HTMLElement;function k(e){return e.currentTarget?.closest?.("wa-board-frame")??null}var B=class extends ge{constructor(){super(...arguments);this.pushed=0;this.onInnerScroll=t=>{let o=this.child(".bd-head-scroll"),n=this.child(".bd-scroll");if(o===null||n===null||t.target!==n&&t.target!==o)return;let r=t.target===n?n:o,d=t.target===n?o:n;Math.abs(r.scrollLeft-this.pushed)>=1&&(this.pushed=r.scrollLeft,d.scrollLeft=r.scrollLeft),this.measure(),this.onOuterScroll()};this.onOuterScroll=()=>{this.hidePeek(),this.closePop(!1)};this.onClick=t=>{let o=this.child(".bd-more");o!==null&&t.composedPath().includes(o)&&this.showMore()};this.onKey=t=>{if(t.key==="Escape"){this.popAnchor!==void 0&&(t.stopPropagation(),this.closePop(!0)),this.hidePeek();return}if(this.popAnchor===void 0||t.key!=="ArrowDown"&&t.key!=="ArrowUp")return;let o=[...this.child(".bd-pop")?.querySelectorAll("[role=menuitem]:not(:disabled)")??[]];if(o.length===0)return;t.preventDefault();let n=o.indexOf(t.composedPath()[0]);o[(n+(t.key==="ArrowDown"?1:-1)+o.length)%o.length]?.focus()};this.onOutside=t=>{let o=this.child(".bd-pop"),n=t.composedPath();o===null||n.includes(o)||this.popAnchor!==void 0&&n.includes(this.popAnchor)||this.closePop(!1)}}static get observedAttributes(){return["class","data-n"]}child(t){return this.querySelector(t)}connectedCallback(){this.addEventListener("scroll",this.onInnerScroll,{capture:!0,passive:!0}),this.addEventListener("click",this.onClick),this.addEventListener("keydown",this.onKey),this.addEventListener("dragstart",this.onOuterScroll),typeof ResizeObserver<"u"&&(this.sized=new ResizeObserver(()=>this.measure()),this.sized.observe(this)),queueMicrotask(()=>this.measure())}disconnectedCallback(){this.removeEventListener("scroll",this.onInnerScroll,{capture:!0}),this.removeEventListener("click",this.onClick),this.removeEventListener("keydown",this.onKey),this.removeEventListener("dragstart",this.onOuterScroll),this.sized?.disconnect(),this.sized=void 0,this.hidePeek(),this.closePop(!1)}attributeChangedCallback(){this.isConnected&&requestAnimationFrame(()=>this.measure())}measure(){let t=this.child(".bd-head-scroll"),o=this.child(".bd-scroll"),n=this.child(".bd-more");if(t===null||o===null||n===null)return;let r=t.getBoundingClientRect().right,d=[...t.querySelectorAll(".bd-hcol")].map(b=>b.getBoundingClientRect()).filter(b=>b.width>0),l=we(d,r);this.toggleAttribute("fades",o.scrollLeft+o.clientWidth<o.scrollWidth-1),n.hidden=l===0;let c=n.querySelector(".bd-more-t"),w=window.matchMedia?.("(max-width: 600px)").matches===!0;c!==null&&(c.textContent=w&&l>0?`+${l}`:F(l)),l>0?n.setAttribute("aria-label",F(l)):n.removeAttribute("aria-label")}showMore(){let t=this.child(".bd-scroll");if(t===null)return;let o=this.child(".bd-hthing")?.offsetWidth??0,n=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches===!0;t.scrollBy({left:Math.max(96,t.clientWidth-o),behavior:n?"auto":"smooth"})}watchOuterScroll(t){let o=this.getRootNode();t&&this.watchedRoot===void 0?(this.watchedRoot=o,o.addEventListener("scroll",this.onOuterScroll,{capture:!0,passive:!0}),window.addEventListener("scroll",this.onOuterScroll,{capture:!0,passive:!0})):!t&&this.watchedRoot!==void 0&&this.popAnchor===void 0&&this.child(".bd-peek")?.hidden!==!1&&(this.watchedRoot.removeEventListener("scroll",this.onOuterScroll,{capture:!0}),window.removeEventListener("scroll",this.onOuterScroll,{capture:!0}),this.watchedRoot=void 0)}showPeek(t,o){clearTimeout(this.peekTimer),this.peekTimer=setTimeout(()=>{let n=this.child(".bd-peek");if(n===null||!t.isConnected)return;let r=t.getBoundingClientRect();$(o(),n),n.style.left=`${Math.max(8,Math.min(r.left,window.innerWidth-250))}px`,window.innerHeight-r.bottom>=xe?(n.style.top=`${r.bottom+8}px`,n.style.bottom=""):(n.style.top="",n.style.bottom=`${Math.max(8,window.innerHeight-r.top+8)}px`),n.hidden=!1,this.watchOuterScroll(!0)},fe)}hidePeek(){clearTimeout(this.peekTimer);let t=this.child(".bd-peek");t!==null&&(t.hidden=!0),this.watchOuterScroll(!1)}openMenu(t,o,n){if(this.popAnchor===t){this.closePop(!0);return}this.openPop(t,a`<div role="menu" aria-label=${o}>${n.map(r=>a`<button type="button" role="menuitem" class="bd-pop-item"
      ?disabled=${r.disabled===!0} title=${r.title??s}
      @click=${()=>{this.closePop(!0),r.onPick()}}>${r.label}</button>`)}</div>`),this.child(".bd-pop")?.querySelector("[role=menuitem]:not(:disabled)")?.focus()}openNote(t,o){if(this.popAnchor===t){this.closePop(!0);return}this.openPop(t,a`<p class="bd-pop-note" role="status">${o}</p>`)}openPop(t,o){let n=this.child(".bd-pop");if(n===null)return;this.closePop(!1),$(o,n),n.hidden=!1;let r=t.getBoundingClientRect(),d=n.offsetWidth,l=n.offsetHeight;n.style.left=`${Math.max(8,Math.min(r.left,window.innerWidth-d-8))}px`,n.style.top=`${r.bottom+l+12>window.innerHeight?Math.max(8,r.top-l-4):r.bottom+4}px`,this.popAnchor=t,t.setAttribute("aria-expanded","true"),t.closest(".bd-row")?.classList.add("pop-open"),this.popRoot=this.getRootNode(),this.popRoot.addEventListener("pointerdown",this.onOutside,!0),this.watchOuterScroll(!0)}closePop(t){let o=this.popAnchor;if(o===void 0)return;this.popAnchor=void 0;let n=this.child(".bd-pop");n!==null&&(n.hidden=!0),o.removeAttribute("aria-expanded"),o.closest(".bd-row")?.classList.remove("pop-open"),this.popRoot?.removeEventListener("pointerdown",this.onOutside,!0),this.popRoot=void 0,this.watchOuterScroll(!1),t&&o.focus()}};typeof customElements<"u"&&!customElements.get("wa-board-frame")&&customElements.define("wa-board-frame",B);var Je=x`
  /* One set of column tracks for the heads and the table, so a head stands
     over its boxes whichever way they scroll. Large: the device columns keep
     one narrow width (--bd-col-w) and the first column takes the rest, so a
     wide screen gives its room to the things' pictures, not to gaps between
     ticks (Jesse, 2026-10-23). Compact: the first column stops at 320 px and
     the device columns share the rest, so a row's box is beside its name. */
  wa-board-frame { display: block; position: relative; min-width: 0; }
  .bd-frame {
    --bd-ground: var(--wa-card); --bd-col-w: 104px; --bd-min-first: 272px;
    --bd-first-track: minmax(0, 1fr); --bd-col-track: var(--bd-col-w);
    --bd-first-w: auto; --bd-cell-w: var(--bd-col-w);
    --bd-width-min: calc(var(--bd-min-first) + var(--bd-n, 0) * var(--bd-col-w));
    --bd-width-max: none;
  }
  .bd-frame.compact {
    --bd-col-w: 96px; --bd-min-first: 320px;
    --bd-first-track: 320px; --bd-col-track: minmax(var(--bd-col-w), 1fr);
    --bd-first-w: 320px; --bd-cell-w: auto;
  }
  @media (max-width: 1100px) {
    .bd-frame.compact { --bd-min-first: 240px; --bd-first-track: 240px; --bd-first-w: 240px; }
  }
  .bd-frame.wide { --bd-col-w: 124px; --bd-min-first: 320px; }
  /* Every board is one rounded card (the new look, 2026-12). Clip, not
     hidden, so the heads still stick under the tab bar. */
  wa-board-frame.bd-frame { border: 1px solid var(--wa-line); border-radius: 18px; background: var(--wa-card); overflow: clip; }

  /* The heads stay on screen while the page scrolls, under the tab bar. */
  .bd-pin { position: sticky; top: var(--bd-pin-top, 0px); z-index: 6; background: var(--bd-ground); }
  .bd-head-scroll { overflow-x: auto; scrollbar-width: none; }
  .bd-head-scroll::-webkit-scrollbar { display: none; }
  .bd-head {
    display: grid; grid-template-columns: var(--bd-first-track) repeat(var(--bd-n, 0), var(--bd-col-track));
    width: 100%; min-width: var(--bd-width-min); max-width: var(--bd-width-max); box-sizing: border-box;
    border-bottom: 1px solid var(--wa-line); background: var(--wa-card);
  }
  .bd-hthing {
    position: sticky; left: 0; z-index: 2; display: flex; align-items: flex-end; padding: 12px 14px 10px;
    background: var(--wa-card); font-size: 12.5px; font-weight: 600; color: var(--wa-ink); opacity: .8;
  }
  /* A device's head: its shape over its name, one button to its page, then
     how many of these it has. */
  .bd-hcol {
    display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 3px; min-width: 0;
    padding: 8px 4px 10px; box-sizing: border-box; text-align: center; color: var(--wa-ink);
  }
  .bd-dev {
    display: flex; flex-direction: column; align-items: center; gap: 6px; max-width: 100%; padding: 6px 6px 4px; box-sizing: border-box;
    border: 0; border-radius: 9px; background: none; font: inherit; color: inherit; cursor: pointer;
  }
  .bd-dev:hover { background: var(--wa-hover); }
  .bd-dev:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .bd-dev-ic { display: inline-flex; color: var(--wa-muted); }
  .bd-dev-ic svg { width: 18px; height: 18px; }
  .bd-dev:hover .bd-dev-ic { color: var(--wa-ink); }
  .bd-i { display: block; width: 13px; height: 13px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .bd-upd {
    display: inline-flex; align-items: center; gap: 4px; height: 18px; padding: 0 6px; box-sizing: border-box; flex: none;
    border-radius: 999px; font: inherit; font-size: 10.5px; font-weight: 600; white-space: nowrap; cursor: pointer;
    color: var(--wa-amber); background: color-mix(in srgb, var(--wa-amber) 12%, transparent);
    border: 1px solid color-mix(in srgb, var(--wa-amber) 40%, transparent);
  }
  .bd-upd svg { width: 11px; height: 11px; flex: none; }
  .bd-upd:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* A narrow board: what is cut off fades at the right, and a button says how
     many devices are past it and goes there. */
  .bd-more {
    position: absolute; right: 4px; bottom: 11px; z-index: 3; display: inline-flex; align-items: center; gap: 4px; height: 23px; padding: 0 8px;
    border-radius: 14px; border: 1px solid var(--wa-line-strong); background: var(--wa-panel, var(--wa-card)); color: var(--wa-ink);
    font: inherit; font-size: 11.5px; font-weight: 600; white-space: nowrap; cursor: pointer;
    box-shadow: -12px 0 12px var(--wa-card);
  }
  .bd-more[hidden] { display: none; }
  /* On a phone the counts sit close under the names: the button goes up to
     the dots' line, over the column it points past, so no count is covered. */
  @media (max-width: 600px) { .bd-more { bottom: auto; top: 8px; } }
  .bd-more:hover { background: var(--wa-hover); }
  .bd-more:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  wa-board-frame[fades] .bd-head-scroll, wa-board-frame[fades] .bd-scroll {
    -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 56px), transparent);
    mask-image: linear-gradient(to right, #000 calc(100% - 56px), transparent);
  }
  /* What a box and a head do, once, under the heads. */
  .bd-legend {
    display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; min-height: 32px; padding: 6px 14px; box-sizing: border-box;
    border-bottom: 1px solid var(--wa-line); font-size: 12px; color: var(--wa-muted);
  }
  .bd-legend span { display: inline-flex; align-items: center; gap: 6px; }
  .bd-legend .bd-i { opacity: .8; }
  .bd-legend-box {
    display: inline-grid; place-items: center; width: 14px; height: 14px; box-sizing: border-box; flex: none; border-radius: 50%;
    background: var(--wa-muted); color: var(--wa-card);
  }
  .bd-legend-box.rd { box-shadow: inset 0 0 0 3px var(--wa-card), 0 0 0 1.5px var(--wa-muted); }
  .bd-legend-box .lt-tick { display: block; width: 10px; height: 10px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }

  .bd-scroll { overflow-x: auto; overflow-y: hidden; max-width: 100%; -webkit-overflow-scrolling: touch; }
  table.bd {
    table-layout: fixed; border-collapse: separate; border-spacing: 0; width: 100%;
    min-width: var(--bd-width-min); max-width: var(--bd-width-max); font-size: 12.5px;
  }
  .bd th, .bd td { padding: 0; text-align: left; font-weight: inherit; }
  /* The column names stay in the table for a screen reader; the strip above
     it is what shows. They hold the columns' widths. */
  .bd-thead th { height: 0; overflow: hidden; border: 0; line-height: 0; }
  .bd-thead .bd-thing { width: var(--bd-first-w); }
  .bd-col { width: var(--bd-cell-w); }
  .bd-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  /* The rows stand on the page's own ground, the first column too, so the
     board reads as one surface under a raised head. */
  .bd .bd-thing { position: sticky; left: 0; z-index: 1; background: var(--bd-ground); }
  /* A long name takes two lines rather than widen its column. */
  .bd-col-name {
    min-width: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
    overflow-wrap: anywhere; line-height: 1.25; font-weight: 550; font-size: 12.5px;
  }
  .bd-col-n { margin-top: auto; font-size: 11.5px; color: var(--wa-muted); font-variant-numeric: tabular-nums; }

  .bd-sect th { padding: 14px 10px 6px; border-bottom: 1px solid var(--wa-line); background: var(--bd-ground); }
  .compact .bd-sect th { padding: 9px 8px 6px; }
  .bd-sect th > * { position: sticky; left: 10px; }
  .bd-sect-t { font-size: 12.5px; font-weight: 600; color: var(--wa-ink); }
  .bd-sect-t small { margin-left: 4px; font-size: 12px; font-weight: 500; color: var(--wa-muted); }
  .bd-sect-r { margin-left: 12px; font-size: 11.5px; color: var(--wa-muted); font-weight: 400; }
  /* What every row of a section shares, once, in place of a column of dashes. */
  .bd-sect-note { display: flex; align-items: center; gap: 6px; margin-top: 4px; width: fit-content; font-size: 11.5px; font-weight: 400; color: var(--wa-muted); }
  .bd-sect-note svg { width: 13px; height: 13px; flex: none; }
  .bd-sect-note b { font-weight: 600; color: var(--wa-ink); }
  .bd-none td { padding: 10px; font-size: 12.5px; color: var(--wa-muted); }
  /* On a phone the first column is narrow, so a row keeps its room for its
     name. Delete is on the card, a phone's first view. */
  @media ${_(Y)} { .bd-row-acts { display: none; } }
  /* A run of rows of one kind inside a section (a shape): its name in
     sentence case after a square in its colour with its glyph, as the Cards
     view heads a shape, with room above it so one kind ends before the next
     begins. */
  .bd-group th { padding: 16px 14px 8px; background: var(--bd-ground); border-bottom: 1px solid var(--wa-line); }
  .bd-group th > * { position: sticky; left: 14px; }
  .bd-group-t { display: inline-flex; align-items: center; gap: 9px; font-size: 13.5px; font-weight: 620; color: var(--wa-ink); }
  .bd-group-t small { font-size: 12.5px; font-weight: 500; color: var(--wa-muted); }
  .bd-group-ic {
    flex: none; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 7px;
    background: var(--h, var(--wa-muted)); color: white; box-shadow: inset 0 1px 0 color-mix(in srgb, white 22%, transparent);
  }
  .bd-group-ic svg { width: 14px; height: 14px; }
  .bd-sect + .bd-group th { padding-top: 10px; }

  .bd-row > * { border-bottom: 1px solid var(--wa-line); }
  .bd-frame tbody:last-of-type > .bd-row:last-child > * { border-bottom: 0; }
  .bd-row:hover > * { background: color-mix(in srgb, var(--wa-hover) 60%, var(--bd-ground)); }
  .bd-row.picked > .bd-thing { box-shadow: inset 3px 0 0 var(--wa-ink); }
  .bd-thing-in { display: flex; align-items: center; gap: 6px; padding: 6px 10px 6px 12px; min-width: 0; }
  /* Trash and "...": out only on the row under the pointer or the keyboard. */
  .bd-row-acts { display: inline-flex; flex: none; align-items: center; gap: 2px; margin-left: auto; opacity: 0; transition: opacity .12s ease-out; }
  .bd-row:hover .bd-row-acts, .bd-row:focus-within .bd-row-acts, .bd-row.pop-open .bd-row-acts { opacity: 1; }
  @media (hover: none) { .bd-row-acts { opacity: 1; } }
  .bd-pic { display: inline-flex; flex: none; }
  /* Compact: 46 px rows, 32 px pictures, a box beside each name. */
  .compact .bd-row { height: 46px; }
  .compact .bd-thing-in { padding: 0 4px 0 12px; gap: 8px; }
  .compact .bd-open { gap: 10px; }
  .compact .bd-pic { align-items: flex-start; justify-content: center; height: 32px; min-width: 32px; max-width: 76px; overflow: hidden; border-radius: 7px; }
  .compact .bd-pic .lr-ring { width: 32px !important; height: 32px !important; }
  .compact.bd .bd-cell { padding: 2px 4px; }
  .compact .bd-box { width: 30px; height: 30px; }
  .compact .bd-mark { width: 22px; height: 22px; }
  .compact .bd-mark .lt-tick { width: 12px; height: 12px; }
  .compact .bd-note { margin-top: 0; font-size: 10px; line-height: 1.1; }
  .bd-open {
    display: flex; align-items: center; gap: 10px; flex: 1 1 auto; min-width: 0; padding: 2px; margin: 0;
    border: 0; border-radius: 8px; background: none; font: inherit; color: var(--wa-ink); text-align: left; cursor: pointer;
  }
  .bd-open:hover .bd-n { text-decoration: underline; text-underline-offset: 2px; }
  .bd-open:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .bd-nm { display: flex; flex-direction: column; min-width: 0; }
  .bd-n { font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bd-m { font-size: 11.5px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .bd .bd-cell { text-align: center; vertical-align: middle; padding: 6px 4px; }
  .bd-cell-in { display: inline-flex; align-items: center; gap: 4px; }
  /* A box is a filled dot in the device's colour with a tick when the thing
     is on that device, an empty dashed ring in that colour when it is not.
     Still a real checkbox button. */
  .bd-box {
    display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 0;
    border: 0; border-radius: 50%; background: none; cursor: pointer;
  }
  .bd-box:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .bd-mark {
    display: grid; place-items: center; width: 26px; height: 26px; box-sizing: border-box; border-radius: 50%;
    border: 1.5px dashed color-mix(in srgb, var(--dc, var(--wa-muted)) 45%, transparent);
    transition: border-color .12s ease-out, box-shadow .12s ease-out;
  }
  .bd-box:hover:not(.stuck):not(.busy):not(.ticked) .bd-mark { border-color: var(--dc, var(--wa-muted)); }
  .bd-box.ticked .bd-mark {
    border: 0; background: var(--dc, var(--wa-accent));
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--dc, var(--wa-accent)) 18%, transparent);
  }
  /* The tick in the filled chip's ink: dark on the dark skin's bright
     colours, white on the light skin's deep ones. */
  .bd-mark .lt-tick { display: block; width: 14px; height: 14px; fill: none; stroke: var(--wa-chip-ink, var(--wa-card)); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
  /* A used menu's dot: the colour ringed in the card's. */
  .bd-box.ticked.rd .bd-mark {
    border: 2px solid var(--dc, var(--wa-accent));
    box-shadow: inset 0 0 0 4px var(--wa-card), 0 0 0 4px color-mix(in srgb, var(--dc, var(--wa-accent)) 18%, transparent);
  }
  .bd-box.ticked.rd { cursor: default; }
  .bd-box.dim .bd-mark { opacity: .5; }
  .bd-box.busy { opacity: .55; cursor: progress; }
  .bd-box.stuck { opacity: .4; cursor: not-allowed; }
  .bd-dash { display: inline-block; width: 12px; height: 2px; border-radius: 1px; background: var(--wa-line-strong); vertical-align: middle; }
  /* A kind of device this kind of thing never goes on: greyed, not 120 bare
     dashes. The section's note says why. */
  .bd .bd-cell.grey {
    padding: 0;
    background: repeating-linear-gradient(135deg, transparent 0 5px, color-mix(in srgb, var(--wa-ink) 6%, transparent) 5px 6px);
  }
  .bd-grey { display: block; width: 100%; height: 100%; min-height: 28px; }
  .bd-note { display: block; margin-top: 1px; font-style: normal; font-size: 10.5px; line-height: 1.2; color: var(--wa-muted); white-space: nowrap; }
  .bd-note.warn { color: var(--wa-need); }

  /* Pictures | Who has what, and Compact | Large. */
  .bd-view { display: inline-flex; flex: none; padding: 3px; border-radius: 10px; background: var(--wa-seg, var(--wa-field)); }
  .bd-view-opt {
    display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 13px; border: 0; border-radius: 7px;
    background: none; font: inherit; font-size: 13.5px; white-space: nowrap; color: var(--wa-muted); cursor: pointer;
  }
  .bd-view-opt svg { width: 13px; height: 13px; }
  .bd-view-opt:hover { color: var(--wa-ink); }
  .bd-view-opt.on { background: var(--wa-seg-on, var(--wa-card)); color: var(--wa-ink); font-weight: 550; }
  .bd-view-opt:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* "Saved" for a moment after a box's write, apart from any Save button. */
  .bd-saved { display: inline-flex; align-items: center; gap: 4px; flex: none; font-size: 12px; color: var(--wa-ok, var(--wa-muted)); }
  .bd-saved svg { width: 13px; height: 13px; }

  .bd-under td { padding: 0 10px 8px; border-bottom: 1px solid var(--wa-line); }
  .bd-under td > * { position: sticky; left: 10px; max-width: min(560px, calc(100vw - 60px)); }
  .bd-under .lt-ask { margin-top: 2px; }
  /* With little room the two sizes are their icons, so the row stays one row. */
  @media (max-width: 1500px) { .bd-density .bd-view-opt span { display: none; } .bd-density .bd-view-opt { padding: 0 11px; } }

  /* A Compact row's big picture, and the small lists, over the page. Outside
     both scrollers, or they would cut these off. */
  .bd-peek {
    position: fixed; z-index: 40; width: 226px; padding: 12px; box-sizing: border-box; pointer-events: none;
    border-radius: 14px; border: 1px solid var(--wa-line-strong); background: var(--wa-card);
    box-shadow: var(--wa-shadow-pop, 0 18px 44px rgba(0, 0, 0, .5));
  }
  .bd-peek[hidden], .bd-pop[hidden] { display: none; }
  .bd-peek-h { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 9px; font-size: 13px; color: var(--wa-ink); }
  .bd-peek-h b { font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bd-peek-h span { flex: none; font-size: 12px; color: var(--wa-muted); }
  .bd-peek-pic { display: grid; place-items: center; }
  .bd-peek-w { margin-top: 9px; font-size: 11.5px; line-height: 1.35; color: var(--wa-muted); }
  .bd-peek-k { margin-top: 3px; font-size: 11px; color: var(--wa-muted); opacity: .75; }
  .bd-pop {
    position: fixed; z-index: 40; min-width: 150px; max-width: 280px; padding: 4px; box-sizing: border-box;
    border-radius: 12px; border: 1px solid var(--wa-line-strong); background: var(--wa-card);
    box-shadow: var(--wa-shadow-pop, 0 8px 24px rgba(0, 0, 0, .35));
  }
  .bd-pop-item {
    display: block; width: 100%; padding: 6px 9px; border: 0; border-radius: 6px; background: none;
    font: inherit; font-size: 12.5px; color: var(--wa-ink); text-align: left; cursor: pointer;
  }
  .bd-pop-item:hover:not(:disabled), .bd-pop-item:focus-visible { outline: none; background: var(--wa-hover); }
  .bd-pop-item:disabled { opacity: .45; cursor: default; }
  .bd-pop-note { margin: 0; padding: 6px 8px; font-size: 12px; line-height: 1.4; color: var(--wa-ink); }
  .bd.wide { font-size: 13.5px; }
  .bd.wide .bd-thing-in { padding: 8px 14px; gap: 10px; }
  .bd.wide .bd-open { gap: 16px; }
  .bd.wide .bd-n { font-size: 15px; }
  .bd.wide .bd-m { font-size: 12.5px; }
  .bd.wide .bd-col-name { font-size: 13px; }
  /* A phone: the first column stays put and narrow while the device
     columns scroll sideways under it. */
  @media (max-width: 640px) {
    .bd-frame, .bd-frame.compact, .bd-frame.wide {
      --bd-col-w: 76px; --bd-min-first: 186px; --bd-first-track: 186px; --bd-col-track: minmax(var(--bd-col-w), 1fr);
      --bd-first-w: 186px; --bd-cell-w: auto;
    }
    .bd-hthing { padding: 8px 6px 10px; }
    .bd-thing-in, .bd.wide .bd-thing-in { padding: 6px; gap: 6px; }
    .bd-open, .bd.wide .bd-open { gap: 8px; }
    .bd-n, .bd.wide .bd-n { font-size: 13px; white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: break-word; }
    .bd-col-name, .bd.wide .bd-col-name { font-size: 11.5px; }
  }
`,Ze=x`
  :host([embedded]) { display: block; }
  :host([embedded]) .bd-frame {
    --bd-col-w: var(--bd-stack-col-w, 112px); --bd-min-first: var(--bd-thing-min, 300px);
    --bd-first-track: minmax(0, 1fr); --bd-col-track: var(--bd-col-w);
    --bd-first-w: auto; --bd-cell-w: var(--bd-col-w); --bd-width-max: none;
  }
  @media (max-width: 640px) {
    :host([embedded]) .bd-frame { --bd-col-w: 78px; --bd-min-first: 150px; --bd-first-track: 150px; --bd-col-track: minmax(78px, 1fr); --bd-first-w: 150px; --bd-cell-w: auto; }
  }
`;function bt(e){return`library:${e.kind}:${e.id}`}function ut(e,i){return e===void 0||i===void 0?e===i:e.kind===i.kind&&e.id.toUpperCase()===i.id.toUpperCase()}function ve(e,i){return{kind:e,revision:i.revision,document:i.document,hash:null,updated_at:null,updated_by:null,delivered_revision:0,delivered_at:null}}async function mt(e,i){let t=await T(e,i.kind,i.id);return{...ve(i.kind,t),...typeof t.name=="string"?{name:t.name}:{},...t.device_kind===void 0?{}:{device_kind:t.device_kind},...t.editable===!1?{editable:!1}:{}}}function wt(e,i,t){return{save:(o,n)=>i!==void 0?i.saveItem(t.kind,t.id,o,n):H(e,t.kind,t.id,o,n),fetch:async()=>{let o=await T(e,t.kind,t.id);return{revision:o.revision,document:o.document}}}}function ft(e,i){if(e!==void 0)return i.kind==="menus"?R(e,i.id)?.revision:L(e,i.kind,i.id)?.revision}function xt(e){return`Delete "${e}"?`}var ye="This device",ke="Every device";function gt(e,i){let t="with every tile and menu slot that opened it";return e<=0?`It is on no device yet. It is deleted, ${t}. ${g}`:e===1?`It is on 1 device. It is deleted, ${t}. ${g}`:i!==void 0?`It is on ${e} devices. ${ye} takes it off ${i} only, and you can tick it again. ${ke} deletes it, ${t}. ${g}`:`It is on ${e} devices. Delete takes it off every device, ${t}. ${g} To take it off one device, untick it instead.`}var Q="wrist-assistant-panel.library.preview-kind.v1";function $e(){try{return globalThis.sessionStorage?.getItem(Q)==="iphone"?"iphone":"watch"}catch{return"watch"}}function Te(e){try{globalThis.sessionStorage?.setItem(Q,e)}catch{}}function vt(e,i,t=[]){let o=r=>({kind:v(e,r.owner_watch_id)?"iphone":"watch",form:K()?r.form:void 0}),n=r=>O(o(r),i);for(let r of t){if(r===void 0)continue;let d=e.find(l=>l.owner_watch_id.toUpperCase()===r.toUpperCase());if(d!==void 0&&n(d))return d.owner_watch_id}return(e.find(r=>D(o(r))===i)??e.find(n))?.owner_watch_id}function yt(e,i){if(e!==void 0)return(i.kind==="menus"?R(e,i.id)?.owners:L(e,i.kind,i.id)?.owners)??[]}function kt(e,i,t){let o=d=>{let l=e.find(c=>c.owner_watch_id.toUpperCase()===d.toUpperCase());return l===void 0?void 0:v(e,l.owner_watch_id)?"iphone":"watch"},n=i.from===void 0?void 0:o(i.from);if(n!==void 0)return n;let r=new Set((t??[]).map(o).filter(d=>d!==void 0));return r.size===1?[...r][0]:$e()}function Le(e){return e==="watch"?h`<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="6.5" y="1" width="7" height="3" rx="1"/><rect x="6.5" y="16" width="7" height="3" rx="1"/><rect x="4" y="3.5" width="12" height="13" rx="3.5"/></svg>`:h`<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="1" width="10" height="18" rx="2.5"/><rect class="pv-notch" x="8" y="2.2" width="4" height="1.2" rx=".6"/></svg>`}function $t(e,i){let t=(o,n)=>{let r=e===o;return a`<button type="button" class="lib-preview-thumb ${o} ${r?"on":""}"
      aria-pressed=${r?"true":"false"} title=${n} aria-label=${n}
      @click=${()=>{r||(Te(o),i(o))}}>${Le(o)}</button>`};return a`<span class="lib-preview" role="group" aria-label="Preview on" title="What this is drawn on. Nothing is changed on any device.">
    <span class="lib-preview-l">Preview on</span>
    ${t("watch","Preview on a watch")}
    ${t("iphone",y("Preview on an iPhone","Preview on a phone"))}
  </span>`}function Tt(e,i,t){return!t||new Set(e.map(r=>v(e,r.owner_watch_id))).size<2?!1:new Set((i??[]).flatMap(r=>{let d=e.find(l=>l.owner_watch_id.toUpperCase()===r.toUpperCase());return d===void 0?[]:[v(e,d.owner_watch_id)]})).size!==1}function Lt(e){return e==="watch"?"iphone":"watch"}function Rt(e,i){let t=e==="watch"?"Watch":y("iPhone","Phone");return i.length===0?`${t} \xB7 on no ${e==="watch"?"watch":y("iPhone","phone")} yet`:`${t} \xB7 ${i.join(", ")}`}function Et(e){return e==="menus"?"Which devices should use this menu?":"Which devices do you want this on?"}function Pt(e,i=Date.now()){return e===void 0||i-e>=z?s:a`${V(e,a`<span class="lib-saved" role="status" style=${`animation-delay:${Math.max(0,z-400-(i-e))}ms`}>Saved</span>`)}`}var St=x`
  /* Preview on, in the strip over the stage beside the watch's size and the
     zoom: the words, then the two thumbnails, the shown one filled in the
     accent. */
  .lib-preview { display: inline-flex; align-items: center; gap: 3px; padding-left: 6px; font-size: 12px; color: var(--wa-muted); white-space: nowrap; }
  .lib-preview-l { margin-right: 3px; }
  .lib-preview-thumb {
    display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 24px; padding: 0;
    border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--wa-muted); cursor: pointer;
  }
  .lib-preview-thumb svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.4; }
  .lib-preview-thumb svg .pv-notch { fill: currentColor; stroke: none; }
  .lib-preview-thumb:hover { color: var(--wa-ink); background: var(--wa-hover); }
  .lib-preview-thumb:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .lib-preview-thumb.on { color: var(--wa-accent, var(--wa-ink)); border-color: color-mix(in srgb, currentColor 45%, transparent); background: color-mix(in srgb, currentColor 14%, transparent); cursor: default; }
  .lib-preview-thumb.on svg { fill: color-mix(in srgb, currentColor 22%, transparent); }
  .lib-preview-thumb.on svg .pv-notch { fill: var(--wa-card); }
  /* Side by side: the edited preview and the other kind's, each under its
     label and over its differences line, watch first. They wrap one under
     the other when the canvas is too narrow for both. */
  .lib-duo { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 18px 28px; width: 100%; }
  .lib-duo-side { display: flex; flex-direction: column; align-items: center; gap: 8px; min-width: 0; }
  .lib-duo-side.watch { order: 0; }
  .lib-duo-side.iphone { order: 1; }
  .lib-duo-l {
    display: inline-flex; align-items: center; gap: 6px; max-width: 100%; font-size: 12.5px; font-weight: 600; color: var(--wa-ink);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .lib-duo-l .lib-duo-tag { font-size: 11px; font-weight: 600; color: var(--wa-muted); }
  .lib-duo-other {
    position: relative; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; border-radius: 12px;
  }
  .lib-duo-other > * { pointer-events: none; }
  .lib-duo-other:hover { box-shadow: 0 0 0 2px color-mix(in srgb, var(--wa-accent, var(--wa-ink)) 45%, transparent); }
  .lib-duo-other:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* The differences line: only what this kind does otherwise. */
  .lib-diff { max-width: 340px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); text-align: center; }
  .lib-mode-tag {
    display: inline-flex; align-items: center; min-height: 22px; padding: 0 8px; border-radius: 999px;
    border: 1px solid var(--wa-line); color: var(--wa-muted); font-size: 11.5px; font-weight: 600;
  }
  /* The device strip under the canvas head (renderBarDevices): framed in
     the accent, the question in bold, the chips a size up from the cards',
     then the count. It wraps when the canvas card is narrow: the chips take
     a line of their own under the question, and only when they cannot all
     fit even that line do the unticked ones fold into "+ Add to a device"
     (the chip row measures it, chip-row.ts). */
  .lib-on {
    display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; min-width: 0; flex: 0 1 auto;
    margin-left: 6px; padding: 5px 12px; border-radius: 10px;
    border: 1px solid color-mix(in srgb, var(--wa-accent, var(--wa-ink)) 40%, transparent);
    background: color-mix(in srgb, var(--wa-accent, var(--wa-ink)) 9%, transparent);
  }
  .lib-on-l { font-size: 13px; font-weight: 700; color: var(--wa-ink); white-space: nowrap; }
  .lib-on-n { font-size: 12px; font-weight: 600; color: var(--wa-muted); white-space: nowrap; }
  .lib-on.none .lib-on-n { color: var(--wa-amber); }
  .lib-on .lt-ticks { flex-direction: row; align-items: center; flex-wrap: wrap; gap: 4px 10px; }
  .lib-on .lt-chips { gap: 6px; }
  .lib-on .lt-chip { height: 28px; padding: 0 11px 0 9px; font-size: 12.5px; border-color: color-mix(in srgb, var(--dc, var(--wa-muted)) 55%, transparent); }
  .lib-on .lt-chip.off { color: var(--wa-ink); }
  .lib-on .lt-box { width: 13px; height: 13px; }
  /* An untick's question (ticks.ts) takes a line of its own under the chips. */
  .lib-on .lt-ask { flex: 1 1 100%; max-width: none; }
  /* Its place under the canvas head, over the stage: the canvas card's
     width, one line when it fits, the question first. */
  .lib-on.over-stage { flex: none; margin: 6px 6px 0; padding: 7px 12px; box-sizing: border-box; }
  .lib-on.over-stage .lt-ticks { flex: 1 1 auto; }
  .lib-on.over-stage .lib-on-n { margin-left: auto; }
  /* "Saved" after the count, fading out once the flash is over. */
  .lib-saved {
    font-size: 12px; font-weight: 600; color: var(--wa-green); white-space: nowrap;
    animation: lib-saved-out .4s ease-in forwards;
  }
  @keyframes lib-saved-out { to { opacity: 0; } }
`;export{V as a,Ue as b,J as c,je as d,Ve as e,qe as f,q as g,Fe as h,Xe as i,Ye as j,Ge as k,Qe as l,Je as m,Ze as n,bt as o,ut as p,mt as q,wt as r,ft as s,xt as t,ye as u,ke as v,gt as w,Te as x,vt as y,yt as z,kt as A,$t as B,Tt as C,Lt as D,Rt as E,Et as F,Pt as G,St as H};
