import{c as u}from"./chunk-IFLZQ23H.js";import{kh as s}from"./chunk-YYQLKL2J.js";import{b as h,f as a,i as l}from"./chunk-6ZDBXU6B.js";var f="Hidden here",z="Not shared";function L(e){let n=e.lines.length===0?void 0:e.add??e.change;return a`<section class="hl-group" data-group=${e.key} aria-label=${e.title} style=${`--h:${e.hue}`}>
    <div class="hl-head">
      <h3 class="hl-title">${e.title}</h3>
      ${e.noCount===!0?l:a`<span class="hl-n">${e.lines.length}</span>`}
      ${n===void 0?l:a`<button type="button" class="hl-change" title=${n.title} @click=${n.onClick}>${n===e.add?s("plus"):l}${n.label}${n===e.add?l:s("right")}</button>`}
      ${e.strip===!0&&e.lines.length>0?a`<button type="button" class="hl-all" hidden @click=${b}>
          <span class="more">See all ${e.lines.length}</span><span class="less">Show less</span>${s("right")}</button>`:l}
    </div>
    ${e.sub===void 0?l:a`<p class="hl-sub">${e.sub}</p>`}
    ${e.under??l}
    ${e.lines.length===0?a`<div class="hl-empty hl-box"><p>${e.empty}</p>${e.add===void 0?l:a`<button type="button" class="hl-add" title=${e.add.title} @click=${e.add.onClick}>${s("plus")}${e.add.label}</button>`}</div>`:a`<ol class="hl-lines ${e.strip===!0?"strip":""}" style=${`${e.cell===void 0?"":`--hl-cell:${e.cell}px;`}${e.pictureBox===void 0?"":`--hl-pic-h:${e.pictureBox}px;`}`}
          @dragover=${i=>e.zone?.onOver(i)} @drop=${i=>e.zone?.onDrop(i)}
          >${u(e.lines,i=>i.key,(i,r)=>y(i,r,e.strip===!0&&e.numbered!==!1))}</ol>`}
  </section>`}function b(e){let n=e.currentTarget.closest(".hl-group");n!==null&&(n.toggleAttribute("data-all"),c(n))}var v=2;function w(e,n,i){let r=Math.max(1,e)*v;return{shown:i?n:Math.min(n,r),more:n>r}}var g=new WeakSet,x=typeof ResizeObserver=="function"?new ResizeObserver(e=>{for(let n of e){let i=n.target.closest(".hl-group");i!==null&&c(i)}}):void 0;function c(e){let n=e.querySelector(":scope > .hl-lines.strip"),i=e.querySelector(":scope > .hl-head > .hl-all");if(n===null)return;let r=getComputedStyle(n).gridTemplateColumns.split(" ").filter(t=>t!==""&&t!=="none").length,o=[...n.children].filter(t=>t.classList.contains("hl-line")),{shown:d,more:p}=w(r,o.length,e.hasAttribute("data-all"));o.forEach((t,m)=>t.toggleAttribute("data-over",m>=d)),i!==null&&(i.hidden=!p)}function T(e){for(let n of e.querySelectorAll(".hl-group")){c(n);let i=n.querySelector(":scope > .hl-lines.strip");i!==null&&x!==void 0&&!g.has(i)&&(g.add(i),x.observe(i))}}function y(e,n,i){let r=e.action,o=e.drag,d=e.remove,p=["hl-line",e.hidden===!0?"hid":"",o?.on===!0?"drags":"",o?.dragging===!0?"dragging":""].filter(t=>t!=="").join(" ");return a`<li class=${p} data-line=${e.key} draggable=${o?.on===!0?"true":"false"}
    @dragstart=${t=>o?.onStart(t)} @dragover=${t=>o?.onOver(t)}
    @drop=${t=>o?.onDrop(t)} @dragend=${()=>o?.onEnd()}>
    ${i?a`<span class="hl-i" aria-hidden="true">${n+1}</span>`:l}
    ${o===void 0?l:a`<span class="hl-grip" tabindex=${o.on?"0":"-1"} role="button"
      aria-label=${`Move ${e.name}. Alt and the arrow keys move it.`} title=${o.on?"Drag to change the order":""}
      @keydown=${t=>o.onKey(t)}>${s("grip")}</span>`}
    ${d===void 0?l:a`<button type="button" class="hl-rm" title=${d.title} aria-label=${d.title} ?disabled=${d.busy===!0}
      @click=${t=>{t.stopPropagation(),d.onClick()}}>${s("close")}</button>`}
    ${e.picture===void 0?l:a`<span class="hl-pic">${e.ink===!0?a`<span class="hl-ink">${e.picture}</span>`:e.picture}</span>`}
    <span class="hl-t">
      <b class="hl-name">${e.name}</b>
      ${e.detail===void 0&&e.hidden!==!0&&e.tag===void 0?l:a`<small class="hl-detail">
        ${e.hidden===!0?a`<em class="hl-tag">${f}</em>`:l}
        ${e.tag===void 0?l:a`<em class="hl-tag own">${e.tag}</em>`}
        ${e.detail??l}</small>`}
    </span>
    ${r===void 0?l:r.href!==void 0?a`<a class="hl-edit" href=${r.href} title=${r.title} aria-label=${r.title} draggable="false"
          @click=${t=>{t.button!==0||t.metaKey||t.ctrlKey||t.shiftKey||t.altKey||(t.preventDefault(),r.onClick())}}><span class="hl-pen" aria-hidden="true">${s(r.label==="Edit"?"pencil":"right")}</span></a>`:a`<button type="button" class="hl-edit" title=${r.title} aria-label=${r.title} draggable="false" @click=${r.onClick}><span class="hl-pen" aria-hidden="true">${s(r.label==="Edit"?"pencil":"right")}</span></button>`}
  </li>`}var D=h`
  .hl-groups { display: flex; flex-direction: column; gap: 34px; }
  .hl-group { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .hl-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .hl-title { margin: 0; font-size: 19px; font-weight: 600; letter-spacing: -.01em; color: var(--wa-ink); }
  .hl-n { font-size: 14px; font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  .hl-sub { margin: -6px 0 2px; font-size: 13.5px; line-height: 1.4; color: var(--wa-muted); }
  .hl-change {
    display: inline-flex; align-items: center; gap: 5px; margin-left: 4px; flex: none; height: 30px; padding: 0 12px 0 10px;
    border-radius: 999px; border: 1px solid var(--wa-line-strong); background: none; color: var(--wa-ink); font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  }
  /* See all: at the head's far end, in the main colour's ink. */
  .hl-all {
    display: inline-flex; align-items: center; gap: 3px; margin-left: auto; flex: none; height: 30px; padding: 0 6px 0 10px;
    border: 0; border-radius: 999px; background: none; font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer;
    color: var(--wa-primary-text, var(--wa-green));
  }
  .hl-all[hidden] { display: none; }
  .hl-all svg { width: 14px; height: 14px; transition: transform .15s ease; }
  .hl-all:hover { background: var(--wa-hover); }
  .hl-all:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hl-group:not([data-all]) .hl-all .less, .hl-group[data-all] .hl-all .more { display: none; }
  .hl-group[data-all] .hl-all svg { transform: rotate(-90deg); }
  .hl-line[data-over] { display: none; }
  .hl-change svg { width: 13px; height: 13px; }
  .hl-change:hover { background: var(--wa-hover); }
  .hl-change:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hl-empty { margin: 0; padding: 10px 12px; border-radius: 14px; border: 1px dashed var(--wa-line-strong); font-size: 12.5px; color: var(--wa-muted); }
  /* The line over the groups, as far from them as they are from each other. */
  .hl-seed-wait { margin-bottom: 18px; }
  /* An empty box: what is missing and, centered under it, the one button that
     goes to set it up. */
  .hl-box { display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 14px; text-align: center; }
  .hl-box p { margin: 0; }
  .hl-add {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 28px; padding: 0 13px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
  }
  .hl-add svg { width: 13px; height: 13px; }
  .hl-add:hover { background: var(--wa-hover); }
  .hl-add:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hl-lines { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 6px; }
  .hl-lines.strip { grid-template-columns: repeat(auto-fill, minmax(var(--hl-cell, 150px), 1fr)); gap: 14px; }
  .hl-line {
    display: flex; align-items: center; gap: 10px; min-width: 0; padding: 7px 8px 7px 10px; border-radius: 16px;
    border: 1px solid var(--wa-line); background: var(--wa-card); box-shadow: var(--wa-shadow-card, none);
  }
  .hl-lines.strip .hl-line { flex-direction: column; align-items: stretch; gap: 8px; padding: 10px; position: relative; }
  /* --hl-pic-h: every picture in the strip stands in a box this tall, so the
     names under them line up whatever each shape's proportions. */
  .hl-lines.strip .hl-pic { align-self: center; min-height: var(--hl-pic-h, 0); }
  /* A complication's picture stands in a paper well the card's width, so
     the cards line up whatever each shape's size, and a shape with a small
     or empty picture still has a place. */
  .hl-group[data-group="complications"] .hl-lines.strip .hl-pic {
    align-self: stretch; box-sizing: content-box; padding: 8px 6px; border-radius: 10px; background: var(--wa-well);
  }
  .hl-ink { display: inline-flex; align-items: center; justify-content: center; max-width: 100%; box-sizing: border-box; padding: 7px 14px; border-radius: 999px; background: #0c0d0f; overflow: hidden; }
  .hl-line.hid .hl-pic, .hl-line.hid .hl-name { opacity: 0.5; }
  .hl-i { position: absolute; top: 6px; left: 8px; font-size: 11px; font-weight: 600; color: var(--wa-muted); }
  .hl-pic { display: inline-flex; flex: none; align-items: center; justify-content: center; }
  .hl-t { display: flex; flex-direction: column; gap: 1px; flex: 1 1 auto; min-width: 0; }
  .hl-name { font-size: 14px; font-weight: 600; color: var(--wa-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hl-detail { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 13px; color: var(--wa-muted); }
  .hl-tag { font-style: normal; font-size: 10.5px; font-weight: 600; padding: 0 5px; border-radius: 7px; border: 1px solid var(--wa-line); color: var(--wa-muted); }
  /* The whole card opens it: the button lies over the card, under the grip
     and the remove button, and shows a pencil while the pointer is on it. */
  .hl-edit {
    position: absolute; inset: 0; z-index: 0; display: block; padding: 0; margin: 0; border: 0; border-radius: inherit;
    background: none; font: inherit; cursor: pointer; text-decoration: none; color: var(--wa-ink);
  }
  .hl-pen {
    position: absolute; right: 8px; bottom: 8px; width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center;
    background: var(--wa-card); border: 1px solid var(--wa-line-strong); opacity: 0; transition: opacity .12s ease;
  }
  .hl-pen svg { width: 14px; height: 14px; }
  .hl-lines:not(.strip) .hl-pen { top: 50%; bottom: auto; transform: translateY(-50%); }
  .hl-line:hover .hl-pen, .hl-edit:focus-visible .hl-pen { opacity: 1; }
  .hl-line:has(.hl-edit):hover { border-color: var(--wa-line-strong); background: var(--wa-hover); }
  .hl-edit:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hl-grip, .hl-rm { z-index: 1; }
  .hl-lines:not(.strip) .hl-grip { position: relative; }
  /* Order and take off. The grip always shows; the remove button shows
     while the pointer or the focus is on the line, and always on a screen
     with no hover. The drop lands on the side the line is drawn on. */
  .hl-line { position: relative; }
  .hl-line.drags { cursor: grab; }
  /* The dragged line's slot, where it would land: an empty dashed place in
     the accent, the card itself faint inside it. */
  .hl-line.dragging {
    border-style: dashed; border-color: var(--wa-accent);
    background: color-mix(in srgb, var(--wa-accent) 7%, var(--wa-card));
  }
  .hl-line.dragging > * { opacity: .25; }
  .hl-lines:has(.hl-line.dragging) .hl-rm { opacity: 0; }
  .hl-grip {
    display: inline-flex; align-items: center; justify-content: center; flex: none; width: 18px; height: 22px; border-radius: 5px;
    color: var(--wa-muted); cursor: grab;
  }
  .hl-grip svg { width: 14px; height: 14px; }
  .hl-grip:hover { color: var(--wa-ink); background: var(--wa-hover); }
  .hl-grip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* Under the number, in the card's left margin, clear of the picture. */
  .hl-lines.strip .hl-grip { position: absolute; top: 24px; left: 3px; z-index: 1; }
  .hl-rm {
    display: inline-flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; padding: 0;
    border-radius: 8px; border: 1px solid var(--wa-line); background: var(--wa-card); color: var(--wa-muted); cursor: pointer;
    opacity: 0; transition: opacity .12s ease;
  }
  .hl-rm svg { width: 13px; height: 13px; }
  .hl-line:hover .hl-rm, .hl-line:focus-within .hl-rm { opacity: 1; }
  .hl-rm:hover:not(:disabled) { color: var(--wa-need); border-color: color-mix(in srgb, var(--wa-need) 50%, var(--wa-line)); }
  .hl-rm:focus-visible { outline: none; box-shadow: var(--wa-ring); opacity: 1; }
  .hl-rm:disabled { cursor: progress; opacity: .5; }
  @media (hover: none) { .hl-rm { opacity: 1; } }
  .hl-lines.strip .hl-rm { position: absolute; top: 4px; right: 4px; z-index: 1; }
  .hl-lines:not(.strip) .hl-rm { order: 9; }
  .hl-note { margin: 0; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--wa-line); font-size: 12.5px; color: var(--wa-muted);
    display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
  .hl-note.warn { color: var(--wa-amber); border-color: var(--wa-amber-line, var(--wa-line)); }
  .hl-note.err { color: var(--wa-need); border-color: color-mix(in srgb, var(--wa-need) 40%, var(--wa-line)); }
  .hl-note button { padding: 0; border: 0; background: none; font: inherit; font-weight: 600; color: var(--wa-ink); cursor: pointer;
    text-decoration: underline; text-underline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .hl-rm { transition: none; } }
  @media (hover: none) { .hl-pen { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .hl-pen, .hl-all svg { transition: none; } }
`,S=h`
  .ha { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
  .ha-head { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; }
  .ha-head-t { flex: 1 1 320px; min-width: 0; }
  .ha-head-t h2 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 24px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; color: var(--wa-ink); }
  .ha-head-t p { margin: 4px 0 0; font-size: 13px; color: var(--wa-muted); }
  .ha-search { flex: 0 1 320px; }
  .ha-part { display: flex; flex-direction: column; gap: 8px; min-width: 0; position: relative; }
  .ha-part-head { display: flex; align-items: center; gap: 8px; }
  .ha-part-head h3 { margin: 0; font-size: 14px; font-weight: 600; color: var(--wa-ink); }
  .ha-ic {
    display: inline-flex; align-items: center; justify-content: center; flex: none; width: 28px; height: 28px; border-radius: 10px;
    border: 1px solid var(--h, var(--wa-line)); color: var(--wa-ink);
  }
  .ha-ic svg { width: 15px; height: 15px; }
  .ha-still { cursor: default; }
  .ha-lock { display: inline-flex; color: var(--wa-muted); }
  .ha-lock svg { width: 14px; height: 14px; }
  .hb-lineup { margin-top: 4px; }
`;export{z as a,L as b,T as c,D as d,S as e};
