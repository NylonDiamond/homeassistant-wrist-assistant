import{De as O,Lh as k}from"./stacks-chunk-EUZD6VRD.js";import{S as y,m as h}from"./stacks-chunk-SENOQADC.js";import{a as A,b as x,f as s,g as f,i as d}from"./stacks-chunk-HLU4S7DW.js";import{e as z}from"./stacks-chunk-FHXTPUK2.js";var q={hold:f`<circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="9.5" opacity=".45"></circle>`,tile:f`<rect x="4" y="5" width="16" height="14" rx="4"></rect><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"></circle><circle cx="12" cy="12" r="5" opacity=".5"></circle>`,swipe:f`<rect x="3" y="5" width="7.5" height="7.5" rx="2"></rect><rect x="13.5" y="5" width="7.5" height="7.5" rx="2" opacity=".5"></rect><path d="M7 18h10"></path><path d="M14 15l3 3-3 3"></path>`,list:f`<circle cx="5.5" cy="7" r="1.4" fill="currentColor" stroke="none"></circle><circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none"></circle><circle cx="5.5" cy="17" r="1.4" fill="currentColor" stroke="none"></circle><path d="M9.5 7h10"></path><path d="M9.5 12h10"></path><path d="M9.5 17h7"></path>`,voice:f`<rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"></path><path d="M12 18v3"></path>`,room:f`<path d="M4 11l8-6.5 8 6.5"></path><path d="M6 9.5V20h12V9.5"></path><circle cx="12" cy="14.5" r="2" fill="currentColor" stroke="none"></circle>`,web:f`<circle cx="12" cy="12" r="8.5"></circle><path d="M3.5 12h17"></path><path d="M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"></path>`,crop:f`<path d="M7 3v14h14"></path><path d="M3 7h14v14"></path>`,face:f`<rect x="5" y="3" width="14" height="18" rx="5"></rect><path d="M8.5 9h7"></path><circle cx="9.5" cy="15" r="1.6"></circle><circle cx="14.5" cy="15" r="1.6"></circle>`,radial:f`<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"></circle><circle cx="12" cy="4.5" r="1.8"></circle><circle cx="19.5" cy="12" r="1.8"></circle><circle cx="12" cy="19.5" r="1.8"></circle><circle cx="4.5" cy="12" r="1.8"></circle>`},C={pages:{art:"swipe",label:"On your watch",how:"Swipe left or right to move between pages. Tap a tile to use it. Touch and hold a tile for its quick menu.",use:"Your everyday controls, like lights, scenes and cameras. The first page is the one the app starts on."},menus:{art:"radial",label:"On your watch",get how(){return h("Touch and hold a tile, slide to the middle, then to a slot, and lift your finger. Turn the Digital Crown in the middle for the Anywhere menu.","Touch and hold a tile, slide to the middle, then to a slot, and lift your finger. Turn the crown in the middle for the Anywhere menu.")},use:"Shortcuts and quick controls without leaving the page you are on."},"status-pages":{art:"list",label:"On your watch",get how(){return h("Open one from a status page tile, from a menu slot, or by asking Siri to show a status page.","Open one from a status page tile, from a menu slot, or, on an Apple device, by asking Siri to show a status page.")},use:"Checking things fast. A status page only shows things. To control something, use a tile."},rooms:{art:"room",label:"On your watch",how:"While the app is open, the watch opens the page you set for the room you walk into.",use:"A page for each room, like the kitchen lights in the kitchen. It needs a sensor that knows your room, like Bermuda."},point:{art:"room",label:"On your watch",how:"Face a lamp or a switch in the room you are in and tap a point control tile. It controls the thing you aim at.",use:"Things you control often from one spot, like the lamp by the sofa. It needs the room sensor from Rooms."},voice:{art:"voice",label:"On your watch",how:"Tap an Assist tile or an Ask Assist menu slot, then talk. A Speak tile or slot plays your words on your speakers.",use:'Asking Home Assistant things hands free, and one tap phrases like "Dinner is ready" from Speak from List.'},"watch-complications":{art:"face",label:"On your watch",get how(){return h("Touch and hold the watch face, tap Edit, then pick HouseLit for a complication spot.","Touch and hold the watch face, tap Edit or Customize, then pick HouseLit for a complication spot.")},use:"Seeing things at a glance without opening the app, like the temperature or whether the door is locked."},"http-actions":{art:"web",label:"On your watch",how:"Tap a tile, pick a menu slot or tap a complication. Home Assistant sends the request for the watch.",use:"Things Home Assistant has no button for, like a webhook or a call to another service."},cameras:{art:"crop",label:"In your alerts",get how(){return h("When an alert has a camera picture, your watch and iPhone show only the part you frame here.","When an alert has a camera picture, your watch and phone show only the part you frame here.")},use:"Doorbell and motion alerts, so the door or the person fills the small screen. The full camera view still shows the whole picture."},"home-map":{art:"room",label:"On your watch",get how(){return h("Open the map from a Home map tile. Turn the Digital Crown to zoom into a room, tap a pin to use its device, or tap a room for its page.","Open the map from a Home map tile. Turn the crown to zoom into a room, tap a pin to use its device, or tap a room for its page.")},use:"Seeing at a glance which lights are on and where, and reaching a device by where it is in your home."}};function D(e){return Object.hasOwn(C,e)?C[e]:void 0}function ge(e){return s`<section class="howto" aria-label=${e.label}>
    <span class="howto-chip"><svg class="howto-art" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${q[e.art]}</svg></span>
    <span class="howto-t">
      <span class="howto-k">${e.label}</span>
      <b>${e.how}</b>
      <span class="howto-use"><span class="howto-k">Good for</span> ${e.use}</span>
    </span>
  </section>`}var xe=x`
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
`;var E=()=>h("Digital Crown","crown"),$={pages:{seconds:8,hue:"var(--wa-hue-blue)",still:70,groups:[{title:"On your watch",steps:["**Swipe** left or right to move between pages.","**Tap** a tile to use it. The porch light turns on."]}],windows:[[0,46],[48,97]],get use(){return D("pages").use},tip:"Touch and hold a tile for its quick menu. The Menus tab sets what is in it."},menus:{seconds:16,hue:"var(--wa-hue-purple)",still:83,get groups(){return[{title:"A tile's menu",steps:["**Touch and hold** a tile. A + shows in the middle.","**Slide** to the middle, then to a slot, and **lift** your finger."]},{title:"The Anywhere menu",steps:[`**Hold** any tile, slide to the **middle**, then **turn the ${E()}**.`,"**Slide** to a slot, then **lift** your finger."]}]},windows:[[0,12],[13,46],[48,73],[74,97]],use:"Shortcuts and quick controls without leaving the page you are on.",tip:"On a page with room, you can also hold an empty spot for the Anywhere menu. Slide to the red X to cancel.",kinds:[["By type","One menu for each kind of tile. Every light gets the light menu."],["One tile","A menu for one tile only. It takes the place of its type's menu."],["Anywhere","The same shortcuts from every page."]]},"status-pages":{seconds:8,hue:"var(--wa-hue-orange)",still:70,get groups(){return[{title:"On your watch",steps:[h("**Open** one from a status page tile, a menu slot, or by asking Siri.","**Open** one from a status page tile, a menu slot, or, on an Apple device, by asking Siri."),`**Read** it. Turn the ${E()} to see more.`]}]},windows:[[0,46],[48,97]],use:"Checking things fast: lights that are on, low batteries, open windows. A status page only shows things. To change one, use a tile.",tip:"To put one on a page, add a status page tile on the Pages tab."},complications:{seconds:8,hue:"var(--wa-hue-green)",still:70,get groups(){return[{title:"On your watch",steps:[h("**Touch and hold** the watch face. Tap **Edit**.","**Touch and hold** the watch face. Tap **Edit** or **Customize**."),"**Pick** a spot, then pick **HouseLit**.","**Tap** it to run its tap action, like opening a page."]}]},windows:[[0,33],[35,66],[68,97]],use:"Seeing things without opening the app, like the temperature or whether the door is locked.",tip:"You make the design here. You put it on a face on the watch."}};function U(e){return e.split("**").map((t,o)=>o%2===1?s`<b>${t}</b>`:s`${t}`)}var V={bulb:"M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z",lock:"M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",play:"M6 4l14 8-14 8z",temp:"M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z",camera:"M3 7h12v10H3zM15 10l6-3v10l-6-3",house:"M3 11l9-7 9 7v9H3z",fan:"M12 10c0-4 1-7 4-7 2 0 2 3 0 5M14 12c4 0 7 1 7 4 0 2-3 2-5 0M12 14c0 4-1 7-4 7-2 0-2-3 0-5M10 12c-4 0-7-1-7-4 0-2 3-2 5 0",list:"M9 6h11M9 12h11M9 18h8M4 6h.5M4 12h.5M4 18h.5",plus:"M12 5v14M5 12h14",minus:"M5 12h14",power:"M12 3v9M6.4 6.4a8 8 0 1 0 11.2 0",sun:"M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4",palette:"M12 3a9 9 0 1 0 0 18 3 3 0 0 0 0-6 3 3 0 0 1 0-6 3 3 0 0 0 0-6z",moon:"M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z",mic:"M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",pages:"M3 5h7.5v7.5H3zM13.5 5H21v7.5h-7.5zM5 17h14",alert:"M12 8v5M12 16h.01"},w=(e,t="tl-ic")=>s`<svg class=${t} viewBox="0 0 24 24" aria-hidden="true"><path d=${V[e]}></path></svg>`,p=(e,t,o,n)=>s`<div class="tl-t ${e}">${w(t)}<span>${o}<small>${n}</small></span></div>`,M=(e,t)=>s`${e.map((o,n)=>{let i=(-90+n*(360/e.length))*(Math.PI/180),r=Math.round(Math.cos(i)*58),a=Math.round(Math.sin(i)*58);return s`<div class="tl-slot ${t?.index===n?t.cls:""}" style=${`left:${r}px;top:${a}px`}>${w(o,"")}</div>`})}`;function X(){return s`<div class="tl-clock">10:09</div>
    <div class="tl-strip">
      <div class="tl-pg"><div class="tl-grid">
        ${p("c-yellow","bulb","Living room","On")}${p("c-orange","lock","Front Door","Locked")}
        ${p("c-purple","play","Movie","Scene")}${p("c-blue","temp","Hall","21\xB0")}
      </div></div>
      <div class="tl-pg"><div class="tl-grid">
        ${p("c-ink","camera","Driveway","Camera")}${p("tl-porch","bulb","Porch",s`<i class="tl-word"></i>`)}
        ${p("c-green","house","Garage","Closed")}${p("c-pink","fan","Fan","Off")}
      </div></div>
    </div>
    <div class="tl-dots"><i class="tl-d1"></i><i class="tl-d2"></i></div>
    <div class="tl-finger"></div>`}function J(){return s`<div class="tl-clock">10:09</div>
    <div class="tl-grid">
      ${p("tl-lr","bulb","Living room",s`<i class="tl-word"></i>`)}${p("c-orange","lock","Front Door","Locked")}
      ${p("c-blue","temp","Hall","21\xB0")}${p("c-green","house","Garage","Closed")}
    </div>
    <div class="tl-dim"></div>
    <div class="tl-ring"></div>
    <div class="tl-radial tl-ra">
      <div class="tl-arms">${M(["sun","palette","minus","plus","power"],{index:4,cls:"tl-hit-a"})}</div>
      <div class="tl-mid">${w("plus","")}</div>
      <div class="tl-name tl-na">Turn off</div>
    </div>
    <div class="tl-radial tl-rb1">
      <div class="tl-arms">${M(["lock","lock","alert","minus","minus"])}</div>
      <div class="tl-mid">${w("plus","")}</div>
    </div>
    <div class="tl-radial tl-rb2">
      ${M(["play","moon","mic","pages","list"],{index:0,cls:"tl-hit-b"})}
      <div class="tl-mid">${w("plus","")}</div>
      <div class="tl-name tl-nany">Anywhere menu</div>
      <div class="tl-name tl-nb">Movie scene</div>
    </div>
    <div class="tl-toast tl-ta"><i></i>Living room is off</div>
    <div class="tl-toast tl-tb"><i></i>Movie scene is on</div>
    <div class="tl-finger"></div>`}function Q(){let e=(t,o)=>s`<div class="tl-row"><i></i>${t}<span>${o}</span></div>`;return s`<div class="tl-clock">10:09</div>
    <div class="tl-grid">
      ${p("c-orange tl-stile","list","Lights on","3")}${p("c-purple","play","Movie","Scene")}
      ${p("c-blue","temp","Hall","21\xB0")}${p("c-green","house","Garage","Closed")}
    </div>
    <div class="tl-sheet"><h5>Lights on</h5><div class="tl-rows">
      ${e("Kitchen","On")}${e("Office","80%")}${e("Porch","On")}${e("Hall lamp","40%")}${e("Garden","On")}
    </div></div>
    <div class="tl-finger"></div>`}function Z(){return s`<div class="tl-face">
      <div class="tl-fdate">SUN 15</div>
      <div class="tl-ftime">10:09</div>
      <div class="tl-cmp tl-ca tl-target"><span class="tl-old">+</span><span class="tl-new"><b>21°</b></span></div>
      <div class="tl-cmp tl-cc">72%</div>
      <div class="tl-cmp tl-cb">${w("moon","")}</div>
    </div>
    <div class="tl-editpill">Edit</div>
    <div class="tl-picker">
      <div class="tl-prow"><i></i>Activity</div>
      <div class="tl-prow tl-wa"><i></i>HouseLit</div>
      <div class="tl-prow"><i></i>Weather</div>
    </div>
    <div class="tl-jump"><div class="tl-clock">10:09</div><div class="tl-grid">
      ${p("c-blue","temp","Hall","21\xB0")}${p("c-orange","sun","Heat","Auto")}
    </div></div>
    <div class="tl-finger"></div>`}var ee={pages:X,menus:J,"status-pages":Q,complications:Z};function te(e){let t=e.currentTarget,o=t.closest(".tl");if(o===null)return;let n=o.classList.toggle("tl-paused");t.setAttribute("aria-pressed",String(n)),t.setAttribute("aria-label",n?"Play the picture":"Pause the picture"),t.title=n?"Play":"Pause"}function H(e,t=!1){let o=$[e],n=s`<div class="tl-watch" aria-hidden="true"><div class="tl-scr">${ee[e]()}</div>
    ${e==="menus"||e==="status-pages"?s`<div class="tl-crown">↻</div>`:d}</div>`;return t?s`<div class="tl tl-mini tl-${e}" style=${`--tl-t:${o.seconds}s;--tl-still:${-(o.seconds*o.still)/100}s`}><div class="tl-mini-box">${n}</div></div>`:n}function $e(e,t={}){let o=$[e],n=0,i=o.groups.map(a=>{let c=n;return n+=a.steps.length,s`<div class="tl-k">${a.title}</div>
      <ol class="tl-steps" style=${`counter-reset: tl-s ${c}`}>
        ${a.steps.map((l,u)=>s`<li class="tl-step tl-s${c+u+1}"><span>${U(l)}</span></li>`)}
      </ol>`}),r=t.compact===!0;return s`<section class="tl tl-card tl-${e} ${r?"tl-compact":""}" aria-label="How it works on your watch"
      style=${`--tl-hue:${o.hue};--tl-t:${o.seconds}s;--tl-still:${-(o.seconds*o.still)/100}s`}>
    <div class="tl-stage">
      ${r?s`<div class="tl-shrink">${H(e)}</div>`:H(e)}
      <button type="button" class="tl-pause" title="Pause" aria-label="Pause the picture" aria-pressed="false" @click=${te}>
        <svg viewBox="0 0 24 24" aria-hidden="true" class="tl-pz"><path d="M8 5v14M16 5v14"></path></svg>
        <svg viewBox="0 0 24 24" aria-hidden="true" class="tl-pl"><path d="M7 4l13 8-13 8z"></path></svg>
      </button>
    </div>
    <div class="tl-text">
      ${i}
      ${o.tip===void 0?d:s`<p class="tl-tip">${o.tip}</p>`}
      ${o.kinds===void 0?d:s`<div class="tl-k">Three kinds of menu</div>
        <div class="tl-kinds">${o.kinds.map(([a,c])=>s`<div class="tl-kind"><b>${a}</b><span>${c}</span></div>`)}</div>`}
      ${r?d:s`<p class="tl-use"><span class="tl-k">Good for</span>${o.use}</p>`}
      ${t.note??d}
      ${t.actions===void 0||t.actions===d?d:s`<div class="tl-acts">${t.actions}</div>`}
    </div>
  </section>`}var oe="background: var(--wa-panel, var(--wa-raise)); color: var(--wa-ink); border-color: var(--wa-line-strong);",N="background: transparent; color: var(--wa-muted); border-color: transparent;";function ne(){return Object.keys($).map(e=>$[e].windows.map(([o,n],i)=>{let r=`tl-${e}-s${i+1}`,a=o<=0?"":`0%, ${o-1}% { ${N} } `,c=n>=100?"":` ${n+1}%, 100% { ${N} }`;return`@keyframes ${r} { ${a}${Math.max(0,o)}%, ${n}% { ${oe} }${c} }
.tl-${e} .tl-s${i+1} { animation: ${r} var(--tl-t) infinite; }`}).join(`
`)).join(`
`)}var Pe=x`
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
  ${A(ne())}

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

`;var j="all";function P(e,t){let o=e.findIndex(n=>n.ownerId===t);return o<0?e.length:o}function _(e,t){let o=e.toLocaleLowerCase(),n=t.toLocaleLowerCase();return o<n?-1:o>n?1:0}function ae(e){return e.linkId!==void 0&&e.linkId!==""?`link:${e.linkId}`:`rec:${e.ownerId}\0${e.id}`}function Re(e,t,o){let n=new Map;for(let r of e){let a=ae(r),c=n.get(a);c?c.push(r):n.set(a,[r])}let i=[];for(let[r,a]of n){let c=[...a].sort((b,R)=>P(t,b.ownerId)-P(t,R.ownerId)||b.slot-R.slot),l=c[0];if(!l)continue;let u=c.find(b=>b.ownerId===o)??l;i.push({key:r,name:u.name,copies:c,open:u})}return i}function Y(e,t){return e.filter(o=>o.copies.some(n=>n.ownerId===t))}function Ae(e,t,o){let n=[],i=new Set(t),r=new Set;for(let a of t){if(r.has(a))continue;let c=e.find(u=>o(u).includes(a)),l=c?[...o(c)]:[a];if(l.some(u=>!i.has(u)))return;for(let u of l)r.add(u);n.push(l)}return n}function Oe(e,t){return t?{deleteAsk:e===1?"Delete 1 design from every device it is on? Faces and widgets using it lose it.":`Delete ${e} designs from every device they are on? Faces and widgets using them lose them.`,deleteTitle:"Delete these designs from every device they are on",takeOff:"Take off everywhere",takeOffTitle:`Take these designs off every device they are on. Each one is kept, under ${m}.`}:{deleteAsk:`Delete ${e}? Faces and widgets using them lose them.`,deleteTitle:"Delete these complications",takeOff:"Take off",takeOffTitle:`Take each of these off the device its card is under. The last copy of a design is kept, under ${m}.`}}function B(e){return e.copies.length>0&&e.copies.every(t=>t.ownerId===y)}function re(e){let t;for(let o of e)for(let n of o.copies)if(t===void 0)t=n.ownerId;else if(t!==n.ownerId)return;return t}function F(e,t,o){let n=o??re(e),i=(r,a)=>r.copies.find(c=>c.ownerId===a)?.slot??Number.MAX_SAFE_INTEGER;return n!==void 0?[...e].sort((r,a)=>i(r,n)-i(a,n)||_(r.name,a.name)):[...e].sort((r,a)=>_(r.name,a.name)||P(t,r.copies[0]?.ownerId??"")-P(t,a.copies[0]?.ownerId??"")||r.open.slot-a.open.slot)}function ze(e,t,o){return o===j?F(e,t):F(Y(e,o),t,o)}var m="Not on a device",Ce=`the ${m} list`;function S(e){return e.kind==="library"||e.ownerId===y}function ie(e){return[...e.filter(t=>!S(t)),...e.filter(S)]}function De(e,t){let o=[{key:j,label:"All",kind:"all",count:e.length}];for(let n of ie(t))o.push({key:n.ownerId,label:S(n)?m:n.label,kind:n.kind,...n.pad===!0?{pad:!0}:{},count:Y(e,n.ownerId).length});return o}function se(e,t=!1,o=!1){return e==="iphone"&&o?"iPad":e==="iphone"&&t?"phone":e==="iphone"?"iPhone":"watch"}function Ee(e,t){let o=new Set(e),n=[];for(let i of t){let r=i.devices.filter(a=>o.has(a.ownerId));r.length!==0&&n.push(`${i.label} (${r.map(a=>se(a.kind,a.android===!0,a.pad===!0)).join(", ")})`)}return n.length>0?n.join(" \xB7 "):o.has(y)?m:"On no device yet"}function He(e,t,o){let n=new Map;for(let r of e){let{key:a,label:c}=t(r),l=n.get(a);l?l.rows.push(r):n.set(a,{key:a,label:c,rows:[r]})}let i=r=>{let a=o.indexOf(r);return a<0?o.length:a};return[...n.values()].sort((r,a)=>i(r.key)-i(a.key))}var Be="Empty, no layers",Ge="Search by name, person or entity";function We(e){if(e.elements.length>0||e.control!==void 0||e.values.length>0||e.dataSources.length>0||e.notes!==void 0&&e.notes.trim()!==""||e.tapAction.type!=="refresh"&&e.tapAction.type!=="openApp")return!1;for(let t of Object.values(e.perFamily))if(t!==void 0&&(O(t)||t.backgroundColorHex!==void 0||t.backgroundFill!==void 0||t.borderColorHex!==void 0||t.rules.length>0))return!1;return!e.supportedFamilies.includes("inline")}var le=new Set(["entityId","entity_id"]),ce=new Set(["displayName"]),pe=/\b[a-z_]+\.[a-z0-9_]+\b/g;function de(e){return e.includes("{{")||e.includes("{%")}function Ke(e){let t=new Set,o=new Set,n=(i,r)=>{if(typeof i=="string"){if(i==="")return;let a=i.toLocaleLowerCase();if(r!==void 0&&le.has(r))t.add(a);else if(r!==void 0&&ce.has(r))o.add(a);else if(de(i)){o.add(a);for(let c of a.match(pe)??[])t.add(c)}return}if(Array.isArray(i)){for(let a of i)n(a,r);return}if(i!==null&&typeof i=="object")for(let[a,c]of Object.entries(i))n(c,a)};return n(e,void 0),{entities:[...t],words:[...o]}}function qe(e,t,o){return t===""?!1:e.entities.some(n=>n.includes(t))||e.words.some(n=>n.includes(t))?!0:e.entities.some(n=>o(n)?.toLocaleLowerCase().includes(t)===!0)}function G(e,t){let o={all:void 0,shown:[],more:[],shelf:void 0};for(let n of e)n.kind==="all"?o.all=n:n.kind==="library"?o.shelf=n:n.count>0||n.key===t?o.shown.push(n):o.more.push(n);return o}function Ue(e,t){let o=[],n=[],i=[];for(let r of e)B(r)?t(r)?i.push(r):n.push(r):o.push(r);return{placed:o,shelved:[...n,...i],empty:i}}function Ve(e,t){return t>0?`(${e}) \xB7 ${t} empty`:`(${e})`}function Xe(e){return e===1?"Delete 1 empty design?":`Delete ${e} empty designs?`}function Je(e){return e===1?"Deleted 1 empty design.":`Deleted ${e} empty designs.`}function Qe(e,t,o,n){let i=new Map(e);return o===n?i.delete(t):i.set(t,o),i}function Ze(e){return[...e].sort(([,t],[,o])=>Number(o)-Number(t))}function et(e,t){return new Map(e.slice(t))}function tt(e){return e.queued>0?e.queued===1?"1 change waits for Save":`${e.queued} changes wait for Save`:e.on===0?"On no device yet. Changes here apply at once":"Changes here apply at once"}function ot(e,t,o,n){return[{key:"all",label:"All",count:o},...t.filter(i=>i.count>0||i.key===e),...n>0||e==="control"?[{key:"control",label:"Control",count:n}]:[]]}function nt(e){return`${e} not on a device`}function at(e){return e.length===0?"Not on a device":e.length===1?e[0]:`${e.length} devices`}function rt(e){return e==="app"||e==="none"?"var(--wa-hue-grey)":`var(--wa-shape-${e}, var(--wa-hue-grey))`}var ue={rectangular:"shape",circular:"clock",corner:"gauge",inline:"text",small:"thumbSmall",medium:"thumbMedium",large:"thumbLarge",xlarge:"thumbLarge",control:"sliders",app:"phone"};function it(e){return ue[e]??"shape"}function st(e,t){return t===void 0?`${e}`:`${e} \xB7 ${t}`}function W(e,t=!1){return e==="iphone"&&t?"ipad":e==="all"?"grid":e==="iphone"?"phone":e==="library"?"layers":"watch"}function gt(e){let{current:t,open:o,onToggle:n,onPick:i,styleOf:r}=e,a=G(e.tabs,t),c=(l,u="")=>s`<button type="button" role="tab" class="pk-tab ${u} ${l.key===t?"on":""}"
      style=${r(l.key)} id=${`pk-tab-${l.key}`} aria-selected=${l.key===t?"true":"false"}
      aria-controls="pk-tabpanel" @click=${()=>i(l.key)}>
      <span class="pk-tab-glyph" aria-hidden="true">${k(W(l.kind,l.pad))}</span>
      <span class="pk-tab-name">${l.label}</span>
      <span class="pk-tab-count">${l.count}</span>
    </button>`;return s`<div class="pk-tabs" role="tablist" aria-label="Devices">
    ${a.all===void 0?d:c(a.all)}
    ${a.shown.map(l=>c(l))}
    ${a.more.length===0?d:s`<span class="pk-more" data-menu="tabs" role="presentation"
      @keydown=${l=>{l.key==="Escape"&&o&&(l.preventDefault(),l.stopPropagation(),n(!1))}}>
      <button type="button" class="pk-more-btn" aria-haspopup="menu" aria-expanded=${o?"true":"false"}
        title="The devices with nothing on them" @click=${()=>n()}>+${a.more.length} more${k("chevron")}</button>
      ${o?s`<div class="pop-menu pk-more-menu" role="menu" aria-label="The devices with nothing on them">
        ${a.more.map(l=>s`<button type="button" class="row" role="menuitem" style=${r(l.key)}
          @click=${()=>{n(!1),i(l.key)}}>
          <span class="pk-tab-glyph" aria-hidden="true">${k(W(l.kind,l.pad))}</span>
          <span class="pk-tab-name">${l.label}</span><span class="pk-tab-count">${l.count}</span></button>`)}
      </div>`:d}
    </span>`}
    ${a.shelf===void 0?d:s`<span class="pk-vsep" aria-hidden="true"></span>${c(a.shelf,"chip")}`}
  </div>`}var K="not-on-a-device";function xt(e){let t=[{key:"all",label:"All",kind:"all",count:e.total}];for(let o of e.devices)t.push({key:o.ownerId,label:o.name,kind:o.kind,...z(o)?{pad:!0}:{},count:e.countOf(o.ownerId)});return(e.shelved>0||e.current===K)&&t.push({key:K,label:m,kind:"library",count:e.shelved}),t}var I=new Set;function wt(e){return I.has(e)}function bt(e,t){t?I.add(e):I.delete(e)}var L=new Map;function yt(e,t){return t!==void 0&&L.get(e)===t}function kt(e,t){t===void 0?L.delete(e):L.set(e,t)}var fe=3e4,g;function vt(e,t="pages"){g={ownerId:e,kind:t,at:Date.now()}}function Tt(e="pages"){return g!==void 0&&Date.now()-g.at>fe&&(g=void 0),g?.kind===e?g.ownerId:void 0}function $t(){g=void 0}var Pt=x`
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
`;export{D as a,ge as b,xe as c,H as d,$e as e,Pe as f,j as g,ae as h,Re as i,Y as j,Ae as k,Oe as l,B as m,F as n,ze as o,m as p,Ce as q,De as r,Ee as s,He as t,Be as u,Ge as v,We as w,Ke as x,qe as y,G as z,Ue as A,Ve as B,Xe as C,Je as D,Qe as E,Ze as F,et as G,tt as H,ot as I,nt as J,at as K,rt as L,it as M,st as N,W as O,gt as P,K as Q,xt as R,wt as S,bt as T,yt as U,kt as V,vt as W,Tt as X,$t as Y,Pt as Z};
