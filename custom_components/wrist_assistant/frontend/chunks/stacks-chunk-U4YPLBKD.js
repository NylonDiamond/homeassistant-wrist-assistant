import{b as v}from"./stacks-chunk-T6OXD5XL.js";import{be as x}from"./stacks-chunk-XJOE63XK.js";import{ka as w}from"./stacks-chunk-KZ6IPU6Q.js";import{m as d}from"./stacks-chunk-A7DYONWX.js";import{a as y,b as h,f as o,g as c,i as l}from"./stacks-chunk-HLU4S7DW.js";import{e as g}from"./stacks-chunk-347HX2DE.js";var H={phone:1.6,pad:540/858,watch:334/280},L={phone:170,pad:340,watch:170},S=24,Q=9,Z=14;function tt(t,a,e){let r=a<480?14:S,i=a<480&&t!=="pad"?140:L[t],s=Math.max(1,Math.floor((Math.max(a,i)+r)/(i+r))),p=Math.floor((Math.max(a,i)-(s-1)*r)/s);return{well:t,cols:Math.min(s,Math.max(e,1)),width:p,height:Math.round(p*H[t])}}function et(t){return`grid-template-columns:repeat(${t.cols},${t.width}px)`}function I(t,a){let e=a.filter(i=>t.some(s=>w(s,i.ownerId))),r=e.length===0?t.length:e.length;return r===0?"Not on a device":e.length===1?e[0].name:`${r} ${r===1?"device":"devices"}`}function P(t){return[...new Map(t.map(e=>[g(e)?"pad":e.kind,v(e.kind,g(e))])).values()]}function at(t){let a=t.pick!==void 0,e=t.devices.filter(i=>t.owners.some(s=>w(s,i.ownerId))),r=t.grid.cols>1&&t.index%t.grid.cols>=t.grid.cols-(t.grid.width<200?2:1)&&t.index%t.grid.cols>0;return o`<div class="ap-card ${t.owners.length===0?"none":""} ${a?"picking":""} ${t.pick?.on===!0?"picked":""} ${t.ask===void 0?"":"asking"} ${t.devicesOpen||t.moreOpen?"over":""} ${r?"last":""} ${t.index%t.grid.cols===0&&t.grid.width<230?"first":""}"
    role="listitem" data-card=${t.key} title=${t.title} @click=${t.onOpen}>
    <div class="ap-well ${t.grid.well}" style=${`height:${t.grid.height}px`} aria-hidden="true">${t.picture}${t.kind??l}</div>
    <div class="ap-name-row">${t.pick?.box??l}
      <button type="button" class="ap-open" title=${t.title} tabindex=${a?"-1":"0"}><b class="ap-name">${t.name}</b><small class="ap-detail">${t.detail}</small></button>
    </div>
    <div class="ap-on-w">
      <button type="button" class="ap-on ${t.devicesOpen?"open":""} ${t.owners.length===0?"none":""}" aria-expanded=${t.devicesOpen?"true":"false"}
        title=${t.devicesTitle} tabindex=${a?"-1":"0"}
        @click=${i=>{a||(i.stopPropagation(),t.onDevices())}}>${P(e)}<span class="ap-on-t">${I(t.owners,t.devices)}</span>${t.note===void 0?l:o`<span class="ap-on-note ${t.note.ok?"ok":""}" title=${t.note.text}>${x("info")}</span>`}</button>
      ${a||t.more===void 0?l:o`<span class="ap-menu-w" @click=${i=>i.stopPropagation()}>
        <button type="button" class="ap-menu ${t.moreOpen?"on":""}" aria-haspopup="menu" aria-expanded=${t.moreOpen?"true":"false"} title="More" aria-label=${`More for ${t.name}`}
          @click=${()=>t.onMore(!t.moreOpen)}>${x("more")}</button>
        ${t.moreOpen?o`<div class="ap-more-pop" role="menu" aria-label=${`More for ${t.name}`}>${t.more.map(i=>o`<button type="button" class="ap-more-row ${i.danger?"danger":""}"
          role="menuitem" title=${i.title??l} ?disabled=${i.disabled===!0}
          @click=${()=>{t.onMore(!1),i.onPick()}}>${i.label}</button>`)}</div>`:l}
      </span>`}
      ${t.devicesOpen?o`<div class="ap-pop" @click=${i=>i.stopPropagation()}>${t.devicesList()}</div>`:l}
    </div>
    ${t.ask===void 0?l:o`<div class="ap-ask-w" @click=${i=>i.stopPropagation()}>${t.ask}</div>`}
  </div>`}var ot=h`
  .lt-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
  /* The switches stay together, and go under the pills together. */
  .lt-right { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; margin-left: auto; min-width: 0; }
  @media (max-width: 640px) { .lt-right { justify-content: flex-start; margin-left: 0; } }
  .lt-pills { display: flex; flex-wrap: wrap; gap: 4px; min-width: 0; margin-left: -4px; }
  .lt-pill {
    display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 13px; box-sizing: border-box; border: 0; border-radius: 17px;
    background: none; color: var(--wa-muted); font: inherit; font-size: 14px; white-space: nowrap; cursor: pointer;
  }
  .lt-pill:hover { background: var(--wa-hover); color: var(--wa-ink); }
  .lt-pill.on { background: var(--wa-ink); color: var(--wa-bg); font-weight: 560; }
  .lt-pill:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .lt-pill small { font-size: 12.5px; font-weight: 400; opacity: .75; font-variant-numeric: tabular-nums; }
  .lt-pill svg { display: block; flex: none; width: auto; height: 17px; }
  .lt-pill svg.ui-icon { width: 13px; height: 13px; opacity: .8; }
  .lt-new {
    display: inline-flex; align-items: center; gap: 7px; flex: none; height: 38px; padding: 0 18px 0 14px; box-sizing: border-box; border: 0; border-radius: 19px;
    background: var(--wa-primary-bg); color: var(--wa-primary-ink); font: inherit; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer;
  }
  .lt-new:hover:not(:disabled), .lt-new.on { background: color-mix(in srgb, var(--wa-primary-bg) 88%, var(--wa-ink)); }
  .lt-new:focus-visible { outline: 2px solid var(--stack-mint, var(--wa-accent)); outline-offset: 2px; }
  .lt-new:disabled { opacity: .45; cursor: default; }
  .lt-new svg { display: block; width: 16px; height: 16px; }
  /* A run of cards of one kind under its name. */
  .lt-group { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
  .lt-group-h { display: flex; align-items: baseline; gap: 8px; margin: 0; font-size: 16px; font-weight: 600; color: var(--wa-ink); }
  .lt-group-h small { font-size: 13px; font-weight: 400; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  .lt-group-h em { margin-left: 6px; font-size: 13px; font-weight: 400; font-style: normal; color: var(--wa-faint); }
`,it=h`
  .ap-grid { display: grid; gap: 30px 24px; align-items: start; justify-content: start; }
  .ap-card { position: relative; z-index: 1; min-width: 0; cursor: pointer; }
  .ap-card.over { z-index: 6; }
  .ap-well {
    position: relative; display: grid; place-items: start center; overflow: hidden; border-radius: 16px; background: #0e0f11;
    box-shadow: 0 0 0 1px var(--wa-line); transition: transform .18s cubic-bezier(.2, .8, .3, 1), box-shadow .18s;
  }
  .ap-well > * { pointer-events: none; }
  .ap-well.watch { padding-top: 14px; box-sizing: border-box; border-radius: 28px; background: #000; }
  .ap-well.watch.mid { place-items: center; padding: 0; }
  @media (hover: hover) { .ap-card:hover .ap-well { transform: translateY(-4px); box-shadow: 0 0 0 2px var(--wa-line-strong), var(--wa-shadow-lift); } }
  .ap-card:has(.ap-open:focus-visible) .ap-well { box-shadow: 0 0 0 3px var(--stack-mint, var(--wa-accent)); }
  @media (prefers-reduced-motion: reduce) { .ap-well { transition: none; } .ap-card:hover .ap-well { transform: none; } }
  .ap-card.picked .ap-well { box-shadow: 0 0 0 3px var(--wa-ink); }
  .ap-card.picking { user-select: none; }
  .ap-name-row { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 10px 2px 0; }
  .ap-open { display: flex; align-items: baseline; gap: 8px; flex: 1; min-width: 0; padding: 0; border: 0; outline: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .ap-name { flex: 1; min-width: 0; font-size: 14px; font-weight: 540; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ap-detail { flex: none; font-size: 12.5px; color: var(--wa-muted); white-space: nowrap; }
  .ap-on-w { position: relative; display: flex; align-items: center; gap: 4px; min-width: 0; min-height: 28px; }
  .ap-on {
    display: inline-flex; align-items: center; gap: 6px; flex: 0 1 auto; min-width: 0; height: 26px; margin-left: -5px; padding: 0 7px; border: 0; border-radius: 7px;
    background: none; color: var(--wa-muted); font: inherit; font-size: 13px; cursor: pointer;
  }
  .ap-on:hover, .ap-on.open { background: var(--wa-hover); color: var(--wa-ink); }
  .ap-on.none { color: var(--wa-amber); }
  .ap-on:focus-visible, .ap-menu:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ap-on .hb-shape { display: block; flex: none; width: auto; height: 14px; }
  .ap-on-t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ap-on-note { display: inline-flex; color: var(--wa-need); } .ap-on-note.ok { color: var(--wa-muted); } .ap-on-note svg { width: 13px; height: 13px; }
  .ap-menu-w { position: relative; flex: none; margin-left: auto; }
  .ap-menu { display: grid; place-items: center; width: 28px; height: 26px; padding: 0; border: 0; border-radius: 7px; background: none; color: var(--wa-muted); cursor: pointer; }
  .ap-menu:hover, .ap-menu.on { background: var(--wa-hover); color: var(--wa-ink); }
  .ap-menu svg { width: 16px; height: 16px; }
  @media (hover: hover) { .ap-card:not(:hover, :focus-within, .over) .ap-menu { opacity: 0; } }
  .ap-pop { position: absolute; z-index: 8; left: -8px; top: calc(100% + 4px); width: max-content; max-width: min(320px, calc(100vw - 32px)); cursor: default; }
  .ap-card.last .ap-pop { left: auto; right: -8px; }
  .ap-ask-w { padding: 6px 2px 0; cursor: default; }
  .ap-more-w { position: relative; flex: none; }
  .ap-more-btn { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 10px; background: none; color: var(--wa-muted); cursor: pointer; }
  .ap-more-btn:hover, .ap-more-btn.on { background: var(--wa-hover); color: var(--wa-ink); }
  .ap-more-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ap-more-btn svg { width: 17px; height: 17px; }
  .ap-more-pop {
    position: absolute; z-index: 20; right: 0; top: calc(100% + 6px); box-sizing: border-box; min-width: 224px; padding: 6px; border-radius: 12px;
    background: var(--wa-card); color: var(--wa-ink); box-shadow: 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop); cursor: default;
  }
  .ap-card.first .ap-more-pop { right: auto; left: 0; }
  .ap-more-row {
    display: flex; align-items: center; gap: 10px; width: 100%; min-height: 38px; padding: 6px 12px; box-sizing: border-box; border: 0; border-radius: 8px;
    background: none; color: inherit; font: inherit; font-size: 14px; text-align: left; white-space: nowrap; cursor: pointer;
  }
  .ap-more-row:hover:not(:disabled), .ap-more-row:focus-visible { outline: none; background: color-mix(in srgb, var(--wa-ink) 8%, transparent); }
  .ap-more-row:disabled { opacity: .45; cursor: default; }
  .ap-more-row.danger { color: light-dark(#c4392c, #f0766a); }
  .ap-more-mark { display: inline-grid; place-items: center; flex: none; width: 18px; color: var(--wa-muted); }
  .ap-more-mark svg { display: block; width: auto; height: 18px; } .ap-more-mark svg.ui-icon { width: 15px; height: 15px; }
  .ap-more-row[aria-checked="true"] .ap-more-mark { color: var(--stack-mint, var(--wa-accent)); }
  @media (max-width: 640px) { .ap-grid { gap: 20px 14px; } }
`;var E={hold:c`<circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="9.5" opacity=".45"></circle>`,tile:c`<rect x="4" y="5" width="16" height="14" rx="4"></rect><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"></circle><circle cx="12" cy="12" r="5" opacity=".5"></circle>`,swipe:c`<rect x="3" y="5" width="7.5" height="7.5" rx="2"></rect><rect x="13.5" y="5" width="7.5" height="7.5" rx="2" opacity=".5"></rect><path d="M7 18h10"></path><path d="M14 15l3 3-3 3"></path>`,list:c`<circle cx="5.5" cy="7" r="1.4" fill="currentColor" stroke="none"></circle><circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none"></circle><circle cx="5.5" cy="17" r="1.4" fill="currentColor" stroke="none"></circle><path d="M9.5 7h10"></path><path d="M9.5 12h10"></path><path d="M9.5 17h7"></path>`,voice:c`<rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"></path><path d="M12 18v3"></path>`,room:c`<path d="M4 11l8-6.5 8 6.5"></path><path d="M6 9.5V20h12V9.5"></path><circle cx="12" cy="14.5" r="2" fill="currentColor" stroke="none"></circle>`,web:c`<circle cx="12" cy="12" r="8.5"></circle><path d="M3.5 12h17"></path><path d="M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"></path>`,crop:c`<path d="M7 3v14h14"></path><path d="M3 7h14v14"></path>`,face:c`<rect x="5" y="3" width="14" height="18" rx="5"></rect><path d="M8.5 9h7"></path><circle cx="9.5" cy="15" r="1.6"></circle><circle cx="14.5" cy="15" r="1.6"></circle>`,radial:c`<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"></circle><circle cx="12" cy="4.5" r="1.8"></circle><circle cx="19.5" cy="12" r="1.8"></circle><circle cx="12" cy="19.5" r="1.8"></circle><circle cx="4.5" cy="12" r="1.8"></circle>`},T={pages:{art:"swipe",label:"On your watch",how:"Swipe left or right to move between pages. Tap a tile to use it. Touch and hold a tile for its quick menu.",use:"Your everyday controls, like lights, scenes and cameras. The first page is the one the app starts on."},menus:{art:"radial",label:"On your watch",get how(){return d("Touch and hold a tile, slide to the middle, then to a slot, and lift your finger. Turn the Digital Crown in the middle for the Anywhere menu.","Touch and hold a tile, slide to the middle, then to a slot, and lift your finger. Turn the crown in the middle for the Anywhere menu.")},use:"Shortcuts and quick controls without leaving the page you are on."},"status-pages":{art:"list",label:"On your watch",get how(){return d("Open one from a status page tile, from a menu slot, or by asking Siri to show a status page.","Open one from a status page tile, from a menu slot, or, on an Apple device, by asking Siri to show a status page.")},use:"Checking things fast. A status page only shows things. To control something, use a tile."},rooms:{art:"room",label:"On your watch",how:"While the app is open, the watch opens the page you set for the room you walk into.",use:"A page for each room, like the kitchen lights in the kitchen. It needs a sensor that knows your room, like Bermuda."},point:{art:"room",label:"On your watch",how:"Face a lamp or a switch in the room you are in and tap a point control tile. It controls the thing you aim at.",use:"Things you control often from one spot, like the lamp by the sofa. It needs the room sensor from Rooms."},voice:{art:"voice",label:"On your watch",how:"Tap an Assist tile or an Ask Assist menu slot, then talk. A Speak tile or slot plays your words on your speakers.",use:'Asking Home Assistant things hands free, and one tap phrases like "Dinner is ready" from Speak from List.'},"watch-complications":{art:"face",label:"On your watch",get how(){return d("Touch and hold the watch face, tap Edit, then pick HouseLit for a complication spot.","Touch and hold the watch face, tap Edit or Customize, then pick HouseLit for a complication spot.")},use:"Seeing things at a glance without opening the app, like the temperature or whether the door is locked."},"http-actions":{art:"web",label:"On your watch",how:"Tap a tile, pick a menu slot or tap a complication. Home Assistant sends the request for the watch.",use:"Things Home Assistant has no button for, like a webhook or a call to another service."},cameras:{art:"crop",label:"In your alerts",get how(){return d("When an alert has a camera picture, your watch and iPhone show only the part you frame here.","When an alert has a camera picture, your watch and phone show only the part you frame here.")},use:"Doorbell and motion alerts, so the door or the person fills the small screen. The full camera view still shows the whole picture."},"home-map":{art:"room",label:"On your watch",get how(){return d("Open the map from a Home map tile. Turn the Digital Crown to zoom into a room, tap a pin to use its device, or tap a room for its page.","Open the map from a Home map tile. Turn the crown to zoom into a room, tap a pin to use its device, or tap a room for its page.")},use:"Seeing at a glance which lights are on and where, and reaching a device by where it is in your home."}};function M(t){return Object.hasOwn(T,t)?T[t]:void 0}function ct(t){return o`<section class="howto" aria-label=${t.label}>
    <span class="howto-chip"><svg class="howto-art" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${E[t.art]}</svg></span>
    <span class="howto-t">
      <span class="howto-k">${t.label}</span>
      <b>${t.how}</b>
      <span class="howto-use"><span class="howto-k">Good for</span> ${t.use}</span>
    </span>
  </section>`}var dt=h`
  .howto {
    position: relative; z-index: 1; display: flex; align-items: flex-start; gap: 12px;
    width: min(560px, calc(100% - 24px)); box-sizing: border-box; margin: 4px auto 10px; padding: 12px 14px;
    border: 1px solid var(--wa-line-strong); box-shadow: var(--wa-shadow-card, none); border-radius: 16px; background: var(--wa-card); color: var(--wa-ink);
  }
  .howto-chip {
    flex: none; width: 38px; height: 38px; box-sizing: border-box; display: grid; place-items: center;
    border: 1px solid var(--howto-hue, var(--wa-stage-hue, var(--wa-line-strong))); border-radius: 12px; color: var(--wa-ink);
  }
  .howto-art { width: 22px; height: 22px; }
  .howto-t { display: flex; flex-direction: column; gap: 3px; min-width: 0; font-size: 13px; line-height: 1.4; }
  .howto-t > b { font-weight: 600; }
  .howto-k { font-size: 12px; font-weight: 600; color: var(--wa-muted); }
  .howto-use { font-size: 12.5px; color: var(--wa-label); }
  .howto-use > .howto-k { margin-right: 4px; }
`;var z=()=>d("Digital Crown","crown"),f={pages:{seconds:8,hue:"var(--wa-hue-blue)",still:70,groups:[{title:"On your watch",steps:["**Swipe** left or right to move between pages.","**Tap** a tile to use it. The porch light turns on."]}],windows:[[0,46],[48,97]],get use(){return M("pages").use},tip:"Touch and hold a tile for its quick menu. The Menus tab sets what is in it."},menus:{seconds:16,hue:"var(--wa-hue-purple)",still:83,get groups(){return[{title:"A tile's menu",steps:["**Touch and hold** a tile. A + shows in the middle.","**Slide** to the middle, then to a slot, and **lift** your finger."]},{title:"The Anywhere menu",steps:[`**Hold** any tile, slide to the **middle**, then **turn the ${z()}**.`,"**Slide** to a slot, then **lift** your finger."]}]},windows:[[0,12],[13,46],[48,73],[74,97]],use:"Shortcuts and quick controls without leaving the page you are on.",tip:"On a page with room, you can also hold an empty spot for the Anywhere menu. Slide to the red X to cancel.",kinds:[["By type","One menu for each kind of tile. Every light gets the light menu."],["One tile","A menu for one tile only. It takes the place of its type's menu."],["Anywhere","The same shortcuts from every page."]]},"status-pages":{seconds:8,hue:"var(--wa-hue-orange)",still:70,get groups(){return[{title:"On your watch",steps:[d("**Open** one from a status page tile, a menu slot, or by asking Siri.","**Open** one from a status page tile, a menu slot, or, on an Apple device, by asking Siri."),`**Read** it. Turn the ${z()} to see more.`]}]},windows:[[0,46],[48,97]],use:"Checking things fast: lights that are on, low batteries, open windows. A status page only shows things. To change one, use a tile.",tip:"To put one on a page, add a status page tile on the Pages tab."},complications:{seconds:8,hue:"var(--wa-hue-green)",still:70,get groups(){return[{title:"On your watch",steps:[d("**Touch and hold** the watch face. Tap **Edit**.","**Touch and hold** the watch face. Tap **Edit** or **Customize**."),"**Pick** a spot, then pick **HouseLit**.","**Tap** it to run its tap action, like opening a page."]}]},windows:[[0,33],[35,66],[68,97]],use:"Seeing things without opening the app, like the temperature or whether the door is locked.",tip:"You make the design here. You put it on a face on the watch."}};function W(t){return t.split("**").map((a,e)=>e%2===1?o`<b>${a}</b>`:o`${a}`)}var j={bulb:"M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z",lock:"M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",play:"M6 4l14 8-14 8z",temp:"M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z",camera:"M3 7h12v10H3zM15 10l6-3v10l-6-3",house:"M3 11l9-7 9 7v9H3z",fan:"M12 10c0-4 1-7 4-7 2 0 2 3 0 5M14 12c4 0 7 1 7 4 0 2-3 2-5 0M12 14c0 4-1 7-4 7-2 0-2-3 0-5M10 12c-4 0-7-1-7-4 0-2 3-2 5 0",list:"M9 6h11M9 12h11M9 18h8M4 6h.5M4 12h.5M4 18h.5",plus:"M12 5v14M5 12h14",minus:"M5 12h14",power:"M12 3v9M6.4 6.4a8 8 0 1 0 11.2 0",sun:"M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4",palette:"M12 3a9 9 0 1 0 0 18 3 3 0 0 0 0-6 3 3 0 0 1 0-6 3 3 0 0 0 0-6z",moon:"M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z",mic:"M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",pages:"M3 5h7.5v7.5H3zM13.5 5H21v7.5h-7.5zM5 17h14",alert:"M12 8v5M12 16h.01"},u=(t,a="tl-ic")=>o`<svg class=${a} viewBox="0 0 24 24" aria-hidden="true"><path d=${j[t]}></path></svg>`,n=(t,a,e,r)=>o`<div class="tl-t ${t}">${u(a)}<span>${e}<small>${r}</small></span></div>`,b=(t,a)=>o`${t.map((e,r)=>{let i=(-90+r*(360/t.length))*(Math.PI/180),s=Math.round(Math.cos(i)*58),p=Math.round(Math.sin(i)*58);return o`<div class="tl-slot ${a?.index===r?a.cls:""}" style=${`left:${s}px;top:${p}px`}>${u(e,"")}</div>`})}`;function D(){return o`<div class="tl-clock">10:09</div>
    <div class="tl-strip">
      <div class="tl-pg"><div class="tl-grid">
        ${n("c-yellow","bulb","Living room","On")}${n("c-orange","lock","Front Door","Locked")}
        ${n("c-purple","play","Movie","Scene")}${n("c-blue","temp","Hall","21\xB0")}
      </div></div>
      <div class="tl-pg"><div class="tl-grid">
        ${n("c-ink","camera","Driveway","Camera")}${n("tl-porch","bulb","Porch",o`<i class="tl-word"></i>`)}
        ${n("c-green","house","Garage","Closed")}${n("c-pink","fan","Fan","Off")}
      </div></div>
    </div>
    <div class="tl-dots"><i class="tl-d1"></i><i class="tl-d2"></i></div>
    <div class="tl-finger"></div>`}function G(){return o`<div class="tl-clock">10:09</div>
    <div class="tl-grid">
      ${n("tl-lr","bulb","Living room",o`<i class="tl-word"></i>`)}${n("c-orange","lock","Front Door","Locked")}
      ${n("c-blue","temp","Hall","21\xB0")}${n("c-green","house","Garage","Closed")}
    </div>
    <div class="tl-dim"></div>
    <div class="tl-ring"></div>
    <div class="tl-radial tl-ra">
      <div class="tl-arms">${b(["sun","palette","minus","plus","power"],{index:4,cls:"tl-hit-a"})}</div>
      <div class="tl-mid">${u("plus","")}</div>
      <div class="tl-name tl-na">Turn off</div>
    </div>
    <div class="tl-radial tl-rb1">
      <div class="tl-arms">${b(["lock","lock","alert","minus","minus"])}</div>
      <div class="tl-mid">${u("plus","")}</div>
    </div>
    <div class="tl-radial tl-rb2">
      ${b(["play","moon","mic","pages","list"],{index:0,cls:"tl-hit-b"})}
      <div class="tl-mid">${u("plus","")}</div>
      <div class="tl-name tl-nany">Anywhere menu</div>
      <div class="tl-name tl-nb">Movie scene</div>
    </div>
    <div class="tl-toast tl-ta"><i></i>Living room is off</div>
    <div class="tl-toast tl-tb"><i></i>Movie scene is on</div>
    <div class="tl-finger"></div>`}function Y(){let t=(a,e)=>o`<div class="tl-row"><i></i>${a}<span>${e}</span></div>`;return o`<div class="tl-clock">10:09</div>
    <div class="tl-grid">
      ${n("c-orange tl-stile","list","Lights on","3")}${n("c-purple","play","Movie","Scene")}
      ${n("c-blue","temp","Hall","21\xB0")}${n("c-green","house","Garage","Closed")}
    </div>
    <div class="tl-sheet"><h5>Lights on</h5><div class="tl-rows">
      ${t("Kitchen","On")}${t("Office","80%")}${t("Porch","On")}${t("Hall lamp","40%")}${t("Garden","On")}
    </div></div>
    <div class="tl-finger"></div>`}function _(){return o`<div class="tl-face">
      <div class="tl-fdate">SUN 15</div>
      <div class="tl-ftime">10:09</div>
      <div class="tl-cmp tl-ca tl-target"><span class="tl-old">+</span><span class="tl-new"><b>21°</b></span></div>
      <div class="tl-cmp tl-cc">72%</div>
      <div class="tl-cmp tl-cb">${u("moon","")}</div>
    </div>
    <div class="tl-editpill">Edit</div>
    <div class="tl-picker">
      <div class="tl-prow"><i></i>Activity</div>
      <div class="tl-prow tl-wa"><i></i>HouseLit</div>
      <div class="tl-prow"><i></i>Weather</div>
    </div>
    <div class="tl-jump"><div class="tl-clock">10:09</div><div class="tl-grid">
      ${n("c-blue","temp","Hall","21\xB0")}${n("c-orange","sun","Heat","Auto")}
    </div></div>
    <div class="tl-finger"></div>`}var N={pages:D,menus:G,"status-pages":Y,complications:_};function B(t){let a=t.currentTarget,e=a.closest(".tl");if(e===null)return;let r=e.classList.toggle("tl-paused");a.setAttribute("aria-pressed",String(r)),a.setAttribute("aria-label",r?"Play the picture":"Pause the picture"),a.title=r?"Play":"Pause"}function O(t,a=!1){let e=f[t],r=o`<div class="tl-watch" aria-hidden="true"><div class="tl-scr">${N[t]()}</div>
    ${t==="menus"||t==="status-pages"?o`<div class="tl-crown">↻</div>`:l}</div>`;return a?o`<div class="tl tl-mini tl-${t}" style=${`--tl-t:${e.seconds}s;--tl-still:${-(e.seconds*e.still)/100}s`}><div class="tl-mini-box">${r}</div></div>`:r}function wt(t,a={}){let e=f[t],r=0,i=e.groups.map(p=>{let m=r;return r+=p.steps.length,o`<div class="tl-k">${p.title}</div>
      <ol class="tl-steps" style=${`counter-reset: tl-s ${m}`}>
        ${p.steps.map((A,R)=>o`<li class="tl-step tl-s${m+R+1}"><span>${W(A)}</span></li>`)}
      </ol>`}),s=a.compact===!0;return o`<section class="tl tl-card tl-${t} ${s?"tl-compact":""}" aria-label="How it works on your watch"
      style=${`--tl-hue:${e.hue};--tl-t:${e.seconds}s;--tl-still:${-(e.seconds*e.still)/100}s`}>
    <div class="tl-stage">
      ${s?o`<div class="tl-shrink">${O(t)}</div>`:O(t)}
      <button type="button" class="tl-pause" title="Pause" aria-label="Pause the picture" aria-pressed="false" @click=${B}>
        <svg viewBox="0 0 24 24" aria-hidden="true" class="tl-pz"><path d="M8 5v14M16 5v14"></path></svg>
        <svg viewBox="0 0 24 24" aria-hidden="true" class="tl-pl"><path d="M7 4l13 8-13 8z"></path></svg>
      </button>
    </div>
    <div class="tl-text">
      ${i}
      ${e.tip===void 0?l:o`<p class="tl-tip">${e.tip}</p>`}
      ${e.kinds===void 0?l:o`<div class="tl-k">Three kinds of menu</div>
        <div class="tl-kinds">${e.kinds.map(([p,m])=>o`<div class="tl-kind"><b>${p}</b><span>${m}</span></div>`)}</div>`}
      ${s?l:o`<p class="tl-use"><span class="tl-k">Good for</span>${e.use}</p>`}
      ${a.note??l}
      ${a.actions===void 0||a.actions===l?l:o`<div class="tl-acts">${a.actions}</div>`}
    </div>
  </section>`}var q="background: var(--wa-panel, var(--wa-raise)); color: var(--wa-ink); border-color: var(--wa-line-strong);",C="background: transparent; color: var(--wa-muted); border-color: transparent;";function V(){return Object.keys(f).map(t=>f[t].windows.map(([e,r],i)=>{let s=`tl-${t}-s${i+1}`,p=e<=0?"":`0%, ${e-1}% { ${C} } `,m=r>=100?"":` ${r+1}%, 100% { ${C} }`;return`@keyframes ${s} { ${p}${Math.max(0,e)}%, ${r}% { ${q} }${m} }
.tl-${t} .tl-s${i+1} { animation: ${s} var(--tl-t) infinite; }`}).join(`
`)).join(`
`)}var bt=h`
  .tl-card {
    position: relative; display: flex; flex-wrap: wrap; justify-content: center; gap: 20px 24px; align-items: center;
    box-sizing: border-box; width: min(760px, 100%); margin: 0 auto; padding: 20px; border-radius: 16px; text-align: left;
    border: 1px solid color-mix(in srgb, var(--tl-hue) 50%, var(--wa-line-strong)); background: var(--wa-card); color: var(--wa-ink);
  }
  /* Side by side when there is room; the watch above, centred, when not. */
  .tl-stage { position: relative; flex: 0 0 228px; display: grid; place-items: center; }
  .tl-pause {
    position: absolute; left: 0; bottom: 0; width: 28px; height: 28px; padding: 0; border-radius: 50%; display: grid; place-items: center;
    border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-muted); cursor: pointer;
  }
  .tl-pause:hover { color: var(--wa-ink); }
  .tl-pause:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .tl-pause svg { width: 13px; height: 13px; stroke: currentColor; fill: none; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .tl-pause .tl-pl { display: none; }
  .tl-paused .tl-pause .tl-pz { display: none; }
  .tl-paused .tl-pause .tl-pl { display: block; }
  .tl-text { flex: 1 1 280px; min-width: 0; font-size: 13px; line-height: 1.45; }
  .tl-k { display: block; font-size: 12px; font-weight: 600; color: var(--wa-muted); margin: 0 0 6px; }
  .tl-steps { list-style: none; margin: 0 0 12px; padding: 0; display: grid; gap: 4px; }
  .tl-step { counter-increment: tl-s; display: flex; gap: 10px; align-items: flex-start; padding: 7px 10px; border-radius: 10px; border: 1px solid transparent; color: var(--wa-muted); }
  .tl-step::before {
    content: counter(tl-s); flex: none; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center;
    font-size: 11px; font-weight: 600; background: var(--wa-raise); color: var(--wa-ink);
  }
  .tl-step b { font-weight: 600; }
  .tl-tip { margin: -4px 0 12px 10px; font-size: 12px; color: var(--wa-muted); }
  .tl-kinds { border: 1px solid var(--wa-line); border-radius: 12px; margin: 0 0 12px; }
  .tl-kind { display: grid; grid-template-columns: 76px 1fr; gap: 8px; padding: 6px 10px; font-size: 12px; color: var(--wa-label); }
  .tl-kind + .tl-kind { border-top: 1px solid var(--wa-line); }
  .tl-kind b { color: var(--wa-ink); font-weight: 600; }
  .tl-use { margin: 0 0 14px; font-size: 12.5px; color: var(--wa-label); }
  .tl-use .tl-k { display: inline; margin-right: 6px; }
  .tl-acts { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 12px; }

  /* the watch: dark in both themes, as the watch is */
  .tl-watch {
    position: relative; flex: none; width: 204px; height: 248px; box-sizing: border-box; padding: 11px; border-radius: 58px;
    background: linear-gradient(160deg, #3a3a3e, #1b1b1d); box-shadow: 0 14px 32px rgba(0, 0, 0, .35), inset 0 0 0 1px #4a4a4f;
  }
  .tl-watch::after { content: ""; position: absolute; right: -6px; top: 70px; width: 7px; height: 34px; border-radius: 3px; background: linear-gradient(90deg, #4b4b50, #2a2a2d); }
  .tl-scr { position: relative; width: 182px; height: 226px; border-radius: 47px; background: #000; overflow: hidden; font-family: "WA Inter", Inter, -apple-system, sans-serif; color: #fff; }
  .tl-clock { position: absolute; top: 9px; right: 30px; font-size: 11px; font-weight: 600; z-index: 3; }
  .tl-grid { position: absolute; top: 26px; left: 8px; width: 166px; display: grid; grid-template-columns: 80px 80px; gap: 6px; }
  .tl-t {
    height: 88px; box-sizing: border-box; border-radius: 18px; padding: 9px; display: flex; flex-direction: column; justify-content: space-between;
    font-size: 10.5px; font-weight: 600; line-height: 1.2; color: #fff; overflow: hidden;
  }
  .tl-t small { display: block; font-size: 9px; font-weight: 600; opacity: .85; }
  .tl-t i { font-style: normal; }
  .tl-ic { width: 22px; height: 22px; }
  .tl-scr svg { stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .c-yellow { background: #e8c547; color: #2b2100; } .c-orange { background: #f0a23b; } .c-purple { background: #a78bfa; }
  .c-blue { background: #5e9beb; } .c-green { background: #4cc38a; } .c-pink { background: #ec7a93; } .c-ink { background: #1c1c1e; }
  .tl-dots { position: absolute; bottom: 10px; left: 0; right: 0; display: flex; justify-content: center; gap: 4px; z-index: 3; }
  .tl-dots i { width: 5px; height: 5px; border-radius: 50%; background: #555; }
  /* The finger: a ring with a light fill, so it reads as a touch, and a
     ripple out of it on each tap (its ::after, timed per loop below). */
  .tl-finger {
    position: absolute; width: 30px; height: 30px; margin: -15px 0 0 -15px; box-sizing: border-box; border-radius: 50%; z-index: 10; opacity: 0; pointer-events: none;
    border: 2.5px solid #fff; background: rgba(255, 255, 255, .34);
    box-shadow: 0 0 0 1.5px rgba(0, 0, 0, .55), 0 0 14px rgba(255, 255, 255, .45);
  }
  .tl-finger::after { content: ""; position: absolute; inset: -2px; border-radius: 50%; border: 2px solid #fff; opacity: 0; }
  .tl-pages .tl-finger::after { animation: tl-rip-pages var(--tl-t) infinite; }
  @keyframes tl-rip-pages { 0%, 59% { opacity: 0; transform: scale(.8); } 60% { opacity: .9; transform: scale(1); } 66%, 100% { opacity: 0; transform: scale(2.2); } }
  .tl-status-pages .tl-finger::after { animation: tl-rip-status var(--tl-t) infinite; }
  @keyframes tl-rip-status { 0%, 15% { opacity: 0; transform: scale(.8); } 16% { opacity: .9; transform: scale(1); } 22%, 100% { opacity: 0; transform: scale(2.2); } }
  .tl-complications .tl-finger::after { animation: tl-rip-comp var(--tl-t) infinite; }
  @keyframes tl-rip-comp {
    0%, 29% { opacity: 0; transform: scale(.8); } 30% { opacity: .9; transform: scale(1); } 35% { opacity: 0; transform: scale(2.2); }
    55% { opacity: 0; transform: scale(.8); } 56% { opacity: .9; transform: scale(1); } 61% { opacity: 0; transform: scale(2.2); }
    80% { opacity: 0; transform: scale(.8); } 81% { opacity: .9; transform: scale(1); } 86%, 100% { opacity: 0; transform: scale(2.2); }
  }
  .tl-crown { position: absolute; right: -24px; top: 62px; color: var(--wa-muted); font-size: 16px; opacity: 0; }
  .tl-watch * { animation-duration: var(--tl-t); animation-iteration-count: infinite; animation-timing-function: ease; }

  /* Pages: swipe, then tap the porch light on */
  .tl-strip { position: absolute; inset: 0; width: 364px; animation-name: tl-strip; }
  .tl-pg { position: absolute; top: 0; width: 182px; height: 226px; }
  .tl-pg + .tl-pg { left: 182px; }
  @keyframes tl-strip { 0%, 12% { transform: translateX(0); } 34%, 96% { transform: translateX(-182px); } 100% { transform: translateX(0); } }
  .tl-d1 { animation-name: tl-d1; } .tl-d2 { animation-name: tl-d2; }
  @keyframes tl-d1 { 0%, 25% { background: #fff; } 27%, 97% { background: #555; } 100% { background: #fff; } }
  @keyframes tl-d2 { 0%, 25% { background: #555; } 27%, 97% { background: #fff; } 100% { background: #555; } }
  .tl-pages .tl-finger { animation-name: tl-f-pages; }
  @keyframes tl-f-pages {
    0%, 8% { opacity: 0; left: 150px; top: 150px; transform: scale(1.2); }
    12% { opacity: 1; left: 150px; top: 150px; transform: scale(1); }
    34% { opacity: 1; left: 40px; top: 150px; }
    38% { opacity: 0; left: 30px; top: 150px; }
    52% { opacity: 0; left: 130px; top: 70px; transform: scale(1.3); }
    56% { opacity: 1; left: 130px; top: 70px; transform: scale(1); }
    60% { transform: scale(.75); }
    64% { opacity: 1; transform: scale(1); }
    72%, 100% { opacity: 0; left: 130px; top: 70px; }
  }
  .tl-porch { animation-name: tl-porch; }
  @keyframes tl-porch { 0%, 60% { background: #2c2c2e; color: #aaa; } 62%, 96% { background: #e8c547; color: #2b2100; } 100% { background: #2c2c2e; color: #aaa; } }
  .tl-porch .tl-word::before { content: "Off"; animation: tl-porch-word var(--tl-t) infinite; }
  @keyframes tl-porch-word { 0%, 60% { content: "Off"; } 62%, 96% { content: "On"; } 100% { content: "Off"; } }

  /* Menus: a tile's menu, then the Anywhere menu by the crown */
  .tl-dim { position: absolute; inset: 0; background: rgba(0, 0, 0, .74); opacity: 0; z-index: 4; animation-name: tl-dim; }
  @keyframes tl-dim { 0%, 11% { opacity: 0; } 13%, 34% { opacity: 1; } 37%, 56% { opacity: 0; } 58%, 87% { opacity: 1; } 90%, 100% { opacity: 0; } }
  .tl-ring { position: absolute; width: 60px; height: 60px; margin: -30px 0 0 -30px; border-radius: 50%; border: 2.5px solid #fff; box-sizing: border-box; z-index: 6; opacity: 0; animation-name: tl-ring; }
  @keyframes tl-ring {
    0%, 1% { left: 47px; top: 70px; opacity: 0; transform: scale(.3); }
    3% { left: 47px; top: 70px; opacity: .9; transform: scale(.3); }
    11% { left: 47px; top: 70px; opacity: .9; transform: scale(1); }
    13% { left: 47px; top: 70px; opacity: 0; transform: scale(1.2); }
    47% { left: 135px; top: 70px; opacity: 0; transform: scale(.3); }
    50% { left: 135px; top: 70px; opacity: .9; transform: scale(.3); }
    56% { left: 135px; top: 70px; opacity: .9; transform: scale(1); }
    58%, 100% { left: 135px; top: 70px; opacity: 0; transform: scale(1.2); }
  }
  .tl-radial { position: absolute; left: 91px; top: 113px; width: 0; height: 0; z-index: 7; opacity: 0; }
  .tl-arms { position: absolute; left: 0; top: 0; }
  .tl-slot { position: absolute; width: 36px; height: 36px; margin: -18px 0 0 -18px; border-radius: 50%; background: #2c2c2e; display: grid; place-items: center; }
  .tl-slot svg { width: 17px; height: 17px; }
  .tl-mid { position: absolute; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%; background: #fff; color: #000; display: grid; place-items: center; }
  .tl-mid svg { width: 16px; height: 16px; stroke-width: 2.6; }
  .tl-name { position: absolute; left: -60px; top: 74px; width: 120px; text-align: center; font-size: 10px; font-weight: 600; opacity: 0; }
  .tl-ra { animation-name: tl-ra; }
  @keyframes tl-ra { 0%, 11% { opacity: 0; } 13%, 34% { opacity: 1; } 37%, 100% { opacity: 0; } }
  .tl-ra .tl-arms { animation-name: tl-arms-a; }
  @keyframes tl-arms-a { 0%, 17% { opacity: 0; transform: scale(.2); } 20%, 100% { opacity: 1; transform: none; } }
  .tl-rb1 { animation-name: tl-rb1; }
  @keyframes tl-rb1 { 0%, 56% { opacity: 0; } 58%, 66% { opacity: 1; transform: none; } 70%, 100% { opacity: 0; transform: rotate(40deg) scale(.9); } }
  .tl-rb1 .tl-arms { animation-name: tl-arms-b; }
  @keyframes tl-arms-b { 0%, 61% { opacity: 0; transform: scale(.2); } 63%, 100% { opacity: 1; transform: none; } }
  .tl-rb2 { animation-name: tl-rb2; }
  @keyframes tl-rb2 { 0%, 66% { opacity: 0; transform: rotate(-40deg) scale(.9); } 70%, 87% { opacity: 1; transform: none; } 90%, 100% { opacity: 0; } }
  .tl-hit-a { animation-name: tl-hit-a; }
  @keyframes tl-hit-a { 0%, 24% { background: #2c2c2e; transform: scale(1); } 27%, 34% { background: #48484a; transform: scale(1.25); } 37%, 100% { background: #2c2c2e; transform: scale(1); } }
  .tl-hit-b { animation-name: tl-hit-b; }
  @keyframes tl-hit-b { 0%, 79% { background: #2c2c2e; transform: scale(1); } 81%, 87% { background: #a78bfa; transform: scale(1.25); } 90%, 100% { background: #2c2c2e; transform: scale(1); } }
  .tl-na { animation-name: tl-na; }
  @keyframes tl-na { 0%, 26% { opacity: 0; } 28%, 34% { opacity: 1; } 36%, 100% { opacity: 0; } }
  .tl-nany { animation-name: tl-nany; }
  @keyframes tl-nany { 0%, 69% { opacity: 0; } 71%, 77% { opacity: 1; } 79%, 100% { opacity: 0; } }
  .tl-nb { animation-name: tl-nb; }
  @keyframes tl-nb { 0%, 80% { opacity: 0; } 82%, 87% { opacity: 1; } 89%, 100% { opacity: 0; } }
  .tl-menus .tl-finger { animation-name: tl-f-menus; }
  @keyframes tl-f-menus {
    0% { opacity: 0; left: 47px; top: 70px; transform: scale(1.3); }
    2%, 12% { opacity: 1; left: 47px; top: 70px; transform: scale(1); }
    18% { left: 91px; top: 113px; }
    20% { left: 91px; top: 113px; }
    26%, 33% { opacity: 1; left: 36px; top: 95px; transform: scale(1); }
    36% { opacity: 0; left: 36px; top: 95px; transform: scale(1.3); }
    47% { opacity: 0; left: 135px; top: 70px; transform: scale(1.3); }
    49%, 57% { opacity: 1; left: 135px; top: 70px; transform: scale(1); }
    62%, 72% { opacity: 1; left: 91px; top: 113px; }
    80%, 87% { opacity: 1; left: 91px; top: 55px; transform: scale(1); }
    90%, 100% { opacity: 0; left: 91px; top: 55px; transform: scale(1.3); }
  }
  .tl-lr { animation-name: tl-lr; }
  @keyframes tl-lr { 0%, 34% { background: #e8c547; color: #2b2100; } 36%, 98% { background: #2c2c2e; color: #aaa; } 100% { background: #e8c547; color: #2b2100; } }
  .tl-lr .tl-word::before { content: "On"; animation: tl-lr-word var(--tl-t) infinite; }
  @keyframes tl-lr-word { 0%, 34% { content: "On"; } 36%, 98% { content: "Off"; } 100% { content: "On"; } }
  .tl-toast {
    position: absolute; left: 14px; right: 14px; bottom: 26px; z-index: 8; display: flex; align-items: center; gap: 7px;
    padding: 8px 10px; border-radius: 14px; background: #2c2c2e; font-size: 10.5px; font-weight: 600; opacity: 0;
  }
  .tl-toast i { width: 16px; height: 16px; border-radius: 50%; flex: none; }
  .tl-ta { animation-name: tl-ta; } .tl-ta i { background: #8e8e93; }
  @keyframes tl-ta { 0%, 36% { opacity: 0; transform: translateY(8px); } 38%, 45% { opacity: 1; transform: none; } 47%, 100% { opacity: 0; } }
  .tl-tb { animation-name: tl-tb; } .tl-tb i { background: #a78bfa; }
  @keyframes tl-tb { 0%, 88% { opacity: 0; transform: translateY(8px); } 90%, 97% { opacity: 1; transform: none; } 99%, 100% { opacity: 0; } }
  .tl-menus .tl-crown { animation-name: tl-crown-m; }
  @keyframes tl-crown-m { 0%, 62% { opacity: 0; transform: rotate(0); } 64% { opacity: 1; } 71% { opacity: 1; transform: rotate(200deg); } 74%, 100% { opacity: 0; transform: rotate(200deg); } }

  /* Status pages: tap the tile, the page slides up, the crown scrolls */
  .tl-stile { animation-name: tl-stile; }
  @keyframes tl-stile { 0%, 14% { transform: scale(1); } 17% { transform: scale(.92); } 21%, 100% { transform: scale(1); } }
  .tl-status-pages .tl-finger { animation-name: tl-f-status; }
  @keyframes tl-f-status { 0%, 6% { opacity: 0; left: 47px; top: 70px; transform: scale(1.3); } 10% { opacity: 1; transform: scale(1); } 16% { transform: scale(.75); } 20% { opacity: 1; transform: scale(1); } 25%, 100% { opacity: 0; left: 47px; top: 70px; } }
  .tl-sheet { position: absolute; inset: 0; z-index: 5; padding: 30px 14px 0; background: #000; transform: translateY(100%); animation-name: tl-sheet; }
  @keyframes tl-sheet { 0%, 22% { transform: translateY(100%); } 32%, 95% { transform: none; } 100% { transform: translateY(100%); } }
  .tl-sheet h5 { margin: 0 0 8px; font-size: 13px; font-weight: 700; }
  .tl-rows { animation-name: tl-rows; }
  @keyframes tl-rows { 0%, 58% { transform: none; } 78%, 100% { transform: translateY(-46px); } }
  .tl-row { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; padding: 8px 10px; border-radius: 12px; background: #1c1c1e; font-size: 10.5px; font-weight: 600; }
  .tl-row i { width: 8px; height: 8px; border-radius: 50%; background: #e8c547; flex: none; }
  .tl-row span { margin-left: auto; color: #aaa; font-weight: 500; }
  .tl-status-pages .tl-crown { animation-name: tl-crown-s; }
  @keyframes tl-crown-s { 0%, 56% { opacity: 0; transform: translateY(6px); } 62%, 78% { opacity: 1; transform: translateY(-4px); } 84%, 100% { opacity: 0; } }

  /* Complications: hold the face, Edit, pick Wrist Assistant, tap it */
  .tl-face { position: absolute; inset: 0; z-index: 1; background: radial-gradient(circle at 50% 40%, #121212, #000); animation-name: tl-face; }
  @keyframes tl-face { 0%, 16% { transform: scale(1); border-radius: 47px; } 22%, 64% { transform: scale(.8); border-radius: 30px; box-shadow: 0 0 0 2px #333; } 70%, 100% { transform: scale(1); } }
  .tl-ftime { position: absolute; top: 74px; left: 0; right: 0; text-align: center; font-size: 46px; font-weight: 600; letter-spacing: -.02em; }
  .tl-fdate { position: absolute; top: 56px; left: 0; right: 0; text-align: center; font-size: 10px; font-weight: 600; color: #f0a23b; }
  .tl-cmp { position: absolute; width: 40px; height: 40px; border-radius: 50%; background: #1c1c1e; display: grid; place-items: center; font-size: 10px; font-weight: 700; color: #ddd; }
  .tl-cmp svg { width: 14px; height: 14px; }
  .tl-ca { left: 26px; top: 150px; } .tl-cb { right: 26px; top: 150px; } .tl-cc { left: 71px; top: 166px; }
  .tl-target { animation-name: tl-target; }
  @keyframes tl-target { 0%, 34% { box-shadow: none; } 38%, 62% { box-shadow: 0 0 0 2.5px #4cc38a; } 66%, 100% { box-shadow: none; } }
  .tl-old, .tl-new { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 50%; }
  .tl-new { background: conic-gradient(#5e9beb 0 62%, #2a2a2d 62% 100%); opacity: 0; animation-name: tl-newc; }
  .tl-new b { width: 32px; height: 32px; border-radius: 50%; background: #111; display: grid; place-items: center; font-size: 10px; }
  @keyframes tl-newc { 0%, 60% { opacity: 0; } 64%, 96% { opacity: 1; } 100% { opacity: 0; } }
  .tl-editpill { position: absolute; left: 50%; bottom: 8px; z-index: 4; margin-left: -28px; width: 56px; text-align: center; padding: 5px 0; border-radius: 99px; background: #2c2c2e; font-size: 10.5px; font-weight: 700; opacity: 0; animation-name: tl-editp; }
  @keyframes tl-editp { 0%, 20% { opacity: 0; } 23%, 32% { opacity: 1; } 34%, 100% { opacity: 0; } }
  .tl-picker { position: absolute; left: 0; right: 0; bottom: 0; height: 132px; z-index: 6; box-sizing: border-box; padding: 12px 14px; border-radius: 22px 22px 0 0; background: #1c1c1e; transform: translateY(100%); animation-name: tl-picker; }
  @keyframes tl-picker { 0%, 40% { transform: translateY(100%); } 46%, 60% { transform: none; } 66%, 100% { transform: translateY(100%); } }
  .tl-prow { display: flex; align-items: center; gap: 7px; padding: 6px 8px; border-radius: 9px; font-size: 10.5px; font-weight: 600; color: #ccc; }
  .tl-prow i { width: 14px; height: 14px; border-radius: 4px; background: #444; flex: none; }
  .tl-wa { color: #fff; animation-name: tl-prow; }
  .tl-wa i { background: #5e9beb; }
  @keyframes tl-prow { 0%, 52% { background: transparent; } 55%, 62% { background: #3a3a3d; } 66%, 100% { background: transparent; } }
  .tl-complications .tl-finger { animation-name: tl-f-comp; }
  @keyframes tl-f-comp {
    0%, 2% { opacity: 0; left: 91px; top: 110px; transform: scale(1.3); }
    5%, 18% { opacity: 1; left: 91px; top: 110px; transform: scale(1); }
    22% { opacity: 0; left: 91px; top: 110px; }
    25% { opacity: 0; left: 91px; top: 214px; }
    27% { opacity: 1; left: 91px; top: 214px; transform: scale(1); } 30% { transform: scale(.75); } 32% { opacity: 1; transform: scale(1); }
    34% { opacity: 0; left: 91px; top: 214px; }
    50% { opacity: 0; left: 70px; top: 128px; transform: scale(1.3); }
    53% { opacity: 1; left: 70px; top: 128px; transform: scale(1); } 56% { transform: scale(.75); } 58% { opacity: 1; transform: scale(1); }
    61%, 74% { opacity: 0; left: 70px; top: 128px; }
    78% { opacity: 1; left: 46px; top: 170px; transform: scale(1); } 81% { transform: scale(.75); } 83% { opacity: 1; transform: scale(1); }
    87%, 100% { opacity: 0; left: 46px; top: 170px; }
  }
  .tl-jump { position: absolute; inset: 0; z-index: 7; background: #000; opacity: 0; animation-name: tl-jump; }
  @keyframes tl-jump { 0%, 83% { opacity: 0; transform: scale(.4); } 88%, 96% { opacity: 1; transform: none; } 100% { opacity: 0; } }

  /* the steps, lit in time (made from TEACH_LOOPS) */
  ${y(V())}

  /* paused, and held still for less motion */
  .tl-paused *, .tl-paused *::before, .tl-paused *::after { animation-play-state: paused !important; }
  @media (prefers-reduced-motion: reduce) {
    .tl .tl-watch *, .tl .tl-watch *::before, .tl .tl-watch *::after { animation-play-state: paused !important; animation-delay: var(--tl-still) !important; }
    .tl .tl-step { animation: none !important; color: var(--wa-ink); }
    .tl-pause { display: none; }
  }

  /* compact, in the Help sheet: no box, the watch at three quarters */
  .tl-compact { width: 100%; padding: 0; border: 0; border-radius: 0; background: none; align-items: flex-start; gap: 16px 18px; }
  .tl-compact .tl-stage { flex: 0 0 153px; display: block; }
  .tl-shrink { width: 153px; height: 186px; }
  .tl-shrink .tl-watch { transform: scale(.75); transform-origin: top left; }
  .tl-compact .tl-text { flex: 1 1 220px; }
  .tl-compact .tl-steps { margin-bottom: 8px; }
  .tl-compact .tl-tip { margin-bottom: 0; }

  /* the bare watch in a hover card, small */
  .tl-mini { display: flex; justify-content: center; margin: 4px 0 10px; }
  .tl-mini-box { width: 122px; height: 149px; }
  .tl-mini .tl-watch { transform: scale(.6); transform-origin: top left; box-shadow: none; }
  .tl-mini .tl-crown { display: none; }

`;export{Q as a,Z as b,tt as c,et as d,P as e,at as f,ot as g,it as h,M as i,ct as j,dt as k,O as l,wt as m,bt as n};
