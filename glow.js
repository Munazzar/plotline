/* ================= Glowing charts everywhere (1.82.0) =================
   The look of Home's "Your week" card (home.js: accent → blue → cyan, soft gradient fills, a light glow) for the other
   charts, without touching what they show: Activity (day bars, steps by hour, sleep, rings), Screen time (stacked app
   bars keep each app's own colour and get a gloss and glow; the hour grid), Habits and trackers (trend bars, rings),
   Timeline and the day-by-hour lines (sleep/workout blocks keep their colours). Bars over a limit stay coral, sleep
   stays periwinkle, the activity rings keep their colours: only the finish changes. CSS only, plus one hidden <svg> with
   the shared gradients (url(#gl-…)); light mode gets less glow. */
(()=>{
'use strict';
const defs=document.createElementNS('http://www.w3.org/2000/svg','svg');
defs.setAttribute('aria-hidden','true');defs.setAttribute('width','0');defs.setAttribute('height','0');
defs.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
defs.innerHTML=`<defs>
<linearGradient id="gl-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="gl-c"/><stop offset=".55" class="gl-b"/><stop offset="1" class="gl-a"/></linearGradient>
<linearGradient id="gl-vs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="gl-c" stop-opacity=".55"/><stop offset="1" class="gl-a" stop-opacity=".3"/></linearGradient>
<linearGradient id="gl-r" x1="0" y1="1" x2="1" y2="0"><stop offset="0" class="gl-a"/><stop offset=".6" class="gl-b"/><stop offset="1" class="gl-c"/></linearGradient>
<linearGradient id="gl-sl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D0FF"/><stop offset="1" stop-color="#7C86F5"/></linearGradient>
<linearGradient id="gl-ov" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFA08A"/><stop offset="1" stop-color="#FF5F6D"/></linearGradient>
</defs>`;
const add=()=>document.body.appendChild(defs);
if(document.body)add();else document.addEventListener('DOMContentLoaded',add);

const G='color-mix(in srgb,var(--hx-b) 60%,transparent)';
const css=document.createElement('style');css.id='glow-charts';css.textContent=`
:root{--hx-a:var(--halo-a,var(--accent));--hx-b:var(--halo-b,color-mix(in srgb,var(--accent) 55%,#4F8BFF));--hx-c:var(--halo-c,color-mix(in srgb,var(--accent) 30%,#38C6F4));--gl-glow:5px;--gl-k:1}
html[data-mode=light]{--gl-glow:3px;--gl-k:.55}
.gl-a{stop-color:var(--hx-a)}.gl-b{stop-color:var(--hx-b)}.gl-c{stop-color:var(--hx-c)}

/* ---- Activity: day bars (the big charts) ---- */
.axr{fill:url(#gl-vs)}
.axr.ok,.axg.on .axr{fill:url(#gl-v);filter:drop-shadow(0 0 var(--gl-glow) ${G})}
.axr.over,.axg.on .axr.over{fill:url(#gl-ov);filter:drop-shadow(0 0 var(--gl-glow) color-mix(in srgb,#FF6F6F 55%,transparent))}
.axr.z{fill:var(--line-2);filter:none}
.axc .axbase{stroke:color-mix(in srgb,var(--hx-b) 30%,var(--line))}
.axc .axsel{fill:color-mix(in srgb,var(--hx-b) 10%,transparent)}
.axc .axbub rect{fill:var(--text);filter:drop-shadow(0 0 6px ${G})}
/* steps by hour */
.axhr{fill:url(#gl-v);opacity:.55}
.axhr.top{opacity:1;filter:drop-shadow(0 0 var(--gl-glow) ${G})}
/* sleep keeps its periwinkle */
.axr.sl,.axg.on .axr.sl{fill:url(#gl-sl);opacity:.55;filter:none}
.axr.sl.ok,.axg.on .axr.sl{opacity:1;filter:drop-shadow(0 0 var(--gl-glow) color-mix(in srgb,#8C9BFF 60%,transparent))}
/* the small activity bars (day page, cards) */
.abars .ab{fill:url(#gl-vs)}
.abars .ab.t,.abars .ab.ok{fill:url(#gl-v);filter:drop-shadow(0 0 var(--gl-glow) ${G})}
.abars .ab.z{fill:var(--line-2)}
.abars .a-gl{stroke:color-mix(in srgb,var(--hx-c) 60%,transparent);opacity:.8}
.axapp i{background:linear-gradient(90deg,color-mix(in srgb,var(--hx-a) 55%,transparent),var(--hx-b) 60%,var(--hx-c));box-shadow:0 0 8px -1px ${G}}
/* activity rings keep their colours */
.axrings .fg.r1{filter:drop-shadow(0 0 3px rgba(139,214,74,calc(.7*var(--gl-k))))}
.axrings .fg.r2{filter:drop-shadow(0 0 3px rgba(51,195,240,calc(.7*var(--gl-k))))}
.axrings .fg.r3{filter:drop-shadow(0 0 3px rgba(178,107,255,calc(.7*var(--gl-k))))}
.axrings .bg{opacity:.16}

/* ---- Screen time: app colours stay, with a gloss and a glow ---- */
.sc-st{position:relative;border-radius:7px 7px 3px 3px;overflow:hidden;box-shadow:0 0 12px -3px ${G}}
.sc-st::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,calc(.30*var(--gl-k))),rgba(255,255,255,0) 42%),linear-gradient(90deg,rgba(255,255,255,calc(.10*var(--gl-k))),rgba(255,255,255,0) 35%)}
.sc-c.ok .sc-st{box-shadow:0 0 14px -2px color-mix(in srgb,var(--hx-c) 70%,transparent)}
.sc-c.sel .sc-st{box-shadow:0 0 0 2px var(--text),0 0 16px -2px ${G}}
.sc-c.off .sc-st{box-shadow:none}.sc-c.off .sc-st::after{display:none}
.sc-g.goal{border-color:color-mix(in srgb,var(--hx-c) 70%,transparent)!important}
/* 1.86.0: hour-by-hour bars follow the Activity chart (1.27): no grid lines or axis numbers, a baseline, rounded bars, a value bubble; one-colour charts (steps) use the same gradient */
.sc-bw{margin:30px 2px 0 2px!important}.sc-ax .sc-g:not(.goal){display:none}.sc-g.goal b{display:none}
.sc-bw::after{content:"";position:absolute;left:0;right:0;bottom:17.5px;border-top:1px solid var(--line);pointer-events:none}
.sc-st{border-radius:6px}
.sc-bw.mono .sc-st span{background:linear-gradient(180deg,var(--hx-c),var(--hx-b) 55%,var(--hx-a))!important}
.sc-bub{position:absolute;left:50%;transform:translateX(-50%);z-index:2;padding:3px 8px;border-radius:10px;background:var(--text);color:var(--bg);font:700 11px var(--f-body);white-space:nowrap;pointer-events:none}
.sc-bub.l{left:0;transform:none}.sc-bub.r{left:auto;right:0;transform:none}
.sc-hg i:not(.na){background:linear-gradient(180deg,var(--hx-c),var(--hx-a))!important;border-radius:3px}

/* ---- Habits and trackers ---- */
.hbars i:not(.z){background:linear-gradient(180deg,var(--hx-c),var(--hx-b) 55%,var(--hx-a));box-shadow:0 0 9px -1px ${G};border-radius:999px}
.hbars i.z{border-radius:999px}
.hsn-pc i{background:linear-gradient(180deg,color-mix(in srgb,var(--hx-c) 75%,transparent),color-mix(in srgb,var(--hx-a) 70%,transparent))}
.hsn-pc.full i{background:linear-gradient(180deg,var(--hx-c),var(--hx-b) 55%,var(--hx-a))}
.hcn-b{overflow:visible}
.hcn-b i{background:linear-gradient(90deg,color-mix(in srgb,var(--c) 50%,transparent),var(--c));box-shadow:0 0 8px -1px color-mix(in srgb,var(--c) calc(70%*var(--gl-k)),transparent)}
.tr-b i{background:linear-gradient(180deg,color-mix(in srgb,var(--hx-c) 70%,transparent),color-mix(in srgb,var(--hx-a) 55%,transparent));border-radius:999px}
.tr-b span{border-radius:999px}
.tr-b span.tdy i{background:linear-gradient(180deg,var(--hx-c),var(--hx-b) 55%,var(--hx-a));box-shadow:0 0 9px ${G}}
.tk-bars i{border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--hx-c) 55%,transparent),color-mix(in srgb,var(--hx-a) 40%,transparent))}
.tk-bars i.ok{background:linear-gradient(180deg,var(--hx-c),var(--hx-a));box-shadow:0 0 7px ${G}}
.tg-ring .b{stroke:url(#gl-r);filter:drop-shadow(0 0 2px ${G})}
.hring .b{filter:drop-shadow(0 0 3px color-mix(in srgb,var(--c,var(--accent)) calc(70%*var(--gl-k)),transparent))}

/* ---- Timeline and the day line ---- */
.hv-bar{filter:drop-shadow(0 0 4px color-mix(in srgb,var(--c) 55%,transparent))}
.hv-base{stroke:color-mix(in srgb,var(--c) 32%,transparent)}
.fl-chip .pr .b{filter:drop-shadow(0 0 2px color-mix(in srgb,var(--c) 70%,transparent))}
.mv-b{box-shadow:0 0 10px -2px currentColor;background-image:linear-gradient(180deg,rgba(255,255,255,calc(.28*var(--gl-k))),rgba(255,255,255,0) 60%)}
.mv-b.sl{color:#7B6CF6}.mv-b.wk{color:#F28E2B}
.mv-h.st,.mv-h.sc{background-image:linear-gradient(180deg,rgba(255,255,255,calc(.22*var(--gl-k))),rgba(255,255,255,0))}
`;
document.head.appendChild(css);
})();
