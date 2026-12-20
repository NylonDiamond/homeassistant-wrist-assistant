import{Jg as h,jh as y}from"./stacks-chunk-PTQYM6MR.js";import{$ as w,X as c,ga as x}from"./stacks-chunk-HDWPNRZ6.js";import{i as v,oa as g}from"./stacks-chunk-A45KXFMD.js";import{b as m,f as d,i as f}from"./stacks-chunk-LCNNL3CX.js";function z(e,n,t,r,i){if(e===void 0)return[];let a=w(e,n,t)?.owners??[];return r.flatMap(o=>{if(!a.some(s=>c(s,o.ownerId)))return[];let p=x(e,o.ownerId,n),l=p.findIndex(s=>c(s.id,t));if(l<0)return[];let u={ownerId:o.ownerId,name:o.name,kind:o.kind,place:l+1,count:p.length,hidden:p[l].hidden,...o.platform===void 0?{}:{platform:o.platform}},b=i===void 0?void 0:Object.entries(i.owners).find(([s])=>c(s,o.ownerId))?.[1];return i!==void 0&&(u.sync=g(b?.[n])),[u]})}var k=400;function j(e,n,t){let r=!1,i,a;return Promise.resolve().then(()=>h(e,o=>{r||o.kind!==n||(i!==void 0&&clearTimeout(i),i=setTimeout(()=>{i=void 0,r||t()},k))})).then(o=>{r?o().catch(()=>{}):a=o},()=>{}),()=>{r=!0,i!==void 0&&clearTimeout(i),i=void 0,a?.().catch(()=>{}),a=void 0}}function $(e){let n=e%100,t=n>=11&&n<=13?"th":e%10===1?"st":e%10===2?"nd":e%10===3?"rd":"th";return`${e}${t}`}function L(e,n){let t=n==="status_pages"?"status page":"page";return e.count<=1?`Its only ${t}`:`${$(e.place)} of ${e.count} ${t}s`}function D(e){return e.sync==="delivered"?"Synced":e.sync==="waiting"?`Waiting for the ${v(e.kind,e.platform)}`:""}function K(e){return e.lines.length===0?d`<div class="oed"><p class="oed-none">On no device yet. Tick a device over the preview to put it there.</p></div>`:d`<div class="oed" role="list">
    ${e.lines.map(n=>{let t=e.colorOf(n.ownerId),r=D(n),i=L(n,e.kind);return d`<div class="oed-row ${n.hidden?"hidden":""}" role="listitem" style=${t===void 0?"":`--dc:${t}`}>
        <span class="oed-name"><span class="oed-glyph" aria-hidden="true">${y(n.kind==="iphone"?"phone":"watch")}</span><span class="oed-n" title=${n.name}>${n.name}</span></span>
        ${e.onOpenBoard===void 0?d`<span class="oed-place">${i}</span>`:d`<button type="button" class="oed-place link" title=${`Open ${n.name}'s board to change the order`}
              @click=${()=>e.onOpenBoard(n.ownerId)}>${i}</button>`}
        ${r===""?f:d`<span class="oed-sync ${n.sync??""}">${r}</span>`}
        ${e.kind==="status_pages"?f:d`<label class="oed-hide" title=${n.hidden?`Hidden on ${n.name}. It keeps its place there.`:`Hide it on ${n.name}. It keeps its place there.`}>
          <span>Hide here</span>
          <input type="checkbox" role="switch" .checked=${n.hidden} ?disabled=${e.busy}
            @change=${a=>e.onHide(n.ownerId,a.target.checked)} />
        </label>`}
      </div>`})}
  </div>`}var P=m`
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
`;export{z as a,j as b,K as c,P as d};
