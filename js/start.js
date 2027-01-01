/* Runs last: connects the screen to the code above and opens the app. */
/* keep the layout measured when the screen, header or footer changes size */
new ResizeObserver(()=>{if(!$('#pager').hidden)fitPager(true)}).observe($('#cards'));
addEventListener('resize',()=>sizeHome());addEventListener('pageshow',()=>sizeHome());addEventListener('load',()=>sizeHome());if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>sizeHome());addEventListener('orientationchange',()=>setTimeout(sizeHome,300));if(window.visualViewport)visualViewport.addEventListener('resize',()=>sizeHome());
document.addEventListener('touchstart',()=>{},{passive:true});
$('#homeBtn').addEventListener('pointerdown',e=>e.currentTarget.classList.add('press'));
['pointerup','pointerleave','pointercancel'].forEach(t=>$('#homeBtn').addEventListener(t,e=>{const b=e.currentTarget;setTimeout(()=>b.classList.remove('press'),120)}));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();if(!document.hidden&&draft&&draft.date!==today()&&!stale){checkStale();if(view==='session')renderSession()}});
setInterval(tickRest,1000);
/* a tick box pops when you tap it, not when its page opens */
document.addEventListener('change',e=>{const m=e.target.closest('.mchk');if(m)m.classList.add('tapd')});
[$('#tabs'),$('#planSeg'),$('#perSeg'),$('#themeSeg')].forEach(el=>segRO.observe(el));
setSeg($('#themeSeg'),`[data-th="${document.documentElement.dataset.theme}"]`);
$('#themeSeg').addEventListener('click',e=>{const b=e.target.closest('[data-th]');if(!b)return;const t=b.dataset.th;document.documentElement.dataset.theme=t;LS.set('gl2.theme',t);setSeg($('#themeSeg'),`[data-th="${t}"]`);setHeader()});
{const ro=new ResizeObserver(()=>sizeHome());[$('#nav'),$('#bar'),$('.top')].forEach(el=>ro.observe(el,{box:'border-box'}))}

/* sessions logged before the energy drink box existed were all with one */
if(sessions.some(s=>s.energy===undefined)){sessions.forEach(s=>{if(s.energy===undefined)s.energy=true});saveS()}
/* leg extension joined leg day in Dec 2026: add it once to a plan saved before then (removing it later sticks) */
let planUp=!!LS.get('gl2.plan')&&!(LS.get('gl2.plan').v>=2);
if(!meta.legext){meta.legext=true;saveMeta();const d=plan.days.find(d=>d.id==='legs');
  if(d&&!d.ex.some(e=>e.id==='legext')){const at=d.ex.map(e=>info(e.id).m).lastIndexOf('quads');d.ex.splice(at<0?d.ex.length:at+1,0,okEx(DEF.days[0].ex.find(e=>e.id==='legext')));planUp=true}}
checkStale();reorder();if(plan.days.map(groupDay).some(Boolean)||planUp){savePlan();refreshDraft()}else if(maxNew)refreshDraft();smode=defMode();
goView('session',false);setTimeout(()=>sync(),1500);
/* a photo is only kept once its session is saved: clear out any left from sessions that were discarded or never finished */
setTimeout(()=>{if(!window.indexedDB)return;PH.keys().then(ks=>{const keep=new Set([...sessions.flatMap(s=>s.photos||[]),...((draft&&draft.photos)||[])]);(ks||[]).forEach(k=>{if(!keep.has(k))PH.del(k)})}).catch(()=>{})},2500);
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
