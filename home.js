/* home.js (1.79.0): a calmer Home on phones, a real dashboard on wide screens, and a Customize Home tray you can see.
   Phone: the page tray with Talk to Plot as its first, live button; Today, Up next and "Your week" (four live charts) by
   default; everything else is one switch away in Customize Home. Wide (≥1180 px): a stat row, the week calendar, then three
   columns: your day | what's next and your goals | what Plot found and your recent notes, journal and lists.
   Customize Home: each section shows a small picture of itself, a switch, and you drag it (hold on a phone) to reorder.
   Section keys and the saved layout are the same as before (S.settings.homeSecs), so nobody's layout is lost.
   Every class here starts with hx-. Charts show only what was recorded: a day with nothing due or measured is a gap. */
(()=>{
const aname=()=>(window.PLOT_ASSIST&&PLOT_ASSIST.aname)?PLOT_ASSIST.aname():'Plot';
const H=window.HOMEW||{},wide=()=>!!(H.WIDE&&H.WIDE.matches);
const X=window.HOMEX;if(!X)return;const HOME_ORDER=X.ORDER,HOME_NAME=X.NAME,HOME_OFF0=X.OFF0,homeCfg=X.cfg,homeKey=X.key;

/* ---------- section keys: Your week is new; Talk now lives in the page tray (phone) and the header (wide) ---------- */
if(!HOME_ORDER.includes('week'))HOME_ORDER.splice(HOME_ORDER.indexOf('next')+1,0,'week');
HOME_NAME.week=['Your week','Habits, things done, journal and goals as live charts'];
delete HOME_NAME.talk;
HOME_NAME.feat=['Page shortcuts',`Talk to ${aname()}, Journal, Lists, Ask and more (phone)`];
/* sections nobody could hide before: the Notes card and "Plot has new results" */
X.wrapKey((n,k)=>{const c=n.classList;if(c&&c.contains('ag-home'))return'agent';if(c&&c.contains('lv-home'))return'talk';const h=((n.querySelector&&n.querySelector(':scope>.st-h h3')||{}).textContent||'').trim().toLowerCase();if(h==='notes'||h.startsWith('notes '))return'threads';return k(n)});
/* a phone opens calm; a wide screen has room for more. Only used until someone customizes Home on that device. */
const OFF_PHONE=['quick','pinned','threads','aip','coming','charts','insights','act','scr','stp','blk','agent','goals','sched','snap'];
const OFF_WIDE=['quick','pinned','aip','coming','charts','act','scr','stp','goals','sched','snap'];
const offDef=()=>HOME_OFF0.splice(0,HOME_OFF0.length,...(wide()?OFF_WIDE:OFF_PHONE));
offDef();if(H.WIDE)H.WIDE.addEventListener('change',()=>{offDef();if(cur.p==='today')render(false)});

/* ---------- the Talk orb: colours turning inside a glass ball, breathing softly ---------- */
const orb=(c='')=>`<span class="hx-orb${c?' '+c:''}" aria-hidden="true"></span>`;
window.hxOrb=orb;
X.wrapFeat(o=>o.replace('<div class="hft-s">',`<div class="hft-s"><button class="hft-b hx-talk" data-act="liveOpen"><span class="hft-i hx-orbw">${orb()}</span><b>Talk to ${esc(aname())}</b></button>`));
/* the old Talk card goes; the tray (phone) and the header button (wide) replace it */
{const _ht=homeTop;homeTop=function(){let o=_ht.apply(this,arguments);o=o.replace(/<button class="lv-home[\s\S]*?<\/button>/,'');let w='';try{w=weekHTML()}catch(e){console.error(e)}return o+w}}

/* ---------- live charts ---------- */
const tn=()=>dnum(ymd()),days=n=>[...Array(n)].map((_,i)=>fromN(tn()-n+1+i));
let GID=0;
/* a smooth glowing line through the recorded days; a missing day breaks the line instead of being guessed */
function line(vals,o={}){const W=100,H=40,ok=vals.filter(v=>v!=null);if(!ok.length)return'<div class="hx-none"></div>';
 const lo=o.min!=null?o.min:Math.min(...ok),hi=o.max!=null?o.max:Math.max(...ok),r=hi-lo||1,n=vals.length;
 const P=vals.map((v,i)=>v==null?null:[n===1?W:i*W/(n-1),4+(H-8)*(1-(v-lo)/r)]);
 const segs=[];let s=[];P.forEach(p=>{if(p)s.push(p);else if(s.length){segs.push(s);s=[]}});if(s.length)segs.push(s);
 const path=s=>s.length===1?`M${s[0][0]-.01} ${s[0][1]}L${s[0][0]} ${s[0][1]}`:'M'+s[0].join(' ')+s.slice(1).map((p,i)=>{const q=s[i],m=(q[0]+p[0])/2;return` C${m} ${q[1]} ${m} ${p[1]} ${p[0]} ${p[1]}`}).join('');
 const id='hxg'+(++GID),last=[...P].reverse().find(Boolean);
 return`<div class="hx-ln"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" class="hx-s1"/><stop offset=".55" class="hx-s2"/><stop offset="1" class="hx-s3"/></linearGradient><linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="hx-f1"/><stop offset="1" class="hx-f2"/></linearGradient></defs>${segs.map(s=>s.length>1?`<path d="${path(s)} L${s[s.length-1][0]} ${H} L${s[0][0]} ${H} Z" fill="url(#${id}f)"/>`:'').join('')}${segs.map(s=>`<path class="hx-lp" d="${path(s)}" stroke="url(#${id}s)"/>`).join('')}</svg>${last?`<i class="hx-dot" style="left:${last[0]}%;top:${last[1]/H*100}%"></i>`:''}</div>`}
function bars(vals){const mx=Math.max(1,...vals.map(v=>v||0));return`<div class="hx-br" aria-hidden="true">${vals.map((v,i)=>`<i class="${v?'on':''}${i===vals.length-1?' td':''}" style="height:${v?Math.max(14,Math.round(v/mx*100)):8}%"></i>`).join('')}</div>`}
function dots(on){return`<div class="hx-dt" aria-hidden="true">${on.map(x=>`<i class="${x?'on':''}"></i>`).join('')}</div>`}
function prog(G){return`<div class="hx-pg" aria-hidden="true">${G.map(g=>`<i style="${cvar(g)}"><u style="width:${Math.max(2,pct(g))}%"></u></i>`).join('')}</div>`}

/* each tile: [key, label, value, small line, chart, link, what it says aloud]; only tiles with something to show */
function tiles(all){const T=[],K7=days(7),K14=days(14);
 if(S.habits.some(h=>h.status!=='archived'&&h.kind!=='quit')){let due=0,dn=0;const v=K7.map(d=>{const r=dayRatio(d);due+=r.due;dn+=r.dn;return r.due?r.dn/r.due*100:null});
  T.push(['hab','Habits kept · 7 days',due?Math.round(dn/due*100)+'%':'–',due?`${dn} of ${due} check-ins`:'nothing due',line(v,{min:0,max:100}),'#/habits',`Habits kept, last 7 days: ${due?Math.round(dn/due*100)+' percent':'nothing due'}`])}
 const done={};S.goals.forEach(g=>g.steps.forEach(s=>{if(s.done&&s.doneAt){const d=ymd(new Date(s.doneAt));done[d]=(done[d]||0)+1}}));S.days.forEach(x=>{if(x.done&&x.doneAt&&!x.tmr){const d=ymd(new Date(x.doneAt));done[d]=(done[d]||0)+1}});
 const dv=K7.map(d=>done[d]||0),dt=dv.reduce((a,x)=>a+x,0);
 if(dt||S.goals.length||S.days.length)T.push(['done','Things done · 7 days',String(dt),'steps and day goals',bars(dv),'#/goals',`Things done in 7 days: ${dt}`]);
 const ag=active().filter(g=>!g.parent).sort((a,b)=>(b.pinned-a.pinned)||(a.priority-b.priority)).slice(0,4);
 if(ag.length){const av=Math.round(ag.reduce((a,g)=>a+pct(g),0)/ag.length);T.push(['goal','Goal progress',av+'%',`average of ${ag.length} goal${ag.length===1?'':'s'}`,prog(ag),'#/goals',`Goal progress: ${av} percent on average`])}
 const jd=new Set((S.entries||[]).filter(e=>e.type==='note'&&e.t).map(e=>ymd(new Date(e.t)))),jn=K14.filter(d=>jd.has(d)).length;
 T.push(['jn','Journal · 14 days',jn+' day'+(jn===1?'':'s'),jn?'written':'nothing written yet',dots(K14.map(d=>jd.has(d))),'#/journal',`Journal: ${jn} of the last 14 days written`]);
 if(all&&typeof actDays==='function'){const L=actDays(7),A=typeof actSet==='function'?actSet():{goal:8000},t=L[L.length-1];
  T.push(['stp','Steps today',t.s!=null?(+t.s).toLocaleString():'Not recorded',t.s!=null?`goal ${(+A.goal).toLocaleString()}`:'nothing measured today',line(L.map(x=>x.s!=null?+x.s:null),{min:0}),'#/activity',`Steps today: ${t.s!=null?t.s:'not recorded'}`]);
  const zl=L.map(x=>x.z?+x.z:null),z=t.z?+t.z:null;
  T.push(['slp','Sleep',z?fmtMin(z):'Not recorded',z?'last night':'nothing measured',line(zl,{min:0}),'#/activity',`Sleep: ${z?fmtMin(z):'not recorded'}`])}
 return T}
const tileHTML=([k,l,v,s,c,h,a])=>`<a class="hx-t hx-t-${k}${/^Not recorded/.test(v)?' nil':''}" href="${h}" aria-label="${esc(a)}"><span class="hx-tl">${esc(l)}</span><b>${esc(v)}</b><small>${esc(s)}</small>${c}</a>`;
function weekHTML(){const w=wide(),T=tiles(w);if(!T.length)return'';
 if(w)return`<section class="rv hx-week hx-wide" data-hk="week" aria-label="Your week"><div class="hx-tiles">${T.map(tileHTML).join('')}</div></section>`;
 return`<section class="rv hx-week" data-hk="week"><div class="st-h"><h3>Your week</h3><a class="link" href="#/activity">Trends</a></div><div class="hx-tg">${T.slice(0,4).map(tileHTML).join('')}</div></section>`}
window.hxWeekHTML=weekHTML;

/* ---------- wide screens: the dashboard ---------- */
/* where a section goes: across the top, column a (your day), b (what's next, goals) or c (from Plot, recent) */
const side=n=>{const c=n.classList,k=homeKey(n);
 if(n.tagName==='HEADER'||c.contains('demob')||c.contains('sh-today')||c.contains('hft')||k==='week')return'top';
 if(c.contains('hcust'))return'end';
 if(k==='insights'||k==='agent'||k==='threads')return'c';
 if(k==='day'||k==='weekly'||k==='quick'||k==='aip')return'a';
 return'b'};
const nodes=h=>{if(!h)return[];const t=document.createElement('template');t.innerHTML=h;return[...t.content.children]};
const safe=f=>{try{return typeof f==='function'?f()||'':''}catch(e){console.error(e);return''}};
/* insights and agent reports were three cards saying much the same; on a big screen they share one */
function plotCard(N){const ag=N.find(n=>n.classList.contains('hagent')),ins=N.find(n=>homeKey(n)==='insights');if(!ag&&!ins)return'';
 const part=(n,lab)=>{if(!n)return'';n.classList.remove('rv');n.classList.add('hx-psub');n.querySelectorAll('.rv').forEach(x=>x.classList.remove('rv'));const h=n.querySelector(':scope>.st-h h3');if(h)h.insertAdjacentHTML('afterbegin',`<span class="hx-lab">${lab}</span>`);return n.outerHTML};
 return`<section class="rv hx-plot"><div class="st-h"><h3>${orb('sm')}From ${esc(aname())}</h3></div>${part(ag,'')}${part(ins,'')}</section>`}
/* notes, journal and lists: one card with tabs (the page showed Notes twice) */
let TAB=localStorage.getItem('plotline.hxTab')||'';
function recentCard(){const P=[['threads','Notes',safe(H.hwThreads)],['journal','Journal',safe(H.hwJournal)],['lists','Lists',safe(H.hwLists)]].filter(p=>p[2]);
 if(!P.length)return'';if(P.length===1)return P[0][2];const on=P.some(p=>p[0]===TAB)?TAB:P[0][0];
 return`<section class="rv hx-rec"><div class="hx-tabs" role="tablist" aria-label="Recent">${P.map(([k,l])=>`<button role="tab" id="hxt-${k}" aria-controls="hxp-${k}" aria-selected="${k===on}" class="${k===on?'on':''}" data-act="hxTab" data-k="${k}">${l}</button>`).join('')}</div>${P.map(([k,l,h])=>{const n=nodes(h)[0];if(!n)return'';n.classList.remove('rv');return`<div class="hx-tp" role="tabpanel" id="hxp-${k}" aria-labelledby="hxt-${k}"${k===on?'':' hidden'}>${n.innerHTML}</div>`}).join('')}</section>`}
ACT.hxTab=(d,el)=>{TAB=d.k;localStorage.setItem('plotline.hxTab',d.k);const s=el.closest('.hx-rec');if(!s)return;s.querySelectorAll('[role=tab]').forEach(b=>{const on=b.dataset.k===d.k;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});s.querySelectorAll('.hx-tp').forEach(p=>p.hidden=p.id!=='hxp-'+d.k)};
{const _vt=vToday;vToday=function(){const o=_vt.apply(this,arguments);if(!wide())return o;
 const N=nodes(o),top=[],A=[],B=[],C=[],end=[];if(N.length<3)return o;
 N.forEach(n=>{const s=side(n);(s==='top'?top:s==='end'?end:s==='a'?A:s==='b'?B:C).push(n)});
 const hd=top.find(n=>n.tagName==='HEADER'),r=hd&&hd.querySelector('.ph-r');if(r)r.insertAdjacentHTML('afterbegin',`<button class="hx-talkb wm-keep" data-act="liveOpen">${orb()}<span>Talk with ${esc(aname())}</span></button>`);
 const wk=top.findIndex(n=>n.classList.contains('hx-week'));nodes(safe(H.hwWeek)).forEach((n,i)=>top.splice(wk<0?top.length:wk+1+i,0,n));
 nodes(safe(H.hwGoals)).forEach(n=>B.splice(B.findIndex(x=>x.querySelector(':scope>.now,:scope>.udk')||x.classList.contains('udk'))+1||B.length,0,n));
 const pc=plotCard(C),rest=C.filter(n=>!n.classList.contains('hagent')&&homeKey(n)!=='insights'&&homeKey(n)!=='threads');
 const out=a=>a.map(n=>n.outerHTML).join(''),col=(c,h)=>`<div class="hx-col ${c}">${h}</div>`;
 return out(top)+`<div class="hx-grid">${col('hx-a',out(A))}${col('hx-b',out(B))}${col('hx-c',pc+out(rest)+recentCard())}</div>`+out(end)};VIEWS.today=vToday}

/* ---------- Customize Home: previews, switches, drag to reorder ---------- */
const KIND={feat:'chips',day:'list',next:'card',week:'tiles',weekly:'nudge',coming:'list',charts:'bars',insights:'lines',act:'tiles',scr:'bars',stp:'line',blk:'shield',quick:'chips',pinned:'prog',threads:'lines',aip:'lines',agent:'lines',goals:'list',sched:'list',snap:'grid'};
function prev(k){const t=k.startsWith('pin:')?'page':KIND[k]||'lines',L=n=>[...Array(n)].map((_,i)=>`<u style="width:${[88,62,74,54][i%4]}%"></u>`).join('');
 const b={chips:`<span class="hx-pc">${orb('xs')}<i></i><i></i><i></i></span>${L(1)}`,list:`<span class="hx-pb"><u style="width:30%"></u></span>${[0,1,2].map(i=>`<span class="hx-pl"><i></i><u style="width:${[80,58,70][i]}%"></u></span>`).join('')}`,
  card:`<span class="hx-pk"><i></i><u style="width:40%"></u></span><u class="hx-ph"></u><u class="hx-ph" style="width:60%"></u><span class="hx-pa"><i></i><i class="p"></i></span>`,
  tiles:`<span class="hx-pt"><i>${line([3,5,4,6,5,7])}</i><i>${bars([0,1,3,2])}</i><i>${dots([0,1,0,0,1,0,1,0])}</i><i>${line([1,2,2,3,4,5])}</i></span>`,
  bars:bars([2,4,3,6,4,5,7]),line:line([1,2,4,3,6,7],{min:0}),prog:`<span class="hx-pp"><i><u style="width:70%"></u></i><i><u style="width:45%"></u></i><i><u style="width:25%"></u></i></span>`,
  lines:`<span class="hx-pk">${orb('xs')}<u style="width:46%"></u></span>${L(3)}`,nudge:`<span class="hx-pk"><i></i><u style="width:60%"></u></span>${L(1)}`,shield:`<span class="hx-ps">${ic('shield')}</span>${L(1)}`,grid:`<span class="hx-pt"><i></i><i></i><i></i><i></i></span>`,page:`<u class="hx-ph"></u>${L(3)}`}[t];
 return`<span class="hx-pv hx-pv-${t}" aria-hidden="true">${b}</span>`}
X.wrapCust(()=>{X.pinSync();const C=homeCfg(),ks=C.order.filter(k=>HOME_NAME[k]),on=ks.filter(k=>!C.off.includes(k)),off=ks.filter(k=>C.off.includes(k));
 const row=k=>{const n=HOME_NAME[k],is=!C.off.includes(k);return`<div class="hx-cr${is?'':' off'}" data-k="${esc(k)}"><button class="hx-hd" data-act="hxNoop" aria-label="Move ${n[0]}. Drag, or use the arrow keys" title="Drag to move"><i></i><i></i><i></i><i></i><i></i><i></i></button>${prev(k)}<span class="hx-ct"><b>${n[0]}</b><small>${n[1]}</small></span>${k.startsWith('pin:')?`<button class="ibtn sm" data-act="homeUnpin" data-k="${esc(k)}" aria-label="Remove ${n[0]} from Home">${ic('trash')}</button>`:''}<label class="sw hc-sw"><input type="checkbox" data-hc="${esc(k)}" ${is?'checked':''} aria-label="Show ${n[0]} on Home"><i></i></label></div>`};
 return`<div class="data">Home</div><h2 style="margin-top:6px">Customize Home</h2><p class="small muted">Hold a section and drag it to move it${matchMedia('(pointer:fine)').matches?' (or drag the dots)':''}. Switch one on to add it to Home. To add a section from any page, tap the pin next to its heading. Saved on this device only.</p>
 <div class="hx-cl hc-l"><div class="hx-cg">On Home · ${on.length}</div>${on.map(row).join('')}<div class="hx-cg hx-cg2">Hidden · ${off.length}</div>${off.map(row).join('')||'<p class="small muted hx-ce">Nothing hidden. Drag a section here to hide it.</p>'}</div>
 <div class="actions"><button class="btn ghost" data-act="homeReset">Reset</button><button class="btn pri" data-act="close">Done</button></div>`});
ACT.hxNoop=()=>{};
/* the new layout from the rows as they stand: above "Hidden" is on Home, below it is hidden */
function commit(L){const ks=[],off=[];let hid=false;[...L.children].forEach(n=>{if(n.classList.contains('hx-cg2'))hid=true;else if(n.classList.contains('hx-cr')){ks.push(n.dataset.k);if(hid)off.push(n.dataset.k)}});
 const C=homeCfg(),order=[...ks,...C.order.filter(k=>!ks.includes(k))];S.settings.homeSecs={order,off:[...off,...C.off.filter(k=>!ks.includes(k))]};save();X.paint()}
let DR=null;
function dragStart(row,e){const L=row.parentNode,sh=$('#sheet'),items=[...L.children].filter(n=>n!==row&&(n.classList.contains('hx-cr')||n.classList.contains('hx-cg2')||n.classList.contains('hx-ce')));
 const r=row.getBoundingClientRect(),gap=6;DR={row,L,sh,y0:e.clientY,s0:sh.scrollTop,h:r.height+gap,c0:r.top+r.height/2,items:items.map(n=>{const b=n.getBoundingClientRect();return{n,m:b.top+b.height/2,below:b.top>r.top}}),id:e.pointerId,to:null};
 row.classList.add('hx-drag');L.classList.add('hx-dragging');vib();try{row.setPointerCapture(e.pointerId)}catch(x){}}
function dragMove(y){const D=DR;if(!D)return;const dy=y-D.y0+(D.sh.scrollTop-D.s0),c=D.c0+dy-(D.sh.scrollTop-D.s0);D.row.style.transform=`translateY(${dy}px)`;
 const cc=D.c0+dy;D.items.forEach(it=>{const m=it.m+(D.sh.scrollTop-D.s0)*0;let s=0;if(it.below&&cc>it.m-0)s=-D.h;if(!it.below&&cc<it.m)s=D.h;it.s=s;it.n.style.transform=s?`translateY(${s}px)`:''});
 const R=D.sh.getBoundingClientRect();clearInterval(D.to);if(y<R.top+70||y>R.bottom-70){const v=y<R.top+70?-8:8;D.to=setInterval(()=>{D.sh.scrollTop+=v;dragMove(D.ly)},16)}D.ly=y}
function dragEnd(){const D=DR;if(!D)return;DR=null;clearInterval(D.to);
 const up=D.items.filter(it=>!it.below&&it.s),dn=D.items.filter(it=>it.below&&it.s);
 D.items.forEach(it=>it.n.style.transform='');D.row.style.transform='';D.row.classList.remove('hx-drag');D.L.classList.remove('hx-dragging');
 if(!up.length&&!dn.length)return;
 if(up.length)up[0].n.before(D.row);else dn[dn.length-1].n.after(D.row);commit(D.L)}
/* mouse: drag at once from the dots, or anywhere on the row after a short move; touch: hold the row, then drag */
let LP=null;
document.addEventListener('pointerdown',e=>{const row=e.target.closest&&e.target.closest('#sheet .hx-cr');if(!row||e.target.closest('label,.ibtn')||(e.button&&e.button!==0))return;
 const hd=e.target.closest('.hx-hd');if(hd||e.pointerType==='mouse'){if(hd)e.preventDefault();LP={row,x:e.clientX,y:e.clientY,e,now:!!hd};if(hd)dragStart(row,e);return}
 LP={row,x:e.clientX,y:e.clientY,t:setTimeout(()=>{if(LP&&LP.row===row){row.classList.add('hx-lift');dragStart(row,e)}},380)}},true);
document.addEventListener('pointermove',e=>{if(DR){e.preventDefault();dragMove(e.clientY);return}if(!LP)return;const m=Math.hypot(e.clientX-LP.x,e.clientY-LP.y);
 if(LP.t&&m>10){clearTimeout(LP.t);LP=null}else if(!LP.t&&!LP.now&&m>6){dragStart(LP.row,LP.e);LP.now=1;dragMove(e.clientY)}},{passive:false});
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,()=>{if(LP&&LP.t)clearTimeout(LP.t);if(LP)LP.row.classList.remove('hx-lift');LP=null;dragEnd()},true));
document.addEventListener('touchmove',e=>{if(DR)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('#sheet .hx-cr'))e.preventDefault()});
/* keyboard: arrows on the dots move the section; crossing "Hidden" hides or shows it */
document.addEventListener('keydown',e=>{const hd=e.target.closest&&e.target.closest('#sheet .hx-hd');if(!hd||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;e.preventDefault();
 const row=hd.closest('.hx-cr'),L=row.parentNode,k=row.dataset.k;let n=e.key==='ArrowUp'?row.previousElementSibling:row.nextElementSibling;
 if(!n||(e.key==='ArrowUp'&&n===L.firstElementChild))return;if(e.key==='ArrowUp')n.before(row);else n.after(row);commit(L);
 setTimeout(()=>{const b=$(`#sheet .hx-cr[data-k="${CSS.escape(k)}"] .hx-hd`);if(b)b.focus()},30)});

/* ---------- styles ---------- */
document.head.appendChild(Object.assign(document.createElement('style'),{id:'hx-css',textContent:`
:is(.hx-orb,.hx-week,.hx-pv,.hx-t){--hx-a:var(--halo-a,var(--accent));--hx-b:var(--halo-b,color-mix(in srgb,var(--accent) 55%,#4F8BFF));--hx-c:var(--halo-c,color-mix(in srgb,var(--accent) 30%,#38C6F4))}
.hx-orb{position:relative;display:block;flex:none;width:30px;height:30px;border-radius:50%;overflow:hidden;isolation:isolate;background:var(--hx-b);box-shadow:0 0 12px color-mix(in srgb,var(--hx-b) 70%,transparent);animation:hxPulse 3s ease-in-out infinite}
.hx-orb::before{content:"";position:absolute;inset:-25%;background:conic-gradient(from 0deg,var(--hx-a),var(--hx-b),var(--hx-c),#fff,var(--hx-a));filter:blur(3px);animation:hxSpin 3.6s linear infinite}
.hx-orb::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.9) 0%,rgba(255,255,255,.2) 28%,transparent 56%)}
.hx-orb.sm{width:20px;height:20px;animation:none}.hx-orb.sm::before{animation-duration:6s}.hx-orb.xs{width:12px;height:12px;animation:none;box-shadow:none}.hx-orb.xs::before{animation:none}
@keyframes hxSpin{to{transform:rotate(360deg)}}
@keyframes hxPulse{0%,100%{transform:scale(1);box-shadow:0 0 10px color-mix(in srgb,var(--hx-b) 60%,transparent)}50%{transform:scale(1.07);box-shadow:0 0 24px color-mix(in srgb,var(--hx-c) 85%,transparent)}}
:root[data-motion=reduced] :is(.hx-orb,.hx-orb::before){animation:none}
@media (prefers-reduced-motion:reduce){:is(.hx-orb,.hx-orb::before){animation:none}}
.hx-talk .hx-orbw{background:color-mix(in srgb,var(--accent) 10%,var(--surface));box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 40%,transparent),0 0 18px color-mix(in srgb,var(--hx-b,var(--accent)) 30%,transparent)}
.hx-talk b{color:var(--text);font-weight:650}
.ph-r>.hx-talkb{margin-right:10px;align-self:center}#view .ph-r.wm-host:has(>.hx-talkb){display:flex;align-items:center}.hx-talkb{display:inline-flex;align-items:center;gap:9px;height:40px;padding:0 16px 0 6px;border-radius:20px;border:1px solid var(--line-2);background:var(--surface);color:var(--text);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 14%,transparent),0 6px 22px color-mix(in srgb,var(--accent) 16%,transparent)}
.hx-talkb .hx-orb{width:28px;height:28px}.hx-talkb:hover{border-color:color-mix(in srgb,var(--accent) 50%,var(--line-2))}
/* Your week (phone) and the stat row (wide) */
.hx-tg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.hx-tiles{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
@media (max-width:1439px){.hx-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}}
.hx-t{position:relative;display:flex;flex-direction:column;gap:2px;min-width:0;padding:14px 14px 12px;border-radius:20px;border:1px solid var(--line);background:var(--surface);color:var(--text);text-decoration:none;overflow:hidden}
.hx-wide .hx-t{padding:14px 16px 12px}
.hx-t:hover{border-color:var(--line-2)}
.hx-tl,.hx-t small{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hx-t b{font-size:24px;font-weight:700;letter-spacing:-.01em;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hx-t.nil b{font-size:18px;color:var(--muted);font-weight:600;line-height:1.55}
.hx-ln,.hx-br,.hx-dt,.hx-pg,.hx-none{height:40px;margin-top:10px}
.hx-ln{position:relative}.hx-ln svg{display:block;width:100%;height:100%;overflow:visible}
.hx-ln path{vector-effect:non-scaling-stroke}.hx-lp{fill:none;stroke-width:2.2;stroke-linecap:round;filter:drop-shadow(0 0 3px color-mix(in srgb,var(--hx-b) 75%,transparent))}
.hx-s1{stop-color:var(--hx-a)}.hx-s2{stop-color:var(--hx-b)}.hx-s3{stop-color:var(--hx-c)}.hx-f1{stop-color:var(--hx-b);stop-opacity:.32}.hx-f2{stop-color:var(--hx-b);stop-opacity:0}
.hx-dot{position:absolute;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px color-mix(in srgb,var(--hx-c) 30%,transparent),0 0 8px var(--hx-c)}
.hx-br{display:flex;align-items:flex-end;gap:4px}.hx-br i{flex:1;border-radius:999px;background:var(--line-2)}
.hx-br i.on{background:linear-gradient(180deg,var(--hx-c),var(--hx-b) 55%,var(--hx-a));box-shadow:0 0 9px color-mix(in srgb,var(--hx-b) 55%,transparent)}
.hx-dt{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));align-content:center;gap:7px 4px;justify-items:center}
.hx-dt i{width:9px;height:9px;border-radius:50%;background:var(--line-2)}.hx-dt i.on{background:linear-gradient(180deg,var(--hx-c),var(--hx-a));box-shadow:0 0 8px color-mix(in srgb,var(--hx-c) 80%,transparent)}
.hx-pg{display:flex;flex-direction:column;justify-content:center;gap:6px}.hx-pg i{display:block;height:5px;border-radius:3px;background:var(--line-2)}
.hx-pg u{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 45%,transparent),var(--c));box-shadow:0 0 8px color-mix(in srgb,var(--c) 60%,transparent)}
.hx-none{border-bottom:2px solid var(--line-2);height:28px;margin-bottom:12px}
/* wide: the dashboard */
.hx-week.hx-wide{margin-bottom:22px}
.hx-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;align-items:start}
.hx-col{display:flex;flex-direction:column;min-width:0}.hx-col>*{margin-top:0}
.hx-col>section,.hx-col>div,.hx-col>nav,.hx-col>button,.hx-col>a{margin-bottom:20px}
.hx-psub{margin:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important}
.hx-psub+.hx-psub{margin-top:14px!important;padding-top:14px!important;border-top:1px solid var(--line)!important}
.hx-psub>.st-h h3{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.hx-plot>.st-h h3{display:flex;align-items:center;gap:8px}
.hx-rec{padding:12px 16px 14px;border-radius:22px;border:1px solid var(--line);background:var(--surface)}
.hx-tabs{display:flex;gap:4px;padding:4px;border-radius:14px;background:color-mix(in srgb,var(--text) 5%,transparent);margin-bottom:6px}
.hx-tabs button{flex:1;height:36px;border:0;border-radius:10px;background:none;color:var(--muted);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.hx-tabs button.on{background:var(--surface);color:var(--text);box-shadow:0 1px 2px rgba(0,0,0,.08),0 0 0 1px var(--line)}
.hx-tp .st-h{order:2;margin:8px 0 0;justify-content:flex-end}.hx-tp .st-h h3{display:none}.hx-tp{display:flex;flex-direction:column}.hx-tp[hidden]{display:none}
.hx-tp .hw-box{border:0;background:none;padding:0;box-shadow:none}
/* Customize Home */
.hx-cl{display:flex;flex-direction:column;gap:6px;margin:14px 0 6px;position:relative}
.hx-cg{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);padding:6px 4px 2px}.hx-cg2{padding-top:16px}
.hx-ce{margin:4px 6px 0}
.hx-cr{display:flex;align-items:center;gap:12px;min-height:72px;padding:8px 10px 8px 4px;border-radius:18px;border:1px solid var(--line);background:var(--surface);touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:transform .18s var(--spring,ease),box-shadow .18s,opacity .18s}
.hx-cr.off .hx-ct b{color:var(--muted)}.hx-cr.off .hx-pv{opacity:.55}
.hx-dragging .hx-cr:not(.hx-drag){transition:transform .18s ease}
.hx-cr.hx-lift,.hx-cr.hx-drag{position:relative;z-index:5;transition:box-shadow .18s,scale .18s;scale:1.02;box-shadow:0 14px 34px rgba(0,0,0,.28),0 0 0 1.5px var(--accent);cursor:grabbing}
.hx-hd{flex:none;width:28px;height:44px;display:grid;grid-template-columns:repeat(2,4px);gap:3px;place-content:center;border:0;background:none;padding:0;cursor:grab;touch-action:none;border-radius:10px}
.hx-hd i{width:4px;height:4px;border-radius:2px;background:var(--muted);opacity:.7}.hx-hd:focus-visible{outline:2px solid var(--accent)}
.hx-ct{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.hx-ct b{font-size:15px;font-weight:600}.hx-ct small{font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hx-cr .sw{flex:none}
.hx-pv{flex:none;width:72px;height:52px;box-sizing:border-box;border-radius:12px;padding:7px;display:flex;flex-direction:column;justify-content:center;gap:4px;background:color-mix(in srgb,var(--text) 5%,var(--surface));border:1px solid var(--line);overflow:hidden}
.hx-pv u{display:block;height:3px;border-radius:2px;background:color-mix(in srgb,var(--text) 32%,transparent);text-decoration:none}
.hx-pv .hx-ph{height:4px;background:color-mix(in srgb,var(--text) 65%,transparent);width:85%}
.hx-pv :is(.hx-ln,.hx-br,.hx-dt,.hx-pg){height:100%;margin:0}
.hx-pc,.hx-pk,.hx-pl,.hx-pa{display:flex;align-items:center;gap:4px}
.hx-pc i{width:11px;height:11px;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--text) 40%,transparent)}
.hx-pk>i{width:5px;height:5px;border-radius:50%;background:var(--accent)}
.hx-pl i{width:6px;height:6px;border-radius:50%;border:1.2px solid color-mix(in srgb,var(--text) 50%,transparent);flex:none}
.hx-pb{display:block;height:3px;border-radius:2px;background:color-mix(in srgb,var(--text) 14%,transparent)}.hx-pb u{background:linear-gradient(90deg,var(--hx-a),var(--hx-c))}
.hx-pa{justify-content:flex-end}.hx-pa i{width:16px;height:7px;border-radius:3px;border:1px solid color-mix(in srgb,var(--text) 40%,transparent)}.hx-pa i.p{background:var(--accent);border-color:var(--accent)}
.hx-pt{display:grid;grid-template-columns:1fr 1fr;gap:3px;height:100%}.hx-pt>i{display:block;border-radius:3px;background:color-mix(in srgb,var(--text) 7%,transparent);padding:2px;overflow:hidden;min-height:0}
.hx-pt .hx-dt{gap:2px 1px}.hx-pt .hx-dt i{width:3px;height:3px}.hx-pt .hx-dot{display:none}.hx-pt .hx-br{gap:1px}
.hx-pv .hx-dot{width:5px;height:5px;margin:-2.5px 0 0 -2.5px}
.hx-pp{display:flex;flex-direction:column;gap:5px}.hx-pp i{display:block;height:3px;border-radius:2px;background:color-mix(in srgb,var(--text) 14%,transparent)}.hx-pp u{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,var(--hx-a),var(--hx-c));box-shadow:0 0 4px var(--hx-b)}
.hx-ps svg{width:18px;height:18px;color:var(--accent)}
`}));
try{if(typeof cur!=="undefined"&&cur.p==="today")render(false)}catch(e){}
})();
