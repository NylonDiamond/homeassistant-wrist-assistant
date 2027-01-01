import{Ba as O,Pa as _,Ua as K,ta as A,wa as N}from"./stacks-chunk-7QWGZ7KS.js";import{g as x}from"./stacks-chunk-EEGWIMY5.js";import{De as L}from"./stacks-chunk-BBBTHWXK.js";import{V as T,v,w as y,x as E}from"./stacks-chunk-RUVITHB3.js";import{b as m,f as u,i as b}from"./stacks-chunk-HLU4S7DW.js";var j={overview:{icon:"grid",hue:"var(--wa-hue-grey)"}},V={rooms:{icon:"home",hue:"var(--wa-hue-purple)",sub:()=>"A page for each room you are in"},point:{icon:"guides",hue:"var(--wa-hue-pink)",sub:()=>"Point at a lamp to control it"},voice:{icon:"mic",hue:"var(--wa-hue-red)",sub:e=>`How the ${e} listens and speaks`}};function le(e){let{ownerId:n,kind:o,word:t,pick:s}=e,i=o==="iphone",r=!i||e.phones,a=[{rows:[{key:"overview",label:"Overview",sub:Y(i,r),...j.overview,path:_(n,"overview"),on:"part"in s}]}];if(!r)return a;let p=e.settingsGroups===void 0?c=>E(i).some(l=>l.id===c):c=>e.settingsGroups.includes(c),h=c=>{let l=v.find(D=>D.id===c);if(l===void 0||!p(c))return;let w=e.settingsUnsaved?.get(c)??0;return{key:`settings-${c}`,label:l.title,sub:i?l.phoneSub??l.sub:l.sub,icon:c==="controls"?"sliders":l.icon,hue:l.color,path:K(n,c,i),on:"settings"in s&&s.settings===c,...w>0?{unsaved:w}:{}}},g=c=>{if(c==="voice"&&i)return;let l=A.find(D=>D.id===c),w=V[c];return{key:c,label:l.label,sub:w.sub(t),icon:w.icon,hue:w.hue,path:i?O(l,n):N(l,n),on:"screen"in s&&s.screen===c,...e.screensUnsaved?.has(c)===!0?{unsaved:1}:{}}},W=[...v.filter(c=>y.has(c.id)).slice(0,3).map(c=>h(c.id)),g("rooms"),g("point"),g("voice"),...v.filter(c=>y.has(c.id)).slice(3).map(c=>h(c.id))].filter(c=>c!==void 0),C=v.filter(c=>!y.has(c.id)).map(c=>h(c.id)).filter(c=>c!==void 0);return a.push({title:"Device settings",rows:W}),C.length>0&&a.push({title:"Setup",rows:C}),a}function Y(e,n){return n?e?"Everything on this iPhone":"Everything on this watch":"Its widgets"}function pe(e,n=!1){return n?u`<svg class="hb-shape hb-shape-pad" viewBox="0 0 30 23" width="30" height="23" aria-hidden="true">
        <rect x="1" y="1" width="28" height="21" rx="4" fill="var(--hb-shape-fill, transparent)" stroke="currentColor" stroke-width="2"/>
        <circle cx="25.6" cy="11.5" r="1" fill="currentColor"/></svg>`:e==="watch"?u`<svg class="hb-shape" viewBox="0 0 22 30" width="22" height="30" aria-hidden="true">
        <rect x="5" y="0" width="12" height="6" rx="2" fill="currentColor" opacity=".45"/>
        <rect x="5" y="24" width="12" height="6" rx="2" fill="currentColor" opacity=".45"/>
        <rect x="1.5" y="4.5" width="19" height="21" rx="6" fill="var(--hb-shape-fill, transparent)" stroke="currentColor" stroke-width="2"/>
        <rect x="20.6" y="11" width="1.6" height="5" rx=".8" fill="currentColor"/></svg>`:u`<svg class="hb-shape" viewBox="0 0 18 30" width="18" height="30" aria-hidden="true">
        <rect x="1.5" y="1" width="15" height="28" rx="4" fill="var(--hb-shape-fill, transparent)" stroke="currentColor" stroke-width="2"/>
        <rect x="6.5" y="3.6" width="5" height="1.8" rx=".9" fill="currentColor"/></svg>`}function ue(e){return e.filter(n=>n.title!==void 0).flatMap(n=>n.rows)}var q={"settings-gestures":"controls","settings-pages":"controls","settings-controls":"controls",point:"controls","settings-notifications":"alerts","settings-sounds":"alerts",voice:"alerts","settings-cameras":"alerts",rooms:"home","settings-connection":"home","settings-pairing":"home"};function he(e){let n={controls:[],alerts:[],home:[]};for(let t of e)n[q[t.key]??"controls"].push(t);let o=n.alerts.some(t=>t.key!=="settings-cameras");return[{title:"Controls",rows:n.controls},{title:o?"Alerts and sound":"Video",rows:n.alerts},{title:"Home and connection",rows:n.home}].filter(t=>t.rows.length>0)}var fe=m`
  .db { display: flex; flex-direction: column; gap: 18px; min-width: 0; }

  .db-sets { padding: 18px 20px 20px; }
  .db-sets > .ws-note { margin: 8px 0 4px; }
  /* The open row's settings, under it in its group, tinted its colour. A
     light hue (the gold of Pairing and security) washes the ground far more
     at the same share, so it takes less. */
  .db-drw {
    padding: 12px 14px 14px; scroll-margin-top: 72px;
    --db-drw-mix: 11%;
    --db-drw-bg: color-mix(in srgb, var(--tint) var(--db-drw-mix), var(--wa-card));
    background: var(--db-drw-bg);
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--tint) 30%, transparent), inset 0 8px 14px -12px rgb(0 0 0 / .5);
    animation: db-drop .2s ease;
  }
  .db-drw[data-drw="settings-pairing"] { --db-drw-mix: 5%; }
  /* The settings inside draw on the drawer's tint, not on boxes of their
     own; the room, point and voice editors have a page colour of their own. */
  .db-drw > :is(wa-rooms-editor, wa-voice-editor) { background: transparent; }
  /* Rooms and Point control start right under the save line. */
  .db-drw > wa-rooms-editor { padding-top: 6px; padding-bottom: 0; }
  /* Their own page colour, which their sticky top and foot draw with, is
     the drawer's. */
  .db-drw { --wa-bg: var(--db-drw-bg); }
  .db-drw .ws-top { background: transparent; }
  .db-drw .ws-body > section.sec { background: none; border: 0; border-radius: 0; box-shadow: none; padding: 0 2px; }
  .db-drw .ws-body > section.sec + section.sec { border-top: 1px solid color-mix(in srgb, var(--tint) 22%, transparent); margin-top: 8px; padding-top: 6px; }
  /* The heads inside a group read like Voice's "Defaults": small, in
     sentence case, with no mark of their own. */
  .db-drw .ws-main > section.sec { position: relative; }
  .db-drw .ws-main > section.sec > .sec-h {
    height: auto; min-height: 24px; margin: 0 0 4px; padding: 0 14px; border: 0; gap: 10px;
  }
  .db-drw .ws-main > section.sec > .sec-h .swatch { display: none; }
  .db-drw .ws-main > section.sec > .sec-h .tt h4 {
    font: 600 13px/1.3 var(--wa-font); letter-spacing: 0; text-transform: none; color: var(--wa-label, var(--wa-muted));
  }
  .db-drw .ws-body .sec-b > .ws-group {
    margin: 14px 0 4px; font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--wa-label, var(--wa-muted));
  }
  .db-drw .ws-body .sec-b > .ws-group:first-child, .db-drw .ws-body .sec-b > .ns-pv + .ws-group { margin-top: 2px; }
  /* Tips: a quiet word, not a pill. */
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help {
    flex: none; width: auto; height: 26px; min-height: 0; margin: 0 0 0 auto; padding: 0 2px; border: 0; border-radius: 6px;
    display: inline-flex; align-items: center; background: none; box-shadow: none; opacity: 1;
    font-size: 0; color: var(--wa-muted); cursor: pointer;
  }
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help::before { content: "Show tips"; font: 500 12px/1 var(--wa-font); }
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help.on::before { content: "Hide tips"; }
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help:hover { color: var(--wa-ink); background: none; }
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* A head that would only say the group's name again (the only one in its
     group, or Gestures in Gestures) shows nothing but its tips, at the right
     of the first row, so it takes no line of its own. */
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)) > .sec-h :is(.swatch, .tt) { display: none; }
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)) > .sec-h {
    position: absolute; z-index: 1; top: 3px; right: 0; height: 0; min-height: 0; margin: 0; padding: 0 14px;
    align-items: flex-start; justify-content: flex-end; overflow: visible; pointer-events: none;
  }
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)) > .sec-h button.sec-help { pointer-events: auto; }
  /* The first row's help keeps clear of it. */
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)) > .sec-b > .ws-tile-row:first-child > .ws-head { padding-right: 72px; }
  /* A first row with its control at the right would sit under it: there the
     tips keep a short line of their own over the rows. */
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)):has(> .sec-b > .ws-row:not(.ws-addr-row):first-child) > .sec-h {
    position: static; height: auto; min-height: 24px; margin: -4px 0 2px; pointer-events: auto;
  }
  /* Nothing to show (no tips in the group, and no title): no room at all. */
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same))[data-help="off"]:not(:has(> .sec-b .hint:not(.warn):not(.err):not(.keep):not(.value-pop .hint))) > .sec-h { display: none; }
  /* Settings that belong together sit on a soft fill, not in a box with a
     line of its own. */
  .db-drw .ws-body .fgroup:has(> * + *) { background: color-mix(in srgb, var(--wa-ink) 3.5%, transparent); box-shadow: none; border-radius: 10px; }
  @keyframes db-drop { from { opacity: 0; transform: translateY(-4px); } }
  @media (prefers-reduced-motion: reduce) { .db-drw { animation: none; } }

  @container (max-width: 610px) {
    .db-sets { padding: 16px 12px 14px; }
  }
`,ge=m`
  /* The three tabs: words on one line over a hairline, the picked one
     underlined in the main colour. */
  nav.dt-tabs { display: flex; gap: 26px; border-bottom: 1px solid var(--wa-line); overflow-x: auto; scrollbar-width: none; }
  a.dt-tab {
    position: relative; display: inline-flex; align-items: center; gap: 7px; padding: 4px 0 12px; flex: none;
    font-size: 15px; font-weight: 500; color: var(--wa-muted); text-decoration: none; white-space: nowrap;
  }
  a.dt-tab:hover { color: var(--wa-ink); }
  a.dt-tab.on { color: var(--wa-ink); font-weight: 600; }
  a.dt-tab.on::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px; background: var(--wa-primary-bg); }
  a.dt-tab:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }
  .dt-unsaved {
    flex: none; min-width: 18px; height: 18px; padding: 0 6px; box-sizing: border-box; border-radius: 9px;
    display: grid; place-items: center; font-size: 11px; font-weight: 600;
    color: var(--wa-primary-ink); background: var(--wa-primary-bg);
  }
`;var F="all";function P(e,n){let o=e.findIndex(t=>t.ownerId===n);return o<0?e.length:o}function M(e,n){let o=e.toLocaleLowerCase(),t=n.toLocaleLowerCase();return o<t?-1:o>t?1:0}function X(e){return e.linkId!==void 0&&e.linkId!==""?`link:${e.linkId}`:`rec:${e.ownerId}\0${e.id}`}function xe(e,n,o){let t=new Map;for(let i of e){let r=X(i),d=t.get(r);d?d.push(i):t.set(r,[i])}let s=[];for(let[i,r]of t){let d=[...r].sort((h,g)=>P(n,h.ownerId)-P(n,g.ownerId)||h.slot-g.slot),a=d[0];if(!a)continue;let p=d.find(h=>h.ownerId===o)??a;s.push({key:i,name:p.name,copies:d,open:p})}return s}function U(e,n){return e.filter(o=>o.copies.some(t=>t.ownerId===n))}function ke(e,n,o){let t=[],s=new Set(n),i=new Set;for(let r of n){if(i.has(r))continue;let d=e.find(p=>o(p).includes(r)),a=d?[...o(d)]:[r];if(a.some(p=>!s.has(p)))return;for(let p of a)i.add(p);t.push(a)}return t}function ye(e,n){return n?{deleteAsk:e===1?"Delete 1 design from every device it is on? Faces and widgets using it lose it.":`Delete ${e} designs from every device they are on? Faces and widgets using them lose them.`,deleteTitle:"Delete these designs from every device they are on",takeOff:"Take off everywhere",takeOffTitle:`Take these designs off every device they are on. Each one is kept, under ${k}.`}:{deleteAsk:`Delete ${e}? Faces and widgets using them lose them.`,deleteTitle:"Delete these complications",takeOff:"Take off",takeOffTitle:`Take each of these off the device its card is under. The last copy of a design is kept, under ${k}.`}}function B(e){return e.copies.length>0&&e.copies.every(n=>n.ownerId===T)}function J(e){let n;for(let o of e)for(let t of o.copies)if(n===void 0)n=t.ownerId;else if(n!==t.ownerId)return;return n}function G(e,n,o){let t=o??J(e),s=(i,r)=>i.copies.find(d=>d.ownerId===r)?.slot??Number.MAX_SAFE_INTEGER;return t!==void 0?[...e].sort((i,r)=>s(i,t)-s(r,t)||M(i.name,r.name)):[...e].sort((i,r)=>M(i.name,r.name)||P(n,i.copies[0]?.ownerId??"")-P(n,r.copies[0]?.ownerId??"")||i.open.slot-r.open.slot)}function Te(e,n,o){return o===F?G(e,n):G(U(e,o),n,o)}var k="Not on a device",Pe=`the ${k} list`;function I(e){return e.kind==="library"||e.ownerId===T}function Q(e){return[...e.filter(n=>!I(n)),...e.filter(I)]}function De(e,n){let o=[{key:F,label:"All",kind:"all",count:e.length}];for(let t of Q(n))o.push({key:t.ownerId,label:I(t)?k:t.label,kind:t.kind,...t.pad===!0?{pad:!0}:{},count:U(e,t.ownerId).length});return o}function Z(e,n=!1,o=!1){return e==="iphone"&&o?"iPad":e==="iphone"&&n?"phone":e==="iphone"?"iPhone":"watch"}function Se(e,n){let o=new Set(e),t=[];for(let s of n){let i=s.devices.filter(r=>o.has(r.ownerId));i.length!==0&&t.push(`${s.label} (${i.map(r=>Z(r.kind,r.android===!0,r.pad===!0)).join(", ")})`)}return t.length>0?t.join(" \xB7 "):o.has(T)?k:"On no device yet"}function Re(e,n,o){let t=new Map;for(let i of e){let{key:r,label:d}=n(i),a=t.get(r);a?a.rows.push(i):t.set(r,{key:r,label:d,rows:[i]})}let s=i=>{let r=o.indexOf(i);return r<0?o.length:r};return[...t.values()].sort((i,r)=>s(i.key)-s(r.key))}var Ae="Empty, no layers",Ne="Search by name, person or entity";function Oe(e){if(e.elements.length>0||e.control!==void 0||e.values.length>0||e.dataSources.length>0||e.notes!==void 0&&e.notes.trim()!==""||e.tapAction.type!=="refresh"&&e.tapAction.type!=="openApp")return!1;for(let n of Object.values(e.perFamily))if(n!==void 0&&(L(n)||n.backgroundColorHex!==void 0||n.backgroundFill!==void 0||n.borderColorHex!==void 0||n.rules.length>0))return!1;return!e.supportedFamilies.includes("inline")}var ee=new Set(["entityId","entity_id"]),ne=new Set(["displayName"]),te=/\b[a-z_]+\.[a-z0-9_]+\b/g;function oe(e){return e.includes("{{")||e.includes("{%")}function _e(e){let n=new Set,o=new Set,t=(s,i)=>{if(typeof s=="string"){if(s==="")return;let r=s.toLocaleLowerCase();if(i!==void 0&&ee.has(i))n.add(r);else if(i!==void 0&&ne.has(i))o.add(r);else if(oe(s)){o.add(r);for(let d of r.match(te)??[])n.add(d)}return}if(Array.isArray(s)){for(let r of s)t(r,i);return}if(s!==null&&typeof s=="object")for(let[r,d]of Object.entries(s))t(d,r)};return t(e,void 0),{entities:[...n],words:[...o]}}function Ke(e,n,o){return n===""?!1:e.entities.some(t=>t.includes(n))||e.words.some(t=>t.includes(n))?!0:e.entities.some(t=>o(t)?.toLocaleLowerCase().includes(n)===!0)}function H(e,n){let o={all:void 0,shown:[],more:[],shelf:void 0};for(let t of e)t.kind==="all"?o.all=t:t.kind==="library"?o.shelf=t:t.count>0||t.key===n?o.shown.push(t):o.more.push(t);return o}function Me(e,n){let o=[],t=[],s=[];for(let i of e)B(i)?n(i)?s.push(i):t.push(i):o.push(i);return{placed:o,shelved:[...t,...s],empty:s}}function Ge(e,n){return n>0?`(${e}) \xB7 ${n} empty`:`(${e})`}function Fe(e){return e===1?"Delete 1 empty design?":`Delete ${e} empty designs?`}function Ue(e){return e===1?"Deleted 1 empty design.":`Deleted ${e} empty designs.`}function Be(e,n,o,t){let s=new Map(e);return o===t?s.delete(n):s.set(n,o),s}function He(e){return[...e].sort(([,n],[,o])=>Number(o)-Number(n))}function ze(e,n){return new Map(e.slice(n))}function We(e){return e.queued>0?e.queued===1?"1 change waits for Save":`${e.queued} changes wait for Save`:e.on===0?"On no device yet. Changes here apply at once":"Changes here apply at once"}function je(e,n,o,t){return[{key:"all",label:"All",count:o},...n.filter(s=>s.count>0||s.key===e),...t>0||e==="control"?[{key:"control",label:"Control",count:t}]:[]]}function Ve(e){return e.length===0?"Not on a device":e.length===1?e[0]:`${e.length} devices`}function Ye(e){return e==="app"||e==="none"?"var(--wa-hue-grey)":`var(--wa-shape-${e}, var(--wa-hue-grey))`}var re={rectangular:"shape",circular:"clock",corner:"gauge",inline:"text",small:"thumbSmall",medium:"thumbMedium",large:"thumbLarge",xlarge:"thumbLarge",control:"sliders",app:"phone"};function qe(e){return re[e]??"shape"}function z(e,n=!1){return e==="iphone"&&n?"ipad":e==="all"?"grid":e==="iphone"?"phone":e==="library"?"layers":"watch"}function tn(e){let{current:n,open:o,onToggle:t,onPick:s,styleOf:i}=e,r=H(e.tabs,n),d=(a,p="")=>u`<button type="button" role="tab" class="pk-tab ${p} ${a.key===n?"on":""}"
      style=${i(a.key)} id=${`pk-tab-${a.key}`} aria-selected=${a.key===n?"true":"false"}
      aria-controls="pk-tabpanel" @click=${()=>s(a.key)}>
      <span class="pk-tab-glyph" aria-hidden="true">${x(z(a.kind,a.pad))}</span>
      <span class="pk-tab-name">${a.label}</span>
      <span class="pk-tab-count">${a.count}</span>
    </button>`;return u`<div class="pk-tabs" role="tablist" aria-label="Devices">
    ${r.all===void 0?b:d(r.all)}
    ${r.shown.map(a=>d(a))}
    ${r.more.length===0?b:u`<span class="pk-more" data-menu="tabs" role="presentation"
      @keydown=${a=>{a.key==="Escape"&&o&&(a.preventDefault(),a.stopPropagation(),t(!1))}}>
      <button type="button" class="pk-more-btn" aria-haspopup="menu" aria-expanded=${o?"true":"false"}
        title="The devices with nothing on them" @click=${()=>t()}>+${r.more.length} more${x("chevron")}</button>
      ${o?u`<div class="pop-menu pk-more-menu" role="menu" aria-label="The devices with nothing on them">
        ${r.more.map(a=>u`<button type="button" class="row" role="menuitem" style=${i(a.key)}
          @click=${()=>{t(!1),s(a.key)}}>
          <span class="pk-tab-glyph" aria-hidden="true">${x(z(a.kind,a.pad))}</span>
          <span class="pk-tab-name">${a.label}</span><span class="pk-tab-count">${a.count}</span></button>`)}
      </div>`:b}
    </span>`}
    ${r.shelf===void 0?b:u`<span class="pk-vsep" aria-hidden="true"></span>${d(r.shelf,"chip")}`}
  </div>`}var $=new Set;function on(e){return $.has(e)}function rn(e,n){n?$.add(e):$.delete(e)}var ie=3e4,f;function sn(e,n="pages"){f={ownerId:e,kind:n,at:Date.now()}}function an(e="pages"){return f!==void 0&&Date.now()-f.at>ie&&(f=void 0),f?.kind===e?f.ownerId:void 0}function cn(){f=void 0}var dn=m`
  .pk-tabs {
    display: flex; align-items: stretch; flex-wrap: wrap; gap: 0 2px; flex: none;
    padding: 0 8px; border-bottom: 1px solid var(--wa-line);
  }
  /* A hairline between things of two kinds: the view from the preview in
     the head, the devices from Not on a device in the tabs. */
  .pk-vsep { width: 1px; height: 20px; flex: none; align-self: center; margin: 0 6px; background: var(--wa-line-strong); }
  /* Not on a device is a state, not a device, so it is a chip and no tab. */
  .pk-tab.chip {
    align-self: center; height: 28px; box-sizing: border-box; padding: 0 11px; margin: 4px 0; gap: 6px;
    border: 1px solid var(--wa-line-strong); border-radius: 999px; background: var(--wa-card); color: var(--wa-soft, var(--wa-ink));
  }
  .pk-tab.chip.on { border-color: var(--wa-ink); color: var(--wa-ink); }
  /* In the row of tabs the chip stands apart by a gap, with no hairline: a
     row that wraps never leaves a hairline alone at the end of a line. */
  .pk-tabs > .pk-vsep { display: none; }
  .pk-tabs > .pk-tab.chip { margin-left: 10px; }
  .pk-tab.chip:focus-visible { border-radius: 999px; }
  /* "+2 more": the devices holding nothing, a click away. */
  .pk-more { position: relative; display: inline-flex; align-items: center; flex: none; margin: 0 2px; }
  .pk-more-btn {
    display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 9px; cursor: pointer;
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-muted);
    border: 1px dashed var(--wa-line-strong); border-radius: 999px; background: transparent;
  }
  .pk-more-btn:hover, .pk-more-btn[aria-expanded="true"] { color: var(--wa-ink); border-color: var(--wa-muted); }
  .pk-more-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pk-more-btn svg { width: 11px; height: 11px; }
  .pop-menu.pk-more-menu {
    position: absolute; top: calc(100% + 6px); left: 0; right: auto; width: max-content; min-width: 200px; max-width: min(320px, calc(100vw - 16px)); z-index: 6;
    background: var(--wa-card); color: var(--wa-ink); border: 1px solid var(--wa-line-strong);
    border-radius: var(--wa-r-md); box-shadow: var(--wa-shadow-pop); padding: 4px;
    display: flex; flex-direction: column; gap: 1px;
  }
  .pk-more-menu .row {
    display: flex; align-items: center; gap: 7px; width: 100%;
    font: inherit; font-size: 12.5px; font-weight: 600; text-align: left; white-space: nowrap;
    background: transparent; border: 0; color: inherit; padding: 6px 10px; border-radius: 7px; cursor: pointer;
  }
  .pk-more-menu .row:hover { background: var(--wa-panel); }
  .pk-more-menu .row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pk-more-menu .pk-tab-glyph svg { width: 14px; height: 14px; }
  .pk-more-menu .pk-tab-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* Every tab alike but for its device's color (--dc, device-colors.ts) on the
     glyph and the selected one's underline. */
  .pk-tab {
    display: inline-flex; align-items: center; gap: 7px; flex: none; cursor: pointer;
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-muted); white-space: nowrap;
    padding: 10px 7px; border: 0; background: transparent;
    border-bottom: 2px solid transparent; margin-bottom: -1px;
  }
  .pk-tab:hover { color: var(--wa-ink); }
  .pk-tab:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 7px 7px 0 0; }
  .pk-tab.on { color: var(--wa-ink); font-weight: 600; border-bottom-color: var(--dc, var(--wa-ink)); }
  .pk-tab svg { width: 15px; height: 15px; }
  .pk-tab-glyph { display: inline-flex; flex: none; color: var(--dc, var(--wa-muted)); }
  .pk-tab-count { font-size: 11.5px; font-weight: 400; color: var(--wa-muted); }
`;export{le as a,pe as b,ue as c,he as d,fe as e,ge as f,F as g,X as h,xe as i,U as j,ke as k,ye as l,B as m,G as n,Te as o,k as p,Pe as q,De as r,Se as s,Re as t,Ae as u,Ne as v,Oe as w,_e as x,Ke as y,Me as z,Ge as A,Fe as B,Ue as C,Be as D,He as E,ze as F,We as G,je as H,Ve as I,Ye as J,qe as K,z as L,tn as M,on as N,rn as O,sn as P,an as Q,cn as R,dn as S};
