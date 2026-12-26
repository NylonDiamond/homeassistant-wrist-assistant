import{Lh as b}from"./stacks-chunk-3NWE7HTO.js";import{b as v,f as l,i as p}from"./stacks-chunk-GHN5HH5K.js";var k="fit-folds:auto";function T(e){let t=e.get(k);return t instanceof Set?t:new Set}function H(e,t){let a=e.get(t);return typeof a=="boolean"?a:T(e).has(t)}function q(e,t){e.set(t,!0)}function L(e){return l`<span class="ff-ic" aria-hidden="true">${b(e)}</span>`}function A(e){return l`<i class="ff-sw" style=${`background:${e}`}></i>`}function I(e,t,a,r,s="",d=!1){let f=t.filter(i=>i!==p&&i.body!==p);if(f.length===0)return p;let u=(i,c)=>{let n=i.currentTarget.closest(".ff-wrap");H(e,c)||(e.set(c,!0),r()),requestAnimationFrame(()=>requestAnimationFrame(()=>{let h=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;n?.querySelector(`.ff[data-fit="${CSS.escape(c)}"]`)?.scrollIntoView({block:"start",behavior:h?"auto":"smooth"})}))};return l`<div class="ff-wrap ${s}" data-fit-ctx=${a} data-fit-all=${d?"1":p}>
    ${f.length<3||d?p:l`<nav class="ff-jump" aria-label="Go to a section">
      ${f.map((i,c)=>l`<button type="button" class=${c===0?"ff-j on":"ff-j"} data-j=${i.key} style=${`--h:${i.hue}`}
        @click=${n=>u(n,i.key)}><i aria-hidden="true"></i>${i.short??i.title}</button>`)}
    </nav>`}
    <div class="ff-list">${f.map(i=>E(e,i,r))}</div>
  </div>`}function E(e,t,a){if(t.bare===!0)return l`<section class=${`ff open bare${t.wide===!0?" wide":""}`} data-fit=${t.key} data-folded="1" style=${`--h:${t.hue}`} aria-label=${t.title}>
      <div class="ff-bare">${t.body}</div>
    </section>`;let r=H(e,t.key),s=()=>{e.set(t.key,!r),a()};return l`<section class=${`ff${r?" open":""}${t.wide===!0?" wide":""}`} data-fit=${t.key} data-folded=${t.folded===!0?"1":p} style=${`--h:${t.hue}`}>
    <button type="button" class="ff-h" aria-expanded=${r?"true":"false"} @click=${s}>
      ${L(t.icon)}
      <span class="ff-t">${t.title}${t.changed===!0?l`<i class="ff-dot" title="Not the default" aria-label="changed"></i>`:p}</span>
      <span class="ff-sum">${t.summary??p}</span>
      <span class="ff-ch" aria-hidden="true">${b("right")}</span>
    </button>
    <div class="ff-b" ?hidden=${!r}>${t.body}</div>
  </section>`}var g=new WeakMap,y=new WeakSet;function $(e,t,a){if(e===null)return;if(!y.has(e)){if(y.add(e),typeof ResizeObserver<"u"){let n=e.clientHeight;new ResizeObserver(()=>{Math.abs(e.clientHeight-n)<2||(n=e.clientHeight,$(e,t,a))}).observe(e)}e.addEventListener("scroll",()=>j(e),{passive:!0})}let r=e.querySelector(".ff-wrap");if(r===null)return;let s=[...r.querySelectorAll(":scope > .ff-list > .ff")],d=`${r.dataset.fitCtx??""}|${s.map(n=>n.dataset.fit).join(",")}|${e.clientHeight}`;if(g.get(e)===d)return;g.set(e,d),setTimeout(()=>{g.get(e)!==d||e.scrollHeight<=e.clientHeight+1||(g.delete(e),$(e,t,a))},600);let f=getComputedStyle(e).overflowY,u=n=>t.get(n.dataset.fit??""),i=new Set;if(r.dataset.fitAll==="1")for(let n of s)n.dataset.folded!=="1"&&u(n)===void 0&&i.add(n.dataset.fit??"");else if(f!=="auto"&&f!=="scroll"){let n=s[0];n!==void 0&&u(n)===void 0&&i.add(n.dataset.fit??"")}else{let n=s.map(o=>({s:o,open:o.classList.contains("open"),body:o.querySelector(":scope > .ff-b")})),h=(o,x,w)=>{o.classList.toggle("open",w),x!==null&&(x.hidden=!w)};for(let o of n)h(o.s,o.body,u(o.s)===!0);let M=e.scrollTop,m=!1;for(let o of n)if(!(u(o.s)!==void 0||m||o.s.dataset.folded==="1")){if(h(o.s,o.body,!0),e.scrollHeight>e.clientHeight+1&&o!==n[0]){h(o.s,o.body,!1),m=!0;continue}i.add(o.s.dataset.fit??"")}for(let o of n)h(o.s,o.body,o.open);e.scrollTop=M}let c=T(t);c.size===i.size&&[...i].every(n=>c.has(n))||(t.set(k,i),a())}function j(e){let t=e.querySelector(".ff-wrap"),a=t?.querySelector(":scope > .ff-jump");if(t==null||a==null)return;let r=a.getBoundingClientRect().bottom+12,s=[...t.querySelectorAll(":scope > .ff-list > .ff")],d=s[0]?.dataset.fit;for(let f of s)f.getBoundingClientRect().top<=r&&(d=f.dataset.fit);e.scrollTop+e.clientHeight>=e.scrollHeight-2&&(d=s[s.length-1]?.dataset.fit??d);for(let f of a.querySelectorAll(".ff-j"))f.classList.toggle("on",f.dataset.j===d)}var z=v`
  .ff-wrap { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  /* The jump row: one line of names that sticks to the column's top. */
  .ff-jump {
    position: sticky; top: 0; z-index: 4; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none;
    margin: -4px -4px 0; padding: 6px 4px 8px; background: var(--ff-bg, var(--wa-bg));
  }
  .ff-jump::-webkit-scrollbar { display: none; }
  .ff-j {
    flex: none; display: inline-flex; align-items: center; gap: 7px; height: 30px; padding: 0 12px 0 10px;
    border: 1px solid var(--edge, var(--wa-line)); border-radius: 999px; background: var(--sheet, var(--wa-card));
    color: var(--sub, var(--wa-muted)); font: 520 12.5px var(--wa-font); cursor: pointer; white-space: nowrap;
    transition: background .15s, color .15s, border-color .15s;
  }
  .ff-j > i { width: 8px; height: 8px; border-radius: 50%; background: var(--h); }
  .ff-j:hover { color: var(--wa-ink); }
  .ff-j.on { color: var(--wa-ink); border-color: color-mix(in srgb, var(--h) 55%, transparent); background: color-mix(in srgb, var(--h) 18%, var(--sheet, var(--wa-card))); }
  .ff-j:focus-visible { outline: none; box-shadow: var(--wa-ring); }

  /* The list: one card, its sections split by hairlines. */
  .ff-list {
    display: flex; flex-direction: column; min-width: 0; overflow: clip;
    background: var(--sheet, var(--wa-card)); border: 1px solid var(--edge, var(--wa-line)); border-radius: 18px;
  }
  .ff { position: relative; min-width: 0; scroll-margin-top: 46px; }
  .ff + .ff { border-top: 1px solid var(--edge, var(--wa-line)); }
  /* Open: the head keeps the section's color, the body only a hint of it. */
  .ff.open { background: color-mix(in srgb, var(--h) 2.5%, var(--sheet, var(--wa-card))); }
  .ff.open > button.ff-h { background: color-mix(in srgb, var(--h) 11%, var(--sheet, var(--wa-card))); }
  .ff.open > button.ff-h:hover { background: color-mix(in srgb, var(--h) 14%, var(--sheet, var(--wa-card))); }
  .ff.open + .ff, .ff + .ff.open { border-top-color: color-mix(in srgb, var(--h) 22%, var(--edge, var(--wa-line))); }
  button.ff-h {
    display: flex; align-items: center; gap: 13px; width: 100%; min-height: 56px; padding: 10px 16px 10px 14px;
    border: 0; background: none; color: var(--wa-ink); text-align: left; cursor: pointer; font: inherit;
  }
  button.ff-h:hover { background: color-mix(in srgb, var(--h) 7%, transparent); }
  button.ff-h:focus-visible { outline: none; box-shadow: inset var(--wa-ring); border-radius: 18px; }
  .ff-ic {
    flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 9px;
    background: var(--h); color: #fff;
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .22), 0 1px 2px rgb(0 0 0 / .18);
  }
  .ff-ic svg { width: 17px; height: 17px; }
  .ff-t { display: inline-flex; align-items: center; gap: 7px; flex: none; font: 580 14.5px/1.2 var(--wa-font); letter-spacing: -.012em; }
  .ff-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ts-blue, var(--wa-hue-blue, #4c8dff)); }
  .ff-sum {
    flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: flex-end; gap: 7px;
    color: var(--sub, var(--wa-muted)); font: 450 13px var(--wa-font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .ff.open .ff-sum { visibility: hidden; }
  .ff-sw { flex: none; width: 12px; height: 12px; border-radius: 4px; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .18); }
  .ff-ch { flex: none; display: inline-flex; color: var(--sub, var(--wa-muted)); transition: transform .2s ease-out; }
  .ff-ch svg { width: 15px; height: 15px; }
  .ff.open .ff-ch { transform: rotate(90deg); color: color-mix(in srgb, var(--h) 70%, var(--wa-ink)); }
  .ff-b { padding: 10px 14px 16px; min-width: 0; animation: ts-reveal .18s ease-out; }
  .ff-b[hidden] { display: none; }
  /* A section with no head: its body on the list's own ground. */
  .ff.bare, .ff.bare.open { background: none; }
  .ff-bare { padding: 12px; min-width: 0; }
  /* What a section holds stands on its tint: no card of its own. */
  .ff-b :is(.ts-top, .ts-sec, .ts-top-row, .ts-grp, .ts-run) { background: transparent !important; box-shadow: none !important; border-color: transparent !important; }
  .ff-b .ts-run-h, .ff-b > .ts-grp > .ts-grp-h, .ff-b > .pe-pg-devs > .ts-top-lab { display: none; }
  .ff-b :is(.ts-top-row, .ts-sec) + :is(.ts-top-row, .ts-sec) { border-top: 1px solid var(--edge, var(--wa-line)) !important; border-radius: 0; }
  /* The page's Layout: one well per screen, in the section's tint. */
  .ff-b .settings-devices .pe-screen-lines { background: color-mix(in srgb, var(--h) 3%, light-dark(#fff, #12151a)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--h) 10%, var(--edge, var(--wa-line))); }
  @media (prefers-reduced-motion: reduce) { .ff-b { animation: none; } .ff-ch, .ff-j { transition: none; } }
`;export{H as a,q as b,L as c,A as d,I as e,$ as f,z as g};
