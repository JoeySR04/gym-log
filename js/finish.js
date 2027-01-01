/* Finishing and saving a session. */
let modalClose=null;
function confirmFinish(){
  const n=doneCount();if(!n){toast('Tick at least one set first');return}
  const d=dayOf(draft.day),exs=draft.order.filter(k=>draft.ex[k].sets.some(s=>s.d)).length,left=draft.order.length-exs,mins=sessMins();
  const r=$('#modalRoot');
  r.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mT"><div class="mbox" style="--c:${COL[draft.day]||'var(--teal)'}"><h2 id="mT">Finish ${esc(d.short)}?</h2><p class="sub" style="margin:0">${left>0?`${left} exercise${left>1?'s':''} not started.`:'Every exercise done.'}</p><div class="sf"><div><b class="num">${n}</b><span>sets</span></div><div><b class="num">${exs}</b><span>exercises</span></div><div><b class="num">${mins??'–'}</b><span>minutes</span></div></div><label class="mdate">Date<input type="date" id="mDate" value="${esc(draft.date)}" max="${today()}"></label><label class="mchk"><span>Energy drink</span><input type="checkbox" id="mEn"${draft.energy?' checked':''}><span class="ck" aria-hidden="true">${CHECK}</span></label><div class="mph"><span>Photos</span><div class="phs" id="mPh"></div></div><div class="mbtn"><button class="go" data-m="save">Save session</button><button data-m="back">Keep training</button><button class="bin" data-m="bin">Discard session</button></div></div></div>`;
  document.body.style.overflow='hidden';const box=r.firstElementChild;box.querySelector('.go').focus();
  const close=cb=>{modalClose=null;box.classList.add('out');setTimeout(()=>{r.innerHTML='';document.body.style.overflow='';if(cb)cb()},240)};modalClose=()=>close();
  box.querySelector('#mEn').addEventListener('change',e=>{draft.energy=e.target.checked;saveDraft()});
  const mph=box.querySelector('#mPh');photoStrip(mph,()=>draft.photos||[],ids=>{draft.photos=ids;saveDraft();renderDraftPhotos()});
  box.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;
    if(m==='save'){draft.date=box.querySelector('#mDate').value||draft.date;draft.energy=box.querySelector('#mEn').checked;close(finish)}
    if(m==='back')close();
    if(m==='bin'){if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Tap again to discard all sets';return}close(()=>{(draft.photos||[]).forEach(PH.del);slide(paneNow,-1,()=>{draft=newDraft(nextDay());saveDraft();stale=false;pendingDay=null;renderSession();window.scrollTo(0,0)});toast('Session discarded')})}});
}
/* 'kg moved' counts everything lifted: dumbbells are logged as one of the pair, and one-sided lifts as the reps for one side */
const liftX=e=>e.id==='gobsq'||e.id==='dbohext'?1:['bss','lunge','stepup'].includes(e.id)?4:isDb(e)||/\b(single|one)[ -](arm|leg)/i.test(e.name)?2:1;
function finish(){
  const n=doneCount();if(!n){toast('Tick at least one set first');return}
  const d=dayOf(draft.day),entries=[],prs=[];
  const max=[];draft.order.forEach(id=>{const x=draft.ex[id];if(x.max){const tries=x.sets.filter(q=>q.d).map(q=>({w:num(q.w)||0,ok:!!q.ok,at:q.at}));if(tries.length)max.push({id,name:info(id).name,tries});return}const sets=x.sets.filter(s=>s.d).map(s=>{const o={w:num(s.w)||0,r:num(s.r)||0};if(s.at)o.at=s.at;if(s.p)o.p=s.p;return o});if(sets.length)entries.push({id,name:info(id).name,sets})});
  /* a PR: a new top weight for at least the bottom of the rep range, or more reps in one set than ever at your top weight */
  entries.forEach(en=>{const h=hist(en.id),{lo}=info(en.id);if(!h.length)return;const mt=Math.max(...h.map(p=>p.top)),mr=Math.max(...h.flatMap(p=>p.sets.filter(t=>Math.abs((num(t.w)||0)-mt)<1e-9).map(t=>num(t.r)||0)));
    const nw=en.sets.filter(t=>t.w>mt+1e-9&&t.r>=lo).sort((a,b)=>b.w-a.w||b.r-a.r)[0],at=en.sets.filter(t=>Math.abs(t.w-mt)<1e-9).sort((a,b)=>b.r-a.r)[0];
    if(nw)prs.push({name:en.name,set:nw,what:'new top weight'});else if(at&&at.r>mr)prs.push({name:en.name,set:at,what:`${at.r} reps at this weight, up from ${mr}`})});
  max.forEach(m=>{const h=maxHist(m.id),best=Math.max(0,...m.tries.filter(t=>t.ok).map(t=>t.w)),old=h.length?Math.max(...h.map(q=>q.top)):0;if(old&&best>old)prs.push({name:m.name,set:{w:best,r:1},what:'new tested max'})});
  const now=Date.now();
  /* kept for later analysis, not shown anywhere: the order exercises were actually done in (by first ticked set),
     and the time of day (start, end, and each set's tick time in ms; tz = minutes behind UTC, as getTimezoneOffset gives) */
  const first=en=>Math.min(...en.sets.map(s=>s.at||Infinity)),done=entries.slice().sort((p,q)=>first(p)-first(q)).map(en=>en.id);
  const doc={_id:uid('s'),ts:now,date:draft.date,day:draft.day,dayName:d.name,mins:sessMins(),note:draft.note||'',energy:!!draft.energy,photos:(draft.photos||[]).slice(),entries,...(max.length?{max}:{}),
    done,start:draft.start||null,end:sessEnd(),tz:new Date().getTimezoneOffset()};
  sessions=sortS([doc,...sessions]);saveS();
  summary={...doc,prs,sets:n,vol:entries.reduce((a,en)=>a+liftX(info(en.id))*en.sets.reduce((b,s)=>b+s.w*s.r,0),0)};
  slide(paneNow,-1,()=>{stale=false;pendingDay=null;draft=newDraft(nextDay());saveDraft();renderSession();window.scrollTo(0,0)});
  showSaved(summary);summary=null;
}
function showSaved(s){
  const np=s.prs.length,r=$('#modalRoot');
  r.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="sT"><div class="mbox saved" style="--c:${COL[s.day]||'var(--teal)'}"><div class="sv-ic">${CHECK}</div><h2 id="sT">Session saved</h2><p class="sub" style="margin:0">${esc(dayOf(s.day).short)} · ${esc(dlabel(s.date))}</p>${(s.max||[]).map(m=>{const b=Math.max(0,...m.tries.filter(t=>t.ok).map(t=>t.w));return`<p class="mxs">${b?`${esc(m.name)} max: <b class="num">${esc(fmt(b))} kg</b>`:`${esc(m.name)}: no attempt made, still due`}</p>`}).join('')}<div class="sv-grid"><div><b class="num">${np}</b><span>PR${np===1?'':'s'}</span></div><div><b class="num">${s.sets}</b><span>sets</span></div><div><b class="num">${s.mins??'–'}</b><span>minutes</span></div><div><b class="num">${Math.round(s.vol).toLocaleString('en-GB')}</b><span>kg moved</span></div></div><div class="mbtn"><button class="go" data-m="done">Done</button></div></div></div>`;
  document.body.style.overflow='hidden';const m=r.firstElementChild;m.querySelector('.go').focus();
  const shut=()=>{modalClose=null;m.classList.add('out');setTimeout(()=>{r.innerHTML='';document.body.style.overflow=''},260)};modalClose=shut;m.addEventListener('click',e=>{if(e.target.closest('[data-m=done]'))shut()});
}

const reduced=()=>sideways()||matchMedia('(prefers-reduced-motion: reduce)').matches;
