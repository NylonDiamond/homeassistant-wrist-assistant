import{a as c}from"./stacks-chunk-SYYAEMMZ.js";import{Lh as s}from"./stacks-chunk-O7Z7VFVW.js";import{b as d,f as i,i as t}from"./stacks-chunk-LCNNL3CX.js";var g="Hidden here",b="Not shared";function v(e,p=!1,r="stack"){if(r==="shelf")return i`<section class="hl-group hl-shelf" data-group=${e.key} data-kind=${e.key} aria-label=${e.title} style=${`--h:${e.hue}`}>
      <div class="hl-shelf-h">
        <h3 class="hl-title">${e.title}${e.noCount?t:i`<span class="hl-n">${e.lines.length}</span>`}</h3>
        ${e.change===void 0?t:i`<button type="button" class="hl-open" title=${e.change.title} @click=${e.change.onClick}>${e.change.label}${s("right")}</button>`}
      </div>
      ${x(e)}
    </section>`;let n=e.lines.slice(0,3),a=r==="row";return i`<details class=${a?"collection hl-row":"collection"} data-kind=${e.key} data-count=${n.length} ?open=${p} style=${`--tint:${e.hue}`}>
    <summary>
      <span class="art" aria-hidden="true" inert>
        ${a||n[0]?.picture===void 0?i`<span class="stamp">${s(e.icon)}</span>`:n.map(l=>i`<span class="piece"><span class="imprint">${l.picture}</span></span>`)}
      </span>
      <span class="hl-copy">
        <span class="hl-title" role="heading" aria-level="3">${e.title}${e.noCount?t:i`<span class="hl-n">${e.lines.length}</span>`}</span>
        <span class="samples">${n.length?e.lines.map(l=>l.name).join(", "):e.empty}</span>
      </span>
      <span class="turn" aria-hidden="true">${s("right")}</span>
    </summary>
    <section class="hl-group reveal" data-group=${e.key} aria-label=${e.title} style=${`--h:${e.hue}`}>
      ${a&&e.change!==void 0?i`<div class="hl-head"><button type="button" class="hl-open" title=${e.change.title} @click=${e.change.onClick}>${e.change.label}${s("right")}</button></div>`:t}
      ${x(e,!a)}
    </section>
  </details>`}function x(e,p=!1){let r=e.add,n=p&&r===void 0?e.change:void 0,a=r===void 0||e.strip!==!0?t:i`<li class="hl-line hl-new"><button type="button" class="hl-new-btn" title=${r.title} @click=${r.onClick}>
        <span class="hl-new-ic" aria-hidden="true">${s("plus")}</span><span>${r.label}</span></button></li>`;return i`${n===void 0?t:i`<div class="hl-head"><button type="button" class="hl-change" title=${n.title} @click=${n.onClick}>${n.label}${s("right")}</button></div>`}
      ${p&&e.sub!==void 0?i`<p class="hl-sub">${e.sub}</p>`:t}
      ${e.under??t}
      ${e.lines.length===0&&e.strip!==!0?i`<div class="hl-empty hl-box"><p>${e.empty}</p>${r===void 0?t:i`<button type="button" class="hl-add" title=${r.title} @click=${r.onClick}>${s("plus")}${r.label}</button>`}</div>`:i`${e.lines.length===0?i`<p class="hl-empty-line">${e.empty}</p>`:t}<ol class="hl-lines ${e.strip===!0?"strip":""}" style=${`${e.cell===void 0?"":`--hl-cell:${e.cell}px;`}${e.pictureBox===void 0?"":`--hl-pic-h:${e.pictureBox}px;`}`}
            @dragover=${l=>e.zone?.onOver(l)} @drop=${l=>e.zone?.onDrop(l)}
            >${c(e.lines,l=>l.key,(l,h)=>u(l,h,e.strip===!0&&e.numbered!==!1))}${a}</ol>`}`}function u(e,p,r){let n=e.action,a=e.drag,l=e.remove,h=["hl-line",e.hidden===!0?"hid":"",a?.on===!0?"drags":"",a?.dragging===!0?"dragging":""].filter(o=>o!=="").join(" ");return i`<li class=${h} data-line=${e.key} draggable=${a?.on===!0?"true":"false"}
    @dragstart=${o=>a?.onStart(o)} @dragover=${o=>a?.onOver(o)}
    @drop=${o=>a?.onDrop(o)} @dragend=${()=>a?.onEnd()}>
    ${r?i`<span class="hl-i" aria-hidden="true">${p+1}</span>`:t}
    ${a===void 0?t:i`<span class="hl-grip" tabindex=${a.on?"0":"-1"} role="button"
      aria-label=${`Move ${e.name}. Alt and the arrow keys move it.`} title=${a.on?"Drag to change the order":""}
      @keydown=${o=>a.onKey(o)}>${s("grip")}</span>`}
    ${l===void 0?t:i`<button type="button" class="hl-rm" title=${l.title} aria-label=${l.title} ?disabled=${l.busy===!0}
      @click=${o=>{o.stopPropagation(),l.onClick()}}>${s("close")}</button>`}
    ${e.picture===void 0?t:i`<span class="hl-pic">${e.ink===!0?i`<span class="hl-ink">${e.picture}</span>`:e.picture}</span>`}
    <span class="hl-t">
      <b class="hl-name">${e.name}</b>
      ${e.detail===void 0&&e.hidden!==!0&&e.tag===void 0?t:i`<small class="hl-detail">
        ${e.hidden===!0?i`<em class="hl-tag">${g}</em>`:t}
        ${e.tag===void 0?t:i`<em class="hl-tag own">${e.tag}</em>`}
        ${e.detail??t}</small>`}
    </span>
    ${n===void 0?t:n.href!==void 0?i`<a class="hl-edit" href=${n.href} title=${n.title} aria-label=${n.title} draggable="false"
          @click=${o=>{o.button!==0||o.metaKey||o.ctrlKey||o.shiftKey||o.altKey||(o.preventDefault(),n.onClick())}}><span class="hl-pen" aria-hidden="true">${s(n.label==="Edit"?"pencil":"right")}</span></a>`:i`<button type="button" class="hl-edit" title=${n.title} aria-label=${n.title} draggable="false" @click=${n.onClick}><span class="hl-pen" aria-hidden="true">${s(n.label==="Edit"?"pencil":"right")}</span></button>`}
  </li>`}var y=d`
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
  /* The last card of a strip: New page and the like, as big as the cards
     beside it, dashed, its plus in a soft disc. */
  .hl-line.hl-new { padding: 0; border-style: dashed; border-color: var(--wa-line-strong); background: none; box-shadow: none; }
  button.hl-new-btn {
    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 120px;
    width: 100%; padding: 14px; border: 0; border-radius: inherit; background: none; cursor: pointer;
    font: inherit; font-size: 14px; font-weight: 600; color: var(--wa-ink);
  }
  .hl-new-ic {
    width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
    background: color-mix(in srgb, var(--wa-primary-bg) 18%, transparent); color: var(--wa-primary-text, var(--wa-green));
  }
  .hl-new-ic svg { width: 18px; height: 18px; }
  .hl-line.hl-new:hover { border-color: var(--wa-muted); background: var(--wa-hover); }
  button.hl-new-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hl-empty-line { margin: -4px 0 0; font-size: 13.5px; color: var(--wa-muted); }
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
  @media (prefers-reduced-motion: reduce) { .hl-pen { transition: none; } }

  .hl-groups:has(.collection) { gap:0; }
  .collection { position:relative; container-type:inline-size; color:light-dark(var(--wa-ink), #f2f5fb); --stack-caption:light-dark(var(--wa-muted), #a8b0bf); }
  .collection > summary { position:relative; display:flex; align-items:center; gap:22px; min-height:101px; padding:10px 26px 10px 20px; box-sizing:border-box; cursor:pointer; list-style:none; overflow:hidden; }
  .collection > summary::-webkit-details-marker { display:none; }
  .collection > summary:focus-visible { outline:2px solid light-dark(#116958, #6bd5bf); outline-offset:-3px; }
  .collection .hl-copy { display:grid; gap:6px; flex:1; min-width:0; }
  .collection .hl-title { display:flex; align-items:center; gap:10px; font:555 18px/1.2 var(--wa-font); letter-spacing:-.028em; }
  .collection .hl-n { color:var(--stack-caption); font:500 13px/1.5 var(--wa-font); font-variant-numeric:tabular-nums; letter-spacing:0; }
  .collection .samples { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font:400 13.5px/1.45 var(--wa-font); color:var(--stack-caption); }
  .collection .turn { display:grid; place-items:center; flex:none; color:light-dark(var(--wa-muted), #a8b0bf); }
  .collection .turn svg { width:17px; height:17px; }
  .collection[open] .turn { transform:rotate(90deg); }
  .collection .art { pointer-events:none; position:relative; display:grid; place-items:center; width:100px; height:72px; flex:none; }
  .collection .piece { grid-area:1/1; display:grid; place-items:center; border:1px solid #505561; background:#08090c; box-shadow:0 5px 9px #0005; overflow:hidden; border-radius:11px; padding:2px; }
  .collection .imprint { display:grid; place-items:center; zoom:var(--preview-scale,.55); font-style:normal; line-height:0; }
  .collection .piece:first-child { z-index:3; }
  .collection .piece:nth-child(2) { z-index:2; }
  .collection:not([data-kind=pages]):before { content:""; height:1px; background:light-dark(var(--wa-line), #30343c); position:absolute; inset:0 24px auto 142px; }
  .collection .hl-n { padding:1px 7px; border-radius:7px; background:light-dark(var(--wa-field), #2a2e37); color:light-dark(var(--wa-soft), #c4cad5); }
  .collection[data-count="3"] .piece:nth-child(2) { transform:translate(-21px,3px) rotate(-13deg); }
  .collection[data-count="3"] .piece:nth-child(3) { transform:translate(21px,3px) rotate(13deg); }
  .collection[data-count="2"] .piece:first-child { transform:translate(-13px,0) rotate(-7deg); }
  .collection[data-count="2"] .piece:nth-child(2) { transform:translate(15px,1px) rotate(8deg); }
  .collection[data-kind=menus] .piece { border-radius:50%; padding:1px; }
  .collection[data-kind=menus] .imprint { zoom:.42; }
  .collection[data-kind=complications] .imprint { zoom:.58; max-width:114px; max-height:100px; overflow:hidden; }
  .collection[data-kind=complications] .piece { min-width:48px; min-height:44px; }
  .collection .stamp { display:grid; place-items:center; width:42px; height:42px; border-radius:14px; color:var(--tint); background:color-mix(in srgb,var(--tint) 14%,transparent); }
  .collection .stamp svg { width:21px; height:21px; }
  .collection .reveal { padding:12px 18px 22px; }
  .collection .reveal .hl-line:not(.hl-new) { background:light-dark(var(--wa-bg), #101216); }
  .collection .reveal .hl-lines.strip { gap:10px; grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--hl-cell,136px)),1fr)); }
  @media(hover:hover) {
    .collection > summary:hover { background-color:light-dark(var(--wa-hover), #ffffff06); }
    .collection > summary:hover .turn { color:light-dark(var(--wa-ink), #fff); }
    .collection > summary:hover .piece:first-child { translate:0 -4px; }
  }
  @media(prefers-reduced-motion:no-preference) {
    .collection .piece,.collection .turn { transition:translate .22s ease,transform .2s ease; }
  }

  @container(max-width:510px) {
    .collection > summary { padding-inline:10px 13px; gap:10px; min-height:88px; }
    .collection .art { zoom:.74; }
    .collection .hl-title { font-size:16px; gap:6px; }
    .collection .samples { font-size:12px; }
    .collection:not([data-kind=pages]):before { left:92px; }
    .collection .reveal { padding-inline:8px; }
  }
  @container(max-width:510px) {
    .collection .samples { white-space:normal; max-height:3em; }
  }
  @container(max-width:345px) {
    .collection .art { zoom:.58; }
    .collection .hl-title { font-size:15px; }
  }
  @media(min-width:791px) and (max-height:760px) {
    .collection > summary { min-height:92px; padding-block:8px; }
  }
  .collection .hl-sub { margin:0 }
  .collection .stamp { justify-self:center }
  .collection .art { isolation:isolate }
  .collection .hl-title { min-width:0; flex-wrap:wrap }
  .collection .piece { max-width:80px; max-height:74px }
  .collection > summary { border-radius:18px }
  .collection .hl-head { justify-content:flex-end }
`,k=d`
  .hl-shelf { gap: 16px; }
  .hl-shelf-h { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 12px; min-width: 0; }
  .hl-shelf-h .hl-title { margin-right: auto; }
  .hl-shelf-h .hl-title { display: flex; align-items: baseline; gap: 10px; min-width: 0; font: 620 var(--hl-shelf-title, 20px)/1.2 var(--wa-font); letter-spacing: -.02em; }
  .hl-shelf .hl-n, .collection.hl-row .hl-n { padding: 0; border-radius: 0; background: none; color: var(--wa-faint); font: 500 14px/1 var(--wa-font); font-variant-numeric: tabular-nums; }
  button.hl-open {
    margin-left: auto; flex: none; display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 8px 0 10px;
    border: 0; border-radius: 9px; background: none; font: inherit; font-size: 13px; font-weight: 500; color: var(--wa-muted); cursor: pointer;
  }
  button.hl-open svg { width: 13px; height: 13px; }
  button.hl-open:hover { color: var(--wa-ink); background: var(--wa-hover); }
  button.hl-open:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* One row of cards that scrolls sideways when they do not all fit
     (Jesse, 2026-12-19). */
  .hl-shelf .hl-lines.strip {
    grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: var(--hl-cell, 132px); gap: 14px;
    overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin; scroll-snap-type: x proximity;
    margin: 0 -6px; padding: 2px 6px 10px;
  }
  .hl-shelf .hl-lines.strip > .hl-line { scroll-snap-align: start; }
  .hl-shelf .hl-lines.strip .hl-line:not(.hl-new) {
    background: color-mix(in srgb, var(--wa-ink) 3%, var(--wa-card)); border-color: color-mix(in srgb, var(--wa-ink) 8%, transparent);
    box-shadow: 0 14px 26px -20px rgb(0 0 0 / .55);
  }
  .hl-shelf .hl-line.hl-new { border-style: solid; border-color: color-mix(in srgb, var(--wa-ink) 10%, transparent); }

  .collection.hl-row > summary { min-height: 54px; gap: 12px; padding: 8px 14px 8px 12px; border-radius: 14px; }
  .collection.hl-row .art { width: 30px; height: 30px; }
  .collection.hl-row .stamp { width: 30px; height: 30px; border-radius: 9px; color: var(--wa-muted); background: none; box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
  .collection.hl-row .stamp svg { width: 16px; height: 16px; }
  .collection.hl-row .hl-copy { display: flex; align-items: baseline; gap: 10px; }
  .collection.hl-row .hl-title { flex: none; font: 560 14.5px/1.3 var(--wa-font); letter-spacing: -.01em; }
  .collection.hl-row .samples { flex: 1; min-width: 0; font-size: 12.5px; white-space: nowrap; max-height: none; }
  .collection.hl-row .turn svg { width: 15px; height: 15px; }
  .collection.hl-row:before { left: 54px; right: 14px; }
  .collection.hl-row:first-of-type:before { display: none; }
  .collection.hl-row .reveal { padding: 2px 12px 14px; }
  .collection.hl-row .hl-head { justify-content: flex-end; }
  .collection.hl-row .reveal .hl-lines.strip { grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--hl-cell, 120px)), 1fr)); }
  @media (hover: hover) { .collection.hl-row > summary:hover .piece:first-child { translate: none; } }
`,$=d`
  .ha { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
  .ha-head { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 14px; }
  .ha-head-t { flex: 1 1 320px; min-width: 0; }
  .ha-head-t h2 { margin: 0; font-size: 24px; font-weight: 650; line-height: 1.2; letter-spacing: -.02em; color: var(--wa-ink); }
  .ha-head-t p { margin: 3px 0 0; font-size: 13px; color: var(--wa-muted); }
  .ha-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-width: 0; }
  .ha-search.pk-search { flex: 0 1 220px; width: 220px; min-width: 160px; max-width: none; height: 36px; border-radius: 12px; }
  /* Pages | Status pages | Menus: one table at a time. */
  .ha-seg {
    display: inline-flex; flex: none; gap: 2px; padding: 3px; border-radius: 11px;
    border: 1px solid var(--wa-line); background: var(--wa-seg, var(--wa-field, var(--wa-card)));
  }
  .ha-seg-opt {
    height: 28px; padding: 0 12px; border: 0; border-radius: 8px; background: none; font: inherit; font-size: 12.5px;
    color: var(--wa-muted); white-space: nowrap; cursor: pointer;
  }
  .ha-seg-opt:hover { color: var(--wa-ink); }
  .ha-seg-opt.on { background: var(--wa-seg-on, var(--wa-hover)); color: var(--wa-ink); font-weight: 600; }
  .ha-seg-opt:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ha-board[hidden] { display: none; }
  /* The way to the board's own tab, small, over the table; "Saved" shows at
     this row's right. */
  .ha-part.ha-board { gap: 6px; }
  .ha-board-head { display: flex; align-items: center; min-height: 20px; margin-top: -12px; }
  .ha-open {
    display: inline-flex; align-items: center; gap: 3px; padding: 0; border: 0; background: none; font: inherit; font-size: 12px;
    color: var(--wa-muted); cursor: pointer;
  }
  .ha-open svg { width: 12px; height: 12px; }
  .ha-open:hover { color: var(--wa-ink); }
  .ha-open:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 4px; }
  @media (max-width: 640px) {
    .ha-tools { width: 100%; }
    .ha-seg { flex: 1 1 auto; }
    .ha-seg-opt { flex: 1 1 0; padding: 0 8px; }
    .ha-search.pk-search { flex: 1 1 100%; width: auto; }
  }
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
`;export{b as a,v as b,y as c,k as d,$ as e};
