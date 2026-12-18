import{c as h}from"./chunk-BF65ZOIL.js";import{kh as l}from"./chunk-MJEJNSUS.js";import{b as p,f as i,i as t}from"./chunk-6ZDBXU6B.js";var g="Hidden here",v="Not shared";function w(e){return i`<section class="hl-group" data-group=${e.key} aria-label=${e.title} style=${`--h:${e.hue}`}>
    <div class="hl-head">
      <span class="hl-chip" aria-hidden="true">${l(e.icon)}</span>
      <h3 class="hl-title">${e.title}</h3>
      ${e.noCount===!0?t:i`<span class="hl-n">${e.lines.length}</span>`}
      ${e.sub===void 0?t:i`<span class="hl-sub">${e.sub}</span>`}
      ${e.change===void 0?t:i`<button type="button" class="hl-change" title=${e.change.title} @click=${e.change.onClick}>${e.change.label}${l("right")}</button>`}
    </div>
    ${e.under??t}
    ${e.lines.length===0?i`<div class="hl-empty hl-box"><p>${e.empty}</p>${e.add===void 0?t:i`<button type="button" class="hl-add" title=${e.add.title} @click=${e.add.onClick}>${l("plus")}${e.add.label}</button>`}</div>`:i`<ol class="hl-lines ${e.strip===!0?"strip":""}" style=${`${e.cell===void 0?"":`--hl-cell:${e.cell}px;`}${e.pictureBox===void 0?"":`--hl-pic-h:${e.pictureBox}px;`}`}
          @dragover=${r=>e.zone?.onOver(r)} @drop=${r=>e.zone?.onDrop(r)}
          >${h(e.lines,r=>r.key,(r,d)=>u(r,d,e.strip===!0&&e.numbered!==!1))}</ol>`}
  </section>`}function u(e,r,d){let o=e.action,a=e.drag,s=e.remove,c=["hl-line",e.hidden===!0?"hid":"",a?.on===!0?"drags":"",a?.dragging===!0?"dragging":""].filter(n=>n!=="").join(" ");return i`<li class=${c} data-line=${e.key} draggable=${a?.on===!0?"true":"false"}
    @dragstart=${n=>a?.onStart(n)} @dragover=${n=>a?.onOver(n)}
    @drop=${n=>a?.onDrop(n)} @dragend=${()=>a?.onEnd()}>
    ${d?i`<span class="hl-i" aria-hidden="true">${r+1}</span>`:t}
    ${a===void 0?t:i`<span class="hl-grip" tabindex=${a.on?"0":"-1"} role="button"
      aria-label=${`Move ${e.name}. Alt and the arrow keys move it.`} title=${a.on?"Drag to change the order":""}
      @keydown=${n=>a.onKey(n)}>${l("grip")}</span>`}
    ${s===void 0?t:i`<button type="button" class="hl-rm" title=${s.title} aria-label=${s.title} ?disabled=${s.busy===!0}
      @click=${n=>{n.stopPropagation(),s.onClick()}}>${l("close")}</button>`}
    ${e.picture===void 0?t:i`<span class="hl-pic">${e.ink===!0?i`<span class="hl-ink">${e.picture}</span>`:e.picture}</span>`}
    <span class="hl-t">
      <b class="hl-name">${e.name}</b>
      ${e.detail===void 0&&e.hidden!==!0&&e.tag===void 0?t:i`<small class="hl-detail">
        ${e.hidden===!0?i`<em class="hl-tag">${g}</em>`:t}
        ${e.tag===void 0?t:i`<em class="hl-tag own">${e.tag}</em>`}
        ${e.detail??t}</small>`}
    </span>
    ${o===void 0?t:o.href!==void 0?i`<a class="hl-edit" href=${o.href} title=${o.title}
          @click=${n=>{n.button!==0||n.metaKey||n.ctrlKey||n.shiftKey||n.altKey||(n.preventDefault(),o.onClick())}}>${o.label}</a>`:i`<button type="button" class="hl-edit" title=${o.title} @click=${o.onClick}>${o.label}</button>`}
  </li>`}var b=p`
  .hl-groups { display: flex; flex-direction: column; gap: 18px; }
  .hl-group { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .hl-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .hl-chip {
    display: inline-flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; border-radius: 7px;
    border: 0; color: var(--h, var(--wa-ink)); background: color-mix(in srgb, var(--h, var(--wa-muted)) 14%, transparent);
  }
  .hl-chip svg { width: 14px; height: 14px; }
  .hl-title { margin: 0; font-size: 14px; font-weight: 600; color: var(--wa-ink); }
  .hl-n { font-size: 12.5px; font-weight: 600; color: var(--wa-muted); }
  .hl-sub { font-size: 12px; color: var(--wa-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hl-change {
    display: inline-flex; align-items: center; gap: 4px; margin-left: auto; flex: none; height: 28px; padding: 0 9px 0 13px;
    border-radius: 999px; border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
  }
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
  .hl-lines.strip { grid-template-columns: repeat(auto-fill, minmax(var(--hl-cell, 150px), 1fr)); gap: 8px; }
  .hl-line {
    display: flex; align-items: center; gap: 10px; min-width: 0; padding: 7px 8px 7px 10px; border-radius: 14px;
    border: 1px solid var(--wa-line); background: var(--wa-card); box-shadow: var(--wa-shadow-card, none);
  }
  .hl-lines.strip .hl-line { flex-direction: column; align-items: stretch; gap: 6px; padding: 8px; position: relative; }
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
  .hl-name { font-size: 13px; font-weight: 600; color: var(--wa-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hl-detail { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 11.5px; color: var(--wa-muted); }
  .hl-tag { font-style: normal; font-size: 10.5px; font-weight: 600; padding: 0 5px; border-radius: 7px; border: 1px solid var(--wa-line); color: var(--wa-muted); }
  .hl-edit {
    flex: none; display: inline-flex; align-items: center; justify-content: center; height: 26px; padding: 0 10px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: none; color: var(--wa-ink); font: inherit; font-size: 12px; font-weight: 600;
    text-decoration: none; cursor: pointer;
  }
  .hl-lines.strip .hl-edit { align-self: stretch; }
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
  .hl-edit:hover { background: var(--wa-hover); }
  .hl-edit:focus-visible { outline: none; box-shadow: var(--wa-ring); }
`,y=p`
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
`;export{v as a,w as b,b as c,y as d};
