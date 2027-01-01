/* The Calendar screen. */
function renderCal(dir){
  if(!calM){const t=new Date();calM=[t.getFullYear(),t.getMonth()]}
  const [y,m]=calM,first=new Date(y,m,1),days=new Date(y,m+1,0).getDate(),off=(first.getDay()+6)%7;
  $('#calT').textContent=first.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  const byD=sessByDay();
  let h=['M','T','W','T','F','S','S'].map(d=>`<span class="wd">${d}</span>`).join('');
  for(let i=0;i<off;i++)h+='<span class="cd out"></span>';
  for(let d=1;d<=days;d++){const k=y+'-'+pad2(m+1)+'-'+pad2(d),ss=byD[k]||[],t=k===today(),sel=selDay===k?' sel':'';
    if(ss.length){const s=ss[0],n=ss.reduce((a,x)=>a+nSets(x),0),mn=ss.reduce((a,x)=>a+(x.mins||0),0),lab=ss.map(x=>dayOf(x.day).id===x.day?dayOf(x.day).short:(x.dayName||x.day)).join('+');
      h+=`<button class="cd has${ss.length>1?' multi':''}${t?' today':''}${sel}" data-d="${k}" style="--c:${COL[s.day]||'var(--teal)'};--c2:${COL[(ss[1]||s).day]||'var(--teal)'}" aria-label="${esc(dlabel(k))}: ${esc(lab)}, ${n} sets${mn?`, ${mn} min`:''}"><span class="dt"><b class="dn">${d}</b>${mn?`<small>${mn} min</small>`:''}<small>${n} sets</small></span></button>`}
    else h+=`<button class="cd${t?' today':''}${sel}" data-e="${k}" aria-label="${esc(dlabel(k))}: no session"><span class="dt"><b class="dn">${d}</b></span></button>`}
  const c=$('#cal');slide(()=>c,dir,()=>{c.innerHTML=h},{clip:()=>c.parentElement.getBoundingClientRect()});
  renderCalFigs();
}
/* the session split bar counts every session ever logged (Joey, 31 Dec 2026). The three figures are for the month on screen; tapping one swaps
   just that one to all time and back (Joey, 1 Jan 2027) */
const figAll=[false,false,false];
/* longest run of days off between two dates, today counting only once it's over */
function longestBreak(ds){const n=ds.map(dnum).sort((a,b)=>a-b);let off=0;n.forEach((d,i)=>{if(i)off=Math.max(off,d-n[i-1]-1)});return off}
function calFigs(){
  const [y,m]=calM,pre=y+'-'+pad2(m+1)+'-',ms=sessions.filter(s=>s.date.startsWith(pre)),hrs=a=>Math.round(a.reduce((t,s)=>t+(s.mins||0),0)/6)/10,en=a=>Math.round(a.filter(s=>s.energy).length/a.length*100);
  /* in a month: not counting days before the first session ever, or days still to come */
  const first=sessions.length?sessions[sessions.length-1].date:null,days=new Set(ms.map(s=>s.date));let run=0,off=0;
  for(let i=1;i<=new Date(y,m+1,0).getDate();i++){const k=pre+pad2(i);if(!first||k<first||k>today())continue;if(days.has(k))run=0;else if(k<today())off=Math.max(off,++run)}
  const when=new Date(y,m,1).toLocaleDateString('en-GB',{month:'long'}),brk=b=>[b,`day${b===1?'':'s'}`];
  return[['Time trained',a=>[hrs(a),'hr']],['Longest break',(a,all)=>brk(all?longestBreak([...a.map(s=>s.date),today()]):off)],['With energy drink',a=>[en(a),'%']]].map(([l,f],i)=>{
    const all=figAll[i],a=all?sessions:ms,[v,u]=a.length?f(a,all):['–',''];return{l,v,u,when:all?'All time':when}})}
const figHTML=f=>`<b class="num">${f.v}<i>${f.u}</i></b><span>${f.l}</span><em>${f.when}</em>`;
function renderCalFigs(){
  const cnt=plan.days.map(d=>({d,n:sessions.filter(s=>s.day===d.id).length})),tot=cnt.reduce((a,c)=>a+c.n,0);
  const sp=$('#calSplit');if(sp.children.length!==cnt.length)sp.innerHTML=cnt.map(()=>'<i style="--w:0%"></i>').join('');
  void sp.offsetWidth;cnt.forEach((c,i)=>{const el=sp.children[i];el.style.setProperty('--c',COL[c.d.id]||'var(--mute)');el.style.setProperty('--w',(tot?c.n/tot*100:0)+'%')});
  sp.setAttribute('aria-label','Session split, all time: '+cnt.map(c=>`${c.n} ${c.d.short}`).join(', '));
  $('#calFigs').innerHTML=calFigs().map((f,i)=>`<button class="fig" data-f="${i}">${figHTML(f)}</button>`).join('')}
$('#calFigs').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;const i=+b.dataset.f;figAll[i]=!figAll[i];b.innerHTML=figHTML(calFigs()[i]);
  if(!reduced())[b.firstElementChild,b.lastElementChild].forEach(x=>x.animate([{transform:`translateY(${figAll[i]?10:-10}px)`,opacity:0},{transform:'none',opacity:1}],{duration:260,easing:EASE}))});
/* Workouts: one row per month, newest first. Tapping a month drops its sessions down and closes the one that was open */
let openMon=null;
function renderWorkouts(){
  const by={};sessions.forEach(s=>{(by[s.date.slice(0,7)]=by[s.date.slice(0,7)]||[]).push(s)});
  $('#woH').innerHTML=`Workouts<span>${sessions.length||''}</span>`;
  $('#woL').innerHTML=Object.keys(by).sort().reverse().map(k=>{const a=by[k],[y,m]=k.split('-').map(Number),o=k===openMon,mn=a.reduce((t,s)=>t+(s.mins||0),0);
    return`<div class="mon${o?' open':''}"><button class="hr mh" data-mon="${k}" aria-expanded="${o}"><span class="wt"><b>${new Date(y,m-1,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</b><small>${a.length} workout${a.length>1?'s':''}${mn?`, ${Math.round(mn/6)/10} hr`:''}</small></span><i class="chev" aria-hidden="true"></i></button>
<div class="gl"${o?'':' inert'}><div>${a.map(woRow).join('')}</div></div></div>`}).join('')||'<p class="sub">No workouts yet.</p>'}
const woRow=s=>{const d=plan.days.find(x=>x.id===s.day),a=ago(s.date);return`<button class="hr" data-d="${s.date}" style="--c:${COL[s.day]||'var(--teal)'}"><span class="bi">${ICON[s.day]||ICON.def}</span><span class="wt"><b>${esc(d?d.short:(s.dayName||s.day))}</b><small>${nSets(s)} sets${s.mins?`, ${esc(s.mins)} min`:''}</small></span><span class="ld">${a===0?'Today':a===1?'Yesterday':esc(dlabel(s.date).replace(/ \w+$/,''))}</span><i class="chev" aria-hidden="true"></i></button>`};
$('#woL').addEventListener('click',e=>{const b=e.target.closest('[data-mon]');if(!b)return;openMon=openMon===b.dataset.mon?null:b.dataset.mon;
  $('#woL').querySelectorAll('.mon').forEach(x=>{const h=x.firstElementChild,o=h.dataset.mon===openMon;x.classList.toggle('open',o);h.setAttribute('aria-expanded',o);x.lastElementChild.inert=!o});
  /* a longer month closing above would carry the tapped one off the screen, so the page follows it */
  const y=b.getBoundingClientRect().top,t0=performance.now(),f=()=>{const d=b.getBoundingClientRect().top-y;if(d<-1)scrollBy(0,d);if(performance.now()-t0<400)requestAnimationFrame(f)};requestAnimationFrame(f)});
const nSets=s=>s.entries.reduce((a,e)=>a+e.sets.length,0)+(s.max||[]).reduce((a,m)=>a+m.tries.length,0);
function sessByDay(){const byD={};sessions.forEach(s=>{(byD[s.date]=byD[s.date]||[]).push(s)});return byD}
function setSel(k){selDay=k;$('#cal').querySelectorAll('.cd.sel').forEach(x=>x.classList.remove('sel'));if(k){const c=$('#cal').querySelector(`[data-d="${k}"],[data-e="${k}"]`);if(c)c.classList.add('sel')}}
const BACK='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
function dayBody(k){
  const ss=sessByDay()[k]||[];
  return ss.map(s=>{const n=nSets(s),d=plan.days.find(x=>x.id===s.day),c=COL[s.day]||'var(--teal)';return`<div class="dd" style="--c:${c}"><h4><span class="ico" style="--c:${c}">${ICON[s.day]||ICON.def}</span>${esc(d?d.short:(s.dayName||s.day))}</h4><p class="sub" style="margin:0">${n} sets${s.mins?`, ${esc(s.mins)} min`:''}</p><label class="mchk"><span>Energy drink</span><input type="checkbox" data-en="${esc(s._id)}"${s.energy?' checked':''}><span class="ck" aria-hidden="true">${CHECK}</span></label><ul>${(s.max||[]).map(m=>`<li><b>${esc(m.name)} max test</b> <span class="num">${triesTxt(m.tries)}</span></li>`).join('')}${s.entries.map(e=>`<li><b>${esc(e.name)}</b> <span class="num">${e.sets.map(t=>esc(fmt(num(t.w)))+'×'+esc(t.r)).join(' ')}</span></li>`).join('')}</ul>${s.note?`<p class="sub">${esc(s.note)}</p>`:''}<div class="phs" data-sp="${esc(s._id)}"></div><button class="btn del" data-del="${esc(s._id)}">Delete session</button></div>`}).join('');
}
function openDay(k){
  const r=$('#modalRoot');
  r.innerHTML=`<div class="modal dm" role="dialog" aria-modal="true" aria-labelledby="dT"><div class="mbox dbox"><div class="dtop"><button class="bk" data-back aria-label="Back">${BACK}</button><h2 id="dT"></h2></div><div class="dpg"></div></div></div>`;
  document.body.style.overflow='hidden';const md=r.firstElementChild,box=md.firstElementChild,pg=box.querySelector('.dpg');
  const put=(el,k)=>{el.innerHTML=dayBody(k);
    el.querySelectorAll('[data-sp]').forEach(x=>{const s=sessions.find(q=>q._id===x.dataset.sp);if(s)photoStrip(x,()=>s.photos||[],ids=>{s.photos=ids;saveS()})})};
  const fill=()=>{setTitle($('#dT'),dlabel(k));put(pg,k)};
  fill();
  box.querySelector('[data-back]').focus({preventScroll:true});
  const shut=()=>{if(modalClose!==shut)return;modalClose=null;md.classList.add('out');
    setTimeout(()=>{if(r.firstElementChild===md){r.innerHTML='';document.body.style.overflow=''}},250)};
  modalClose=shut;
  /* move to the previous / next day with a session; the calendar behind follows */
  const days=()=>[...new Set(sessions.map(s=>s.date))].sort();
  const goTo=nk=>{k=nk;const [y,m]=dparts(k);if(calM[0]!==y||calM[1]!==m-1){calM=[y,m-1];renderCal()}setSel(k);setTitle($('#dT'),dlabel(k))};
  let sw=null;
  box.addEventListener('touchstart',e=>{slideEnd();if(e.touches.length!==1||e.target.closest('.phs,input')){sw=null;return}const t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now(),dir:0,dx:0}},{passive:true});
  box.addEventListener('touchmove',e=>{if(!sw)return;const t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;
    if(!sw.dir){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3){const ds=days(),i=ds.indexOf(k);sw.dir=dx<0?1:-1;sw.nb=ds[i+sw.dir];sw.card=dragCard(pg,sw.dir,g=>{if(sw.nb)put(g,sw.nb)},below(box.querySelector('.dtop'),box))}else if(Math.abs(dy)>10){sw=null;return}else return}
    e.preventDefault();sw.dx=sw.nb&&dx*sw.dir<0?dx:dx*.2;sw.card.move(sw.dx)},{passive:false});
  const end=()=>{if(!sw||!sw.dir){sw=null;return}const s2=sw;sw=null;const v=Math.abs(s2.dx)/Math.max(1,Date.now()-s2.t),go=s2.nb&&s2.dx*s2.dir<0&&(Math.abs(s2.dx)>box.clientWidth*.28||(v>.45&&Math.abs(s2.dx)>40));
    if(go){navDir=s2.dir;goTo(s2.nb);navDir=0}s2.card.done(go,()=>{fill();box.scrollTop=0})};
  box.addEventListener('touchend',end,{passive:true});box.addEventListener('touchcancel',end,{passive:true});
  md.addEventListener('click',e=>{
    if(e.target.closest('[data-back]')){shut();return}
    const del=e.target.closest('[data-del]');
    if(del){if(!del.classList.contains('arm')){del.classList.add('arm');del.textContent='Tap again to delete';setTimeout(()=>{if(del.isConnected){del.classList.remove('arm');del.textContent='Delete session'}},4000);return}
      const gone=sessions.find(s=>s._id===del.dataset.del);(gone&&gone.photos||[]).forEach(PH.del);
      tomb.add(del.dataset.del);saveTomb();sessions=sessions.filter(s=>s._id!==del.dataset.del);saveS();toast('Session deleted');
      if(!(sessByDay()[k]||[]).length){selDay=null;shut();setTimeout(renderCalendar,260)}else{fill();renderCalendar();setSel(k)}}
  });
  md.addEventListener('change',e=>{const i=e.target.closest('[data-en]');if(!i)return;const s=sessions.find(x=>x._id===i.dataset.en);if(s){s.energy=i.checked;saveS()}});
}
function calStep(d){calM=d<0?(calM[1]?[calM[0],calM[1]-1]:[calM[0]-1,11]):(calM[1]<11?[calM[0],calM[1]+1]:[calM[0]+1,0]);selDay=null;renderCal(d)}
$('#calP').addEventListener('click',e=>{again(e.currentTarget,'tap');setTimeout(()=>$('#calP').classList.remove('tap'),160);calStep(-1)});
$('#calN').addEventListener('click',e=>{again(e.currentTarget,'tap');setTimeout(()=>$('#calN').classList.remove('tap'),160);calStep(1)});
$('#v-calendar').addEventListener('click',e=>{
  const c=e.target.closest('#cal .cd[data-d],#cal .cd[data-e],#woL [data-d]');
  if(c){if(c.matches('.cd'))again(c,'tap');const k=c.dataset.d||c.dataset.e;
    if(c.dataset.d){setSel(k);openDay(k)}else setSel(selDay===k?null:k);return}
  if(selDay&&!e.target.closest('.calh'))setSel(null);
});
