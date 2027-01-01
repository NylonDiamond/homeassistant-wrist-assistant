import{d as z,h as W,i as R}from"./stacks-chunk-ZN3DL4OC.js";import{Oa as I,pa as w,sa as j,ta as O}from"./stacks-chunk-WNRCZ332.js";import{a as g}from"./stacks-chunk-UZX4S4OO.js";import{i as C,l as H}from"./stacks-chunk-EEGWIMY5.js";import{Aa as h,Ba as T,Wa as D,X as y,Xa as P,b as c,d as f,e as b,fa as k,ga as S,h as m,ha as _,j as v,kb as E,pb as A}from"./stacks-chunk-RUVITHB3.js";import{b as x}from"./stacks-chunk-HLU4S7DW.js";var p=[{kind:"pages",label:"pages"},{kind:"menus",label:"menus"},{kind:"status_pages",label:"status pages"},{kind:"control_center",label:"Control Center"},{kind:"voice",label:"voice"},{kind:"behavior",label:"settings"},{kind:"rooms",label:"rooms"},{kind:"notification_style",label:"notification style"}],K=p.filter(e=>e.kind==="pages"||e.kind==="menus"||e.kind==="status_pages"||e.kind==="behavior"||e.kind==="rooms"),q="HTTP actions",G="voice",X=["pages","status_pages","menus"];function N(e,n){return F(p,e,n)}function J(e){return F(K,e,void 0)}function F(e,n,t){let i=[],r=[],o=!1,s=(a,d)=>{let u=h(a);u==="waiting"?i.push(d):u==="delivered"&&(o=!0),T(a)&&r.push(d)};for(let a of e)s(n.get(a.kind),a.label),a.kind===G&&s(t,q);let l=X.some(a=>h(n.get(a))==="none");return{waiting:i,delivered:o,...r.length===0?{}:{rejected:r},...l?{noRecord:!0}:{}}}function Y(e,n){if(typeof e!="object"||e===null||typeof e.revision!="number")return;let t=e.delivered?.[n];return{revision:e.revision,delivered_revision:typeof t=="number"?t:0}}function de(e,n,t=[]){let i=new Map;for(let r of n){let o=e.owners[r]??{};i.set(r,N(new Map(Object.entries(o)),Y(e.http_actions,r)))}for(let r of t)i.set(r,J(new Map(Object.entries(e.owners[r]??{}))));return i}function le(e){return typeof e=="object"&&e!==null&&e.code==="unknown_command"}async function pe(e){let n=await Promise.allSettled(p.map(i=>e(i.kind)));if(n.every(i=>i.status==="rejected"))return;let t=new Map;return p.forEach((i,r)=>{let o=n[r];t.set(i.kind,o.status==="fulfilled"?o.value:void 0)}),N(t)}var Q="your iPhone",Z=`HouseLit ${_(k)} on the watch`;function ee(e){return S(e)?Z:Q}function L(e,n,t=!1,i,r={}){let o=[...e==="waiting"?["complications"]:[],...n?.waiting??[],...r.waitsForUpdate===!0||t&&n?.noRecord===!0?[ee(i)]:[],...r.seedWaits===!0?[E]:[]],s=n?.rejected??[],l=o.length>0?"waiting":e==="synced"||n?.delivered===!0?"synced":"idle";return s.length===0?{sync:l,waitingFor:o}:{sync:l,waitingFor:o,rejected:[...s]}}var ne="Watch could not use the last save",ie="iPhone could not use the last save",te="Phone could not use the last save";function M(e,n="watch",t){let i=n==="iphone"?t==="android"?te:ie:ne;if(e.length===0)return i;let r=e.length===1?e[0]:`${e.slice(0,-1).join(", ")} and ${e[e.length-1]}`;return`${i} of its ${r}`}function U(e){return e.join(", ")}function ce(e){return[...e].sort().join(`
`)}function ze(e,n,t){let i=e.map(n);return e.map((r,o)=>({id:r.owner_watch_id,name:i.filter(s=>s===i[o]).length>1?t(r):i[o],kind:r.device_kind,token:r.token,appliedToken:r.applied_token,count:r.complication_count,orphan:r.is_orphan,waitsForIphone:P(r)==="wait",waitsForUpdate:D(r),seedWaits:A(r),appVersion:b(r),...f(r)?{platform:c(r)}:{}}))}function We(e){return(e.rejected?.length??0)>0?re:R(e.sync)}var re="Not synced";function Re(e){return e.sync==="waiting"||(e.rejected?.length??0)>0}function Ce(e,n){return[(e.rejected?.length??0)>0?M(e.rejected,e.kind,e.platform):void 0,e.sync==="waiting"?`Waiting for ${U(e.waitingFor)}`:void 0,n].filter(t=>t!==void 0).join(" \xB7 ")}function He(e,n=new Map){let t=[];for(let i of e){let r=W(i);if(r===void 0)continue;let o=y({owner_watch_id:i.id,device_kind:i.kind});if(o==="library")continue;let{sync:s,waitingFor:l,rejected:a}=L(r,n.get(i.id),o==="watch"&&i.waitsForIphone===!0,i.appVersion,{waitsForUpdate:o==="watch"&&i.waitsForUpdate===!0,seedWaits:o==="watch"&&i.seedWaits===!0}),d=a===void 0?{id:i.id,name:i.name,kind:o,sync:s,waitingFor:l}:{id:i.id,name:i.name,kind:o,sync:s,waitingFor:l,rejected:a};t.push(i.platform===void 0?d:{...d,platform:i.platform})}return[...t.filter(i=>i.kind==="watch"),...t.filter(i=>i.kind==="iphone")]}function je(e){return!V(e)||!Array.isArray(e.pages)?[]:e.pages.flatMap(n=>{if(!V(n)||n.isSystemPage===!0)return[];let t=typeof n.id=="string"?n.id:"";if(t==="")return[];let i=typeof n.name=="string"?n.name.trim():"";return[{id:t,name:i}]})}function V(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function Oe(e,n){if(e?.polling===!0)return"Online now";let t=e?.last_seen_seconds;if(typeof t=="number")return`Seen ${z(t+Math.max(0,n))}`}var Ie="Shared";function Ne(e=oe){return O.filter(n=>n.shared===!0&&n.retired!==!0&&!j.some(t=>t.path===n.path)&&(n.capability===void 0||e(n.capability)))}function oe(e){return e===C&&H()}function Fe(e){return e===void 0||e.polling===!0?!1:!e.app_version&&(e.applied_token===null||e.applied_token===void 0)&&typeof e.last_seen_seconds!="number"}var Le="Never connected";function Me(e){return e?.user_gone===!0}var Ue="Its Home Assistant user was removed";function Ve(e){let n=e?.pending_changes;if(!(typeof n!="number"||n<=0))return`${n} ${n===1?"change":"changes"} to pick up`}function Be(e,n){let t=I(e);if(t===void 0)return{pick:void 0};if("all"in t)return{pick:void 0,rewrite:w};if(n.length===0)return{pick:t.owner};let i=n.find(r=>r.id.toUpperCase()===t.owner.toUpperCase());return i===void 0?{pick:void 0,rewrite:w}:{pick:i.id}}async function $e(e){try{if(navigator.clipboard?.writeText!==void 0)return await navigator.clipboard.writeText(e),!0}catch{}let n=document.createElement("textarea");n.value=e,n.setAttribute("readonly",""),n.style.cssText="position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;",document.body.append(n),n.select();try{return document.execCommand("copy")}catch{return!1}finally{n.remove()}}function Ke(e,n){let t=[],i=new Set;e.forEach((o,s)=>{let l=new Set(o.owners.map(d=>d.owner_watch_id)),a=n.filter(d=>l.has(d.id));for(let d of a)i.add(d.id);a.length>0&&t.push({person:o,index:s,rows:a})});let r=n.filter(o=>!i.has(o.id));return r.length>0&&t.push({index:-1,rows:r}),t}function qe(e,n){let t=[v(m(c(e===void 0?{device_kind:n}:{...e,device_kind:n})),e?.form)];return e?.app_version&&t.push(`App ${e.app_version}${e.app_build?` (${e.app_build})`:""}`),n==="watch"&&e?.paired_iphone_name&&e.has_iphone===!0&&t.push(`Set up by ${e.paired_iphone_name}`),t}var Ge=x`
  .home {
    flex: 1 1 auto; min-height: 0; overflow: auto; box-sizing: border-box;
    background: var(--wa-bg); color: var(--wa-ink);
  }
  .home-pad { padding: clamp(20px, 4vh, 40px) clamp(16px, 4vw, 40px) 48px; }
  .home-wrap { width: min(1240px, 100%); margin: 0 auto; display: flex; flex-direction: column; gap: 28px; }
  /* What every Home card shares: a plain card fill on the paper. A card
     rests on a soft shadow (--wa-shadow-card) and a button on a faint one. */
  .home {
    --home-card: var(--wa-card);
    --home-lift: var(--wa-shadow-ctl, none);
  }
  .home-head { display: flex; align-items: flex-end; flex-wrap: wrap; gap: 12px 16px; padding: 0 2px; }
  .home-head-text { flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .home-head h1 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 32px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; }
  .home-lead { margin: 0; font-size: 14px; color: var(--wa-muted); }
  /* A person who is not an administrator sees only their own devices: one
     quiet line under the lead says so. */
  .home-scope { margin: 0; font-size: 12.5px; color: var(--wa-muted); }
  .home-head-acts { display: flex; flex-wrap: wrap; gap: 8px; }
  .home-title { margin: 0; font-size: 13px; font-weight: 600; color: var(--wa-ink); }
  a.home-btn, button.home-btn {
    display: inline-flex; align-items: center; gap: 6px; box-sizing: border-box; height: 32px; padding: 0 13px;
    border-radius: 999px; font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; white-space: nowrap; text-decoration: none;
    color: var(--wa-ink); background: var(--home-card, var(--wa-card)); border: 1px solid var(--wa-line-strong);
    box-shadow: var(--home-lift, none);
  }
  a.home-btn:hover, button.home-btn:hover:not(:disabled) { background: var(--wa-hover); }
  a.home-btn:focus-visible, button.home-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.home-btn:disabled { opacity: .5; cursor: default; }
  .home-btn svg.ui-icon { width: 14px; height: 14px; }
  /* Adding something, a device or a complication, is outlined green, the way
     every Add is across the panel. */
  .home-btn.add { border-color: color-mix(in srgb, var(--wa-hue-green) 70%, var(--wa-card)); }
  .home-small { margin: 0; font-size: 11.5px; line-height: 1.45; color: var(--wa-muted); }
  .home-empty { margin: 0; font-size: 13px; color: var(--wa-muted); }
  /* The devices drawn on Home and in the pairing dialog light their slots
     in their person's color (--c). */
  .ha-art { display: block; }
  .ha-lit { stroke: var(--c); }
  .ha-lit-fill { fill: var(--c); }
  .ha-edge-wait { stroke: var(--wa-amber); stroke-opacity: .7; }
  /* Pair a device, the only card in a home with no devices yet: a dashed
     outline, nothing lit. */
  .home-devices { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr)); gap: 10px; }
  .home-devices > li:has(> button.home-device-add) { display: flex; }
  button.home-device-add {
    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 120px;
    box-sizing: border-box; padding: 16px; border-radius: 14px; font: inherit; cursor: pointer;
    color: var(--wa-muted); background: transparent; border: 1.5px dashed var(--wa-line-strong);
  }
  button.home-device-add:hover { color: var(--wa-ink); border-color: var(--wa-muted); background: var(--wa-hover); }
  button.home-device-add:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.home-device-add b { font-size: 14px; font-weight: 600; color: var(--wa-ink); }
  button.home-device-add span { font-size: 12.5px; }
  button.home-device-add svg.ui-icon { width: 20px; height: 20px; }

  /* ── The device browser ── */
  .hb { display: flex; flex-wrap: wrap; align-items: stretch; min-height: 100%; }
  /* Beside the device, the side bar stays on screen while the device (or
     All devices) scrolls, and scrolls in its own box when it is longer:
     a sticky column one screen tall. The browser is a size container for
     that height, which its parent's flex column gives it. */
  .home.hb { container: hb / size; }
  .hb-asleep { color: var(--wa-faint); }
  .hb-row-sub { font-size: 12px; line-height: 1.3; color: var(--wa-muted); overflow-wrap: anywhere; }
  /* The Library, the whole home's screens: rows like a device's, as links,
     each glyph in its screen's hue as the watch row draws it, under a line
     that says what they are. */
  .hb-shared { margin-top: 6px; }
  .hb-shared .hb-lead { margin: -2px 0 4px; padding: 0 8px; font-size: 11px; line-height: 1.35; color: var(--wa-muted); }
  a.hb-link {
    display: flex; align-items: center; gap: 11px; width: 100%; box-sizing: border-box; padding: 6px 10px 6px 6px;
    border-radius: 11px; text-decoration: none; color: var(--wa-ink); border: 1px solid transparent;
    transition: background-color .15s ease;
  }
  a.hb-link:hover { background-color: var(--wa-hover); }
  a.hb-link:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* Its bar: whose it is and its name, the arrows to the device before and
     after it, Rename and Remove. */
  /* It stays at the top while the device's page scrolls under it, on the
     page's own ground, so whose page it is and its arrows never go. */
  .hb-bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; min-height: 34px;
    position: sticky; top: 0; z-index: 6; margin: 0 -8px; padding: 8px;
    background: var(--wa-bg); box-shadow: 0 1px 0 var(--wa-line);
  }
  .hb-crumb { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; font-size: 12.5px; color: var(--wa-muted); }
  .hb-crumb i { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--c); }
  .hb-crumb b { font-weight: 500; color: var(--wa-ink); overflow-wrap: anywhere; }
  .hb-crumb svg.ui-icon { width: 12px; height: 12px; color: var(--wa-faint); }
  .hb-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  /* A device's own screens, under its bar: the Settings screen's own row
     style, as wide as its tabs, then at the right the save controls of the
     one on show. */
  .hb-subnav { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-width: 0; }
  .hb-subnav nav.wa-wr-links { flex: 0 1 auto; order: 0; gap: 4px; padding: 4px; border-radius: 999px; border-color: var(--wa-line); background: var(--wa-field); }
  /* These tabs are how a device's own screens are found, so they are larger
     than the editors' row and each wears its screen's hue on its icon. The one
     on show is raised in white on the track, as every switch is. */
  .hb-subnav nav.wa-wr-links a.wa-wr-link { height: 36px; padding: 0 14px; gap: 8px; border-radius: 999px; font-size: 13.5px; font-weight: 500; color: var(--wa-soft); }
  .hb-subnav nav.wa-wr-links a.wa-wr-link .wa-wr-ic { color: var(--h); }
  .hb-subnav nav.wa-wr-links a.wa-wr-link .wa-wr-ic svg.ui-icon { width: 16px; height: 16px; }
  .hb-subnav nav.wa-wr-links a.wa-wr-link:hover { color: var(--wa-ink); }
  .hb-subnav nav.wa-wr-links a.wa-wr-link.on {
    color: var(--wa-ink); font-weight: 600;
    background: var(--wa-seg-on); box-shadow: var(--wa-shadow-ctl, none);
  }
  .hb-subnav-end { margin-left: auto; }
  /* The foot bar of a device's own screen is a card as wide as the cards
     over it, not a strip past them. */
  .hb-own { min-width: 0; --cf-out: 0px; --cf-r: var(--wa-r-md); --cf-lift: 0 0 0 1px var(--wa-line), var(--wa-shadow-card, 0 0 transparent); }
  /* Settings here scrolls with the device page, not in a box of its own, and
     starts at the tabs' left edge. Its side list sticks under the device's
     header, and only once the page has scrolled that far: measured from its
     own box it would start out pushed down on any long group. */
  .hb-own .ws-page { overflow: visible; }
  .hb-own .ws-split { padding: 16px 0 48px; }
  .hb-own .ws-nav { top: 76px; }
  /* Rooms and Voice start at the tabs' left edge too. Rooms' stage sticks
     under the header, with the page. */
  .hb-own :is(wa-rooms-editor, wa-voice-editor) { padding-left: 0; padding-right: 0; }
  .hb-own wa-rooms-editor { overflow: visible; --rm-side-top: 76px; }
  /* The device at the top of its page, small, so its pages and the rest it
     holds below are the page: a stage a hand wide beside its name, its sync
     state and its two counts. The stage is the device standing in a soft
     light from above, on a floor that gives back its reflection, lit along
     its edge in its device's color. */
  /* One slim row: the device small in its lit box, its name and facts, its
     sync state as a pill, and its two counts. The page under it is its
     pages; this row only says which device it is (Jesse, 2026-10-23). */
  .hb-hero { flex: 1 1 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-width: 0; }
  .hb-stage {
    position: relative; flex: none; width: 46px; height: 46px; border-radius: 14px; overflow: hidden; box-sizing: border-box;
    border: 1px solid transparent;
    background:
      radial-gradient(46% 70% at 50% 0%, var(--wa-stage-light) 0%, transparent 80%) padding-box,
      linear-gradient(180deg, var(--wa-stage-top) 0%, var(--wa-stage-bottom) 100%) padding-box,
      linear-gradient(140deg, var(--c) 0%, color-mix(in srgb, var(--c) 25%, transparent) 32%,
        var(--wa-card-mid) 64%, color-mix(in srgb, var(--c) 15%, transparent) 100%) border-box;
    box-shadow: var(--home-lift);
  }
  /* In the bar its edge is plain grey: the device's color is the dot in its
     facts line and the slots lit on the drawing, which keep their own --c. */
  .hb-bar .hb-stage { --c: var(--wa-line-strong); }
  .hb-floor {
    display: none; position: absolute; left: 0; right: 0; bottom: 0; height: 42px;
    background: linear-gradient(180deg, color-mix(in srgb, var(--wa-ink) 3%, transparent), transparent);
    border-top: 1px solid color-mix(in srgb, var(--wa-ink) 5%, transparent);
  }
  button.hb-call {
    display: inline-flex; align-items: baseline; gap: 6px; height: 28px; box-sizing: border-box; padding: 0 10px;
    border-radius: 999px; font: inherit; color: var(--wa-ink); cursor: pointer;
    background: var(--home-card); border: 1px solid var(--wa-line-strong); box-shadow: var(--home-lift);
  }
  button.hb-call:hover { background: var(--wa-hover); }
  button.hb-call:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hb-call-n { display: inline-flex; align-items: baseline; gap: 5px; line-height: 26px; }
  .hb-call-n b { font-size: 14px; font-weight: 400; font-variant-numeric: tabular-nums; }
  .hb-call-n b.none { color: var(--wa-faint); }
  .hb-call-n span { font-size: 12px; color: var(--wa-muted); }
  button.hb-call:hover .hb-call-n span { color: var(--wa-ink); }
  /* ── The picked device (mock A2, 2026-12-18) ──
     The list of devices, then the device's page: its name and how it
     stands, three tabs (What's on it, Settings, Setup), then the tab. */
  .hb { flex-wrap: nowrap; }
  .hb-ask-h { margin: 0 0 8px; font-size: 19px; font-weight: 600; letter-spacing: -.01em; }
  /* A phone: one pane at a time. The bare tab is the list, a device's
     address the device, with a way back. */
  @container hb (max-width: 819px) {
    .hb { flex-wrap: wrap; }
    .hb > * { flex: 1 1 100%; max-width: none; border: 0; }
  }
  .hb-lineup.only > .home-title { display: none; }

  /* The welcome, in a home with no devices yet: three numbered steps down
     the page, joined by a thin line. Install the app, pick the device on
     the lit stage, pair it. */
  .hw-wrap { width: min(1040px, 100%); margin: 0 auto; display: flex; flex-direction: column; gap: 28px; }
  .hw-steps { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; }
  .hw-step { display: grid; grid-template-columns: 28px minmax(0, 1fr); column-gap: 16px; }
  .hw-rail { display: flex; flex-direction: column; align-items: center; }
  .hw-num {
    width: 28px; height: 28px; flex: none; box-sizing: border-box; border-radius: 50%; display: grid; place-items: center;
    font-size: 12px; font-weight: 500; color: var(--wa-ink); background: var(--wa-card); border: 1px solid var(--wa-line-strong);
  }
  .hw-line { flex: 1; width: 1px; margin-top: 8px; background: var(--wa-line-strong); }
  .hw-step:last-child .hw-line { display: none; }
  .hw-body { min-width: 0; display: flex; flex-direction: column; gap: 14px; padding-bottom: 30px; }
  .hw-step:last-child .hw-body { padding-bottom: 0; }
  .hw-step-head { display: flex; flex-direction: column; gap: 3px; padding-top: 3px; }
  .hw-step-head h2 { margin: 0; font-size: 17px; font-weight: 500; letter-spacing: -.01em; overflow-wrap: anywhere; }
  .hw-step-head span { font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); overflow-wrap: anywhere; }
  .hw-install {
    display: flex; flex-wrap: wrap; align-items: center; gap: 20px 24px; padding: 16px; border-radius: 16px;
    background: var(--home-card); border: 1px solid var(--wa-line); box-shadow: var(--wa-shadow-card, none);
  }
  .hw-install-t { flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
  .hw-install-t p { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--wa-ink); overflow-wrap: anywhere; }
  .hw-qr { flex: none; margin: 0; display: flex; align-items: center; gap: 14px; }
  .hw-qr svg, .hw-qr-empty { display: block; width: 96px; height: 96px; box-sizing: border-box; border-radius: 10px; border: 1px solid var(--wa-line); }
  .hw-qr figcaption { display: flex; flex-direction: column; gap: 3px; max-width: 150px; font-size: 11.5px; line-height: 1.4; color: var(--wa-muted); }
  .hw-qr figcaption b { font-size: 12.5px; font-weight: 500; color: var(--wa-ink); }
  /* Pick one: both devices on Home's lit stage, its edge plain grey. The one
     picked is drawn in full with one thin green arc turning slowly round it;
     the other is faint inside a dashed ring. */
  .hb-stage.hw-stage { --c: var(--wa-line-strong); width: auto; height: auto; border-radius: 24px; display: flex; justify-content: center; padding: 28px 20px 30px; }
  .hw-choices { position: relative; display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 24px 72px; }
  button.hw-choice {
    display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 0; margin: 0;
    border: 0; border-radius: 24px; background: none; font: inherit; color: inherit; cursor: pointer;
  }
  button.hw-choice:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hw-ring { position: relative; width: 236px; height: 236px; display: grid; place-items: center; }
  .hw-ring > svg.hw-ring-track, .hw-ring > svg.hw-ring-arc { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; fill: none; }
  .hw-ring-track circle { stroke: var(--wa-line-strong); stroke-width: 1; stroke-dasharray: 4 5; transition: stroke .2s ease; }
  .hw-choice:hover:not(.on) .hw-ring-track circle { stroke: var(--wa-muted); }
  .hw-choice.on .hw-ring-track circle { stroke: color-mix(in srgb, var(--wa-hue-green) 28%, transparent); stroke-dasharray: none; }
  .hw-ring-arc { animation: hw-in .45s ease-out both, hw-spin 6s linear infinite; }
  .hw-ring-arc circle { stroke: var(--wa-hue-green); stroke-width: 1.5; stroke-linecap: round; }
  @keyframes hw-spin { to { transform: rotate(360deg); } }
  @keyframes hw-in { from { opacity: 0; } to { opacity: 1; } }
  .hw-ghost-art { position: relative; opacity: .45; transition: opacity .25s ease; }
  .hw-choice:hover .hw-ghost-art { opacity: .9; }
  .hw-choice.on .hw-ghost-art { opacity: 1; }
  .hw-ghost { stroke: color-mix(in srgb, var(--wa-ink) 28%, transparent); }
  .hw-ghost-lit { stroke: color-mix(in srgb, var(--wa-hue-green) 70%, transparent); }
  .hw-ghost-faint { stroke: color-mix(in srgb, var(--wa-ink) 13%, transparent); }
  .hw-ghost-faint-fill { fill: color-mix(in srgb, var(--wa-ink) 13%, transparent); }
  .hw-ghost-fill { fill: color-mix(in srgb, var(--wa-ink) 2.5%, transparent); }
  .hw-ghost-ink { fill: color-mix(in srgb, var(--wa-ink) 45%, transparent); font-family: inherit; }
  .hw-ghost-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .hw-ghost-ink-line { stroke: color-mix(in srgb, var(--wa-ink) 45%, transparent); }
  .hw-choice-t { display: flex; flex-direction: column; align-items: center; gap: 3px; }
  .hw-choice-t b { font-size: 14px; font-weight: 500; }
  .hw-choice.on .hw-choice-t b { color: var(--wa-green); }
  .hw-choice-t span { font-size: 11.5px; color: var(--wa-muted); }
  /* The easy way, over Pick one: one sign in on the iPhone, in a soft
     green card with the phone at its left. */
  .hw-easy {
    display: flex; align-items: flex-start; gap: 14px; padding: 14px 16px; border-radius: 16px;
    background: color-mix(in srgb, var(--wa-hue-green) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--wa-hue-green) 28%, transparent);
  }
  .hw-easy-i {
    flex: none; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center;
    background: color-mix(in srgb, var(--wa-hue-green) 16%, transparent); color: var(--wa-green);
  }
  .hw-easy-i svg { width: 18px; height: 18px; }
  .hw-easy-t { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .hw-easy-t b { font-size: 14px; font-weight: 500; color: var(--wa-green); }
  .hw-easy-t span { font-size: 13px; line-height: 1.5; color: var(--wa-ink); overflow-wrap: anywhere; }
  /* Pair it: the pairing card for the device picked, lit green. */
  .hw-pair {
    --c: var(--wa-hue-green); --lo-fill: var(--wa-card); --lo-mid: var(--wa-card-mid);
    ${g}
    display: flex; flex-direction: column; gap: 14px; padding: 18px 20px; border-radius: 18px; box-shadow: var(--wa-shadow-card, none);
  }
  .hw-pair-foot {
    display: flex; flex-wrap: wrap; gap: 8px 18px; padding-top: 14px; border-top: 1px solid var(--wa-line);
    font-size: 12.5px; line-height: 1.45; color: var(--wa-muted);
  }
  .hw-pair-foot a { color: var(--wa-ink); }
  @media (prefers-reduced-motion: reduce) {
    .hw-ring-arc { animation: none; }
  }
  /* On a phone the two stay side by side, smaller. */
  @media (max-width: 640px) {
    .hb-stage.hw-stage { padding: 20px 8px 22px; }
    .hw-ring { width: 118px; height: 118px; }
    .hw-ghost-art { transform: scale(.5); }
    .hw-choices { flex-wrap: nowrap; gap: 14px; }
  }
  /* A watch's two addresses, always under the bar: a slim hairline card of
     two lines with Edit at the right, and the form in its place while it is
     open. */
  .hb-addrs { min-width: 0; }
  .hb-addrs:not(.editing) {
    padding: 9px 10px 9px 14px; border: 1px solid var(--wa-line); border-radius: 14px; background: var(--home-card, var(--wa-card));
  }
  .hb-name { display: flex; flex-direction: column; gap: 1px; padding: 0 2px; min-width: 0; }
  .hb-name h2 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 26px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; line-height: 1.15; overflow-wrap: anywhere; }
  .hb-facts i { display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: var(--c); vertical-align: 1px; }
  .hb-facts { font-size: 12px; line-height: 1.45; color: var(--wa-muted); overflow-wrap: anywhere; }
  /* The sync state in a well lit in its color: a chip, its word and what it
     means, and when the device was last heard from. */
  .hb-state {
    --c: var(--wa-muted); --lo-fill: var(--wa-card); --lo-mid: var(--wa-card-mid);
    ${g}
    border-width: 1px;
    display: flex; align-items: center; gap: 8px; min-height: 28px; box-sizing: border-box; padding: 3px 12px 3px 4px; border-radius: 999px;
  }
  .hb-state.synced { --c: var(--wa-green); }
  .hb-state.waiting { --c: var(--wa-amber); }
  .hb-state.rejected { --c: var(--error-color); }
  .hb-state.asleep { --c: var(--wa-faint); }
  /* Only Synced and Not synced wear a glyph; the rest start on their words. */
  .hb-state.plain { padding-left: 12px; }
  .hb-state.asleep .hb-state-t b { color: var(--wa-label); }
  .hb-state-chip {
    width: 20px; height: 20px; flex: none; box-sizing: border-box; border-radius: 50%; display: grid; place-items: center;
    border: 1px solid var(--c); color: var(--c);
  }
  .hb-state-chip svg.ui-icon { width: 11px; height: 11px; }
  .hb-state-t { min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 6px; }
  .hb-state-t b { font-size: 12.5px; font-weight: 500; color: var(--c); }
  .hb-state-t span { font-size: 12px; color: var(--wa-muted); overflow-wrap: anywhere; }
  .hb-seen { flex: none; display: flex; align-items: baseline; gap: 4px; padding-left: 8px; border-left: 1px solid var(--wa-line); }
  .hb-seen span { font-size: 12px; color: var(--wa-muted); }
  .hb-seen b { font-size: 12px; font-weight: 400; color: var(--wa-label); }
  /* A door per page, each opening it on this device: a chip in the page's
     section hue, its name, how many it holds, and a line on what it is for. */
  .hb-doors { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(208px, 100%), 1fr)); gap: 10px; margin-top: -6px; }
  a.hb-door, button.hb-door {
    display: flex; flex-direction: column; gap: 12px; min-height: 104px; box-sizing: border-box; padding: 13px 14px 14px;
    border-radius: 14px; font: inherit; text-align: left; cursor: pointer; text-decoration: none; color: var(--wa-ink);
    background: var(--home-card); border: 1px solid var(--wa-line-strong); box-shadow: var(--home-lift);
    transition: background-color .15s ease, border-color .15s ease, transform .15s ease;
  }
  a.hb-door:hover, button.hb-door:hover { background: var(--wa-hover); transform: translateY(-1px); }
  a.hb-door:focus-visible, button.hb-door:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hb-door-top { display: flex; align-items: center; gap: 10px; }
  .hb-door-chip {
    width: 26px; height: 26px; flex: none; box-sizing: border-box; border-radius: 7px; display: grid; place-items: center;
    border: 1px solid var(--h); color: var(--h);
  }
  .hb-door-chip svg.ui-icon { width: 14px; height: 14px; }
  .hb-door-l { flex: 1; min-width: 0; font-size: 13.5px; font-weight: 500; overflow-wrap: anywhere; }
  .hb-door-n { flex: none; font-size: 20px; font-weight: 300; line-height: 1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
  .hb-door-n.none { font-size: 12.5px; font-weight: 400; letter-spacing: 0; color: var(--wa-faint); }
  .hb-door-foot { display: flex; align-items: flex-end; gap: 8px; }
  .hb-door-b { flex: 1; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  /* The Pages door draws the watch's first pages instead of its line: one
     screen of each, small, with the screen's corners and no watch case. */
  /* The pictures sit from the left, so two pages read as a pair. The Menus
     door's three spread across instead (\`wa-menu-thumbs\`): there are always
     three, so they line up with both edges. */
  .hb-door-pages {
    flex: 1; min-width: 0; height: var(--hb-screen-h); display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0 5px;
    overflow: hidden; pointer-events: none;
  }
  .hb-page { flex: none; display: block; line-height: 0; }
  /* The Complications door's strip: each complication's card picture on a
     black tile, all one height, a round one cut to a circle. */
  .hb-door-comps {
    flex: 1; min-width: 0; height: var(--hb-comp-h); display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0 5px;
    overflow: hidden; pointer-events: none;
  }
  .hb-comp {
    flex: none; display: block; height: var(--hb-comp-h); box-sizing: border-box; border-radius: 8px;
    background-color: var(--wa-art-screen); background-repeat: no-repeat; background-position: center; background-size: contain;
    box-shadow: 0 0 0 1px var(--wa-line-strong);
  }
  .hb-comp.round { border-radius: 50%; }
  .hb-page .wa-watch { padding: 0; margin: 0; background: none; box-shadow: 0 0 0 1px var(--wa-line-strong); border-radius: var(--wf-radius, 6px); }
  .hb-page .wa-watch::before, .hb-page .wa-watch::after { display: none; }
  .hb-page .wa-watch > .wp-screen { max-height: var(--hb-screen-h); }
  .hb-page .wp-fold { display: none; }
  .hb-door-go { flex: none; display: grid; color: var(--wa-label); opacity: 0; transform: translateX(-3px); transition: opacity .15s ease, transform .15s ease; }
  .hb-door-go svg.ui-icon { width: 14px; height: 14px; }
  a.hb-door:hover .hb-door-go, button.hb-door:hover .hb-door-go,
  a.hb-door:focus-visible .hb-door-go, button.hb-door:focus-visible .hb-door-go { opacity: 1; transform: none; }
  @media (prefers-reduced-motion: reduce) {
    a.hb-link, a.hb-door, button.hb-door, .hb-door-go { transition: none; }
    a.hb-door:hover, button.hb-door:hover { transform: none; }
  }
  /* The rename field, the Remove step and the notes, in the detail. */
  .dev-paired {
    display: flex; align-items: flex-start; gap: 8px; padding: 9px 11px;
    border: 1px solid var(--wa-green); border-radius: 10px;
    font-size: 13px; line-height: 1.4; color: var(--wa-ink);
  }
  .dev-paired svg { flex: none; width: 16px; height: 16px; margin-top: 1px; color: var(--wa-green); }
  .dev-paired b { font-weight: 600; color: var(--wa-green); }
  .dev-note { margin: 0; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--wa-line); font-size: 12.5px; color: var(--wa-muted);
    display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
  .dev-note.warn { color: var(--wa-amber); border-color: var(--wa-amber-line, var(--wa-line)); }
  .dev-note.err { color: var(--wa-need); border-color: color-mix(in srgb, var(--wa-need) 40%, var(--wa-line)); }
  .dev-note button { padding: 0; border: 0; background: none; font: inherit; font-weight: 600; color: var(--wa-ink); cursor: pointer;
    text-decoration: underline; text-underline-offset: 2px; }
  .hb-ask {
    display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border-radius: 14px;
    border: 1px solid color-mix(in srgb, var(--error-color) 45%, var(--wa-line)); background: var(--wa-card);
  }
  .hb-ask p { margin: 0; font-size: 13px; line-height: 1.5; color: var(--wa-ink); }
  .hb-ask p.quiet { color: var(--wa-muted); }
  .dev-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .dev-acts button { height: 32px; padding: 0 14px; border-radius: 999px; }
  .dev-acts button.danger { display: inline-flex; align-items: center; gap: 6px; font-weight: 500; }
  .dev-acts button.danger svg.ui-icon { width: 14px; height: 14px; }
  .dev-small { margin: 0; font-size: 11.5px; color: var(--wa-muted); }
  .dev-err { margin: 0; font-size: 12.5px; color: var(--error-color); }
  /* Pair a device: a sheet with the link glyph in a filled teal square, a
     sentence-case title with one line under it, and a round close button. */
  dialog.pair-dialog {
    --home-card: var(--wa-card);
    --home-lift: var(--wa-shadow-ctl, none);
    --pair-teal: color-mix(in srgb, var(--wa-hue-green) 62%, var(--wa-hue-blue));
    width: min(560px, calc(100vw - 32px)); border-radius: 22px; border-color: var(--wa-line-strong);
    background: var(--home-card); box-shadow: var(--home-lift), var(--wa-shadow-pop);
  }
  .pair-head { display: flex; align-items: center; gap: 12px; padding: 18px 18px 6px 20px; flex: none; }
  .pair-chip {
    width: 40px; height: 40px; flex: none; box-sizing: border-box; border-radius: 12px; display: grid; place-items: center;
    background: var(--pair-teal); color: white; box-shadow: var(--wa-shadow-ctl, none);
  }
  .pair-chip svg.ui-icon { width: 19px; height: 19px; }
  .pair-head-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .pair-head h2 { margin: 0; font-size: 19px; font-weight: 650; line-height: 1.25; letter-spacing: -.01em; color: var(--wa-ink); }
  .pair-head-t > span { font-size: 13px; color: var(--wa-muted); overflow-wrap: anywhere; }
  .pair-head > button.icon {
    width: 30px; height: 30px; min-height: 0; padding: 0; flex: none; border: 0; border-radius: 50%;
    display: grid; place-items: center; background: var(--wa-hover); color: var(--wa-muted);
  }
  .pair-head > button.icon:hover { color: var(--wa-ink); }
  .pair-head > button.icon svg.ui-icon { width: 15px; height: 15px; }
  dialog.pair-dialog > .xfer-body { --xf-pad: 12px 20px 20px; gap: 12px; }
  @media (max-width: 640px) {
    .pair-head { padding: 14px 12px 4px 14px; }
    dialog.pair-dialog > .xfer-body { --xf-pad: 10px 12px 14px; }
  }
  @media (max-width: 720px) {
    .hb-name h2 { font-size: 17px; }
  }
  @media (max-width: 640px) {
    .home-pad { padding: 14px 12px 32px; }
    .home-head h1 { font-size: 22px; }
  }
`;export{de as a,le as b,pe as c,U as d,ce as e,ze as f,We as g,re as h,Re as i,Ce as j,He as k,je as l,Oe as m,Ie as n,Ne as o,Fe as p,Le as q,Me as r,Ue as s,Ve as t,Be as u,$e as v,Ke as w,qe as x,Ge as y};
