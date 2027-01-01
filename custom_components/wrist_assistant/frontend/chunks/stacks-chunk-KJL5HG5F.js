import{g as w}from"./stacks-chunk-EEGWIMY5.js";import{lh as g}from"./stacks-chunk-BBBTHWXK.js";import{Ea as b,ka as c,oa as x}from"./stacks-chunk-T22MHD6C.js";import{Aa as h,i as v}from"./stacks-chunk-RUVITHB3.js";import{b as m,f as d,i as f}from"./stacks-chunk-HLU4S7DW.js";import{r as y}from"./stacks-chunk-347HX2DE.js";function R(e,n,r,t,o){if(e===void 0)return[];let a=x(e,n,r)?.owners??[];return t.flatMap(i=>{if(!a.some(s=>c(s,i.ownerId)))return[];let p=b(e,i.ownerId,n),l=p.findIndex(s=>c(s.id,r));if(l<0)return[];let u={ownerId:i.ownerId,name:i.name,kind:i.kind,place:l+1,count:p.length,hidden:p[l].hidden,...i.platform===void 0?{}:{platform:i.platform},...i.form===void 0?{}:{form:i.form}},k=o===void 0?void 0:Object.entries(o.owners).find(([s])=>c(s,i.ownerId))?.[1];return o!==void 0&&(u.sync=h(k?.[n])),[u]})}var L=400;function _(e,n,r){let t=!1,o,a;return Promise.resolve().then(()=>g(e,i=>{t||i.kind!==n||(o!==void 0&&clearTimeout(o),o=setTimeout(()=>{o=void 0,t||r()},L))})).then(i=>{t?i().catch(()=>{}):a=i},()=>{}),()=>{t=!0,o!==void 0&&clearTimeout(o),o=void 0,a?.().catch(()=>{}),a=void 0}}function $(e){let n=e%100,r=n>=11&&n<=13?"th":e%10===1?"st":e%10===2?"nd":e%10===3?"rd":"th";return`${e}${r}`}function D(e,n){let r=n==="status_pages"?"status page":"page";return e.count<=1?`Its only ${r}`:`${$(e.place)} of ${e.count} ${r}s`}function I(e){return e.sync==="delivered"?"Synced":e.sync==="waiting"?`Waiting for the ${v(e.kind,e.platform)}`:""}function B(e){return e.lines.length===0?d`<div class="oed"><p class="oed-none">On no device yet. Tick a device over the preview to put it there.</p></div>`:d`<div class="oed" role="list">
    ${e.lines.map(n=>{let r=e.colorOf(n.ownerId),t=I(n),o=D(n,e.kind);return d`<div class="oed-row ${n.hidden?"hidden":""}" role="listitem" style=${r===void 0?"":`--dc:${r}`}>
        <span class="oed-name"><span class="oed-glyph" aria-hidden="true">${w(y(n))}</span><span class="oed-n" title=${n.name}>${n.name}</span></span>
        ${e.onOpenBoard===void 0?d`<span class="oed-place">${o}</span>`:d`<button type="button" class="oed-place link" title=${`Open ${n.name}'s board to change the order`}
              @click=${()=>e.onOpenBoard(n.ownerId)}>${o}</button>`}
        ${t===""?f:d`<span class="oed-sync ${n.sync??""}">${t}</span>`}
        ${e.kind==="status_pages"?f:d`<label class="oed-hide" title=${n.hidden?`Hidden on ${n.name}. It keeps its place there.`:`Hide it on ${n.name}. It keeps its place there.`}>
          <span>Hide here</span>
          <input type="checkbox" role="switch" .checked=${n.hidden} ?disabled=${e.busy}
            @change=${a=>e.onHide(n.ownerId,a.target.checked)} />
        </label>`}
      </div>`})}
  </div>`}var M=m`
  .oed { display: flex; flex-direction: column; gap: 2px; }
  .oed-none { margin: 2px 0; font-size: 12.5px; color: var(--wa-amber); }
  .oed-row {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "name hide" "place sync";
    align-items: center; gap: 2px 10px; padding: 7px 8px; border-radius: 8px;
  }
  .oed-row + .oed-row { border-top: 1px solid var(--wa-line); border-radius: 0; }
  .oed-name { grid-area: name; display: inline-flex; align-items: center; gap: 6px; min-width: 0; font-size: 13px; font-weight: 600; color: var(--wa-ink); }
  .oed-glyph { display: inline-flex; width: 15px; height: 15px; color: var(--dc, var(--wa-muted)); flex: none; }
  .oed-glyph svg { width: 15px; height: 15px; }
  .oed-n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .oed-row.hidden .oed-n { opacity: .6; }
  .oed-place { grid-area: place; justify-self: start; font-size: 12px; color: var(--wa-muted); }
  .oed-place.link { padding: 0; border: 0; background: none; font: inherit; font-size: 12px; color: var(--wa-muted); cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px; }
  .oed-place.link:hover { color: var(--wa-ink); }
  .oed-place.link:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 4px; }
  .oed-sync { grid-area: sync; justify-self: end; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); white-space: nowrap; }
  .oed-sync.delivered { color: var(--wa-green); }
  .oed-sync.waiting { color: var(--wa-amber); }
  .oed-hide { grid-area: hide; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--wa-muted); cursor: pointer; white-space: nowrap; }
`;export{R as a,_ as b,B as c,M as d};
