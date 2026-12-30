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
      h+=`<button class="cd has${ss.length>1?' multi':''}${t?' today':''}${sel}" data-d="${k}" style="--c:${COL[s.day]||'var(--teal)'};--c2:${COL[(ss[1]||s).day]||'var(--teal)'}" aria-label="${esc(dlabel(k))}: ${esc(lab)}, ${n} sets"><span class="r1"><span class="dn">${d}</span><b>${esc(lab)}</b></span><span class="ex">${n} sets</span>${mn?`<span class="ex">${mn} min</span>`:''}</button>`}
    else h+=`<button class="cd${t?' today':''}${sel}" data-e="${k}" aria-label="${esc(dlabel(k))}: no session"><span class="dn">${d}</span></button>`}
  const c=$('#cal');c.innerHTML=h;c.classList.remove('in-l','in-r');if(dir)again(c,dir>0?'in-l':'in-r');
  renderCalFigs();
}
/* the session split bar and the three cards under the calendar, for the month on screen */
function renderCalFigs(){
  const [y,m]=calM,pre=y+'-'+pad2(m+1)+'-',ms=sessions.filter(s=>s.date.startsWith(pre)),n=ms.length,days=new Set(ms.map(s=>s.date));
  const cnt=plan.days.map(d=>({d,n:ms.filter(s=>s.day===d.id).length})),tot=cnt.reduce((a,c)=>a+c.n,0),mins=ms.reduce((a,s)=>a+(s.mins||0),0),hrs=Math.round(mins/6)/10;
  /* longest run of days off inside the month, not counting days before the first session ever or days still to come (today counts once it's over) */
  const first=sessions.length?sessions[sessions.length-1].date:null;let run=0,off=0;
  for(let i=1;i<=new Date(y,m+1,0).getDate();i++){const k=pre+pad2(i);if(!first||k<first||k>today())continue;if(days.has(k))run=0;else if(k<today())off=Math.max(off,++run)}
  const en=ms.filter(s=>s.energy).length;
  const sp=$('#calSplit');if(sp.children.length!==cnt.length)sp.innerHTML=cnt.map(()=>'<i style="--w:0%"></i>').join('');
  void sp.offsetWidth;cnt.forEach((c,i)=>{const el=sp.children[i];el.style.setProperty('--c',COL[c.d.id]||'var(--mute)');el.style.setProperty('--w',(tot?c.n/tot*100:0)+'%')});
  sp.setAttribute('aria-label','Session split: '+cnt.map(c=>`${c.n} ${c.d.short}`).join(', '));
  const when=today().startsWith(pre)?'this month':'in '+new Date(y,m,1).toLocaleDateString('en-GB',{month:'long'});
  $('#calFigs').innerHTML=[[n?hrs:'–',`hour${hrs===1?'':'s'} trained ${when}`],[n?off:'–','most days off in a row'],[n?Math.round(en/n*100)+'%':'–','of sessions with an energy drink']].map(([v,l])=>`<div class="fig"><b class="num">${v}</b><span>${l}</span></div>`).join('')}
const nSets=s=>s.entries.reduce((a,e)=>a+e.sets.length,0)+(s.max||[]).reduce((a,m)=>a+m.tries.length,0);
function sessByDay(){const byD={};sessions.forEach(s=>{(byD[s.date]=byD[s.date]||[]).push(s)});return byD}
function setSel(k){selDay=k;$('#cal').querySelectorAll('.cd.sel').forEach(x=>x.classList.remove('sel'));if(k){const c=$('#cal').querySelector(`[data-d="${k}"],[data-e="${k}"]`);if(c)c.classList.add('sel')}}
const BACK='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
function dayBody(k){
  const ss=sessByDay()[k]||[];
  return ss.map(s=>{const n=nSets(s),d=plan.days.find(x=>x.id===s.day),c=COL[s.day]||'var(--teal)';return`<div class="dd" style="--c:${c}"><h4><span class="ico" style="--c:${c}">${ICON[s.day]||ICON.def}</span>${esc(d?d.short:(s.dayName||s.day))}</h4><p class="sub" style="margin:0">${n} sets${s.mins?`, ${esc(s.mins)} min`:''}</p><label class="mchk"><span>Energy drink</span><input type="checkbox" data-en="${esc(s._id)}"${s.energy?' checked':''}><span class="ck" aria-hidden="true">${CHECK}</span></label><ul>${(s.max||[]).map(m=>`<li><b>${esc(m.name)} max test</b> <span class="num">${triesTxt(m.tries)}</span></li>`).join('')}${s.entries.map(e=>`<li><b>${esc(e.name)}</b> <span class="num">${e.sets.map(t=>esc(fmt(num(t.w)))+'×'+esc(t.r)).join(' ')}</span></li>`).join('')}</ul>${s.note?`<p class="sub">${esc(s.note)}</p>`:''}<div class="phs" data-sp="${esc(s._id)}"></div><button class="btn del" data-del="${esc(s._id)}">Delete session</button></div>`}).join('');
}
function openDay(k,cell){
  const r=$('#modalRoot');
  r.innerHTML=`<div class="modal dm" role="dialog" aria-modal="true" aria-labelledby="dT"><div class="mbox dbox"><div class="dtop"><button class="bk" data-back aria-label="Back">${BACK}</button><h2 id="dT"></h2></div><div class="dpg"></div></div></div>`;
  document.body.style.overflow='hidden';const md=r.firstElementChild,box=md.firstElementChild,pg=box.querySelector('.dpg');
  const fill=()=>{$('#dT').textContent=dlabel(k);pg.innerHTML=dayBody(k);
    pg.querySelectorAll('[data-sp]').forEach(el=>{const s=sessions.find(x=>x._id===el.dataset.sp);if(s)photoStrip(el,()=>s.photos||[],ids=>{s.photos=ids;saveS()})})};
  fill();
  const from=()=>{if(!cell||!cell.isConnected||reduced())return null;const a=cell.getBoundingClientRect(),b=box.getBoundingClientRect();return[`translate(${a.left+a.width/2-(b.left+b.width/2)}px,${a.top+a.height/2-(b.top+b.height/2)}px) scale(${Math.max(.08,a.width/b.width)},${Math.max(.08,a.height/b.height)})`]};
  const f=from();
  if(f)box.animate([{transform:f[0],opacity:.3,borderRadius:'40px'},{transform:'none',opacity:1,borderRadius:'22px'}],{duration:380,easing:'cubic-bezier(.3,.8,.25,1)'});
  else box.animate([{transform:'scale(.92)',opacity:0},{transform:'none',opacity:1}],{duration:280,easing:'ease'});
  box.querySelector('[data-back]').focus({preventScroll:true});
  const shut=()=>{if(modalClose!==shut)return;modalClose=null;md.classList.add('out');const g=from();
    if(g)box.animate([{transform:'none',opacity:1},{transform:g[0],opacity:0}],{duration:260,easing:'cubic-bezier(.5,0,.75,0)',fill:'forwards'});
    setTimeout(()=>{if(r.firstElementChild===md){r.innerHTML='';document.body.style.overflow=''}},250)};
  modalClose=shut;
  /* move to the previous / next day with a session; the calendar behind follows */
  const days=()=>[...new Set(sessions.map(s=>s.date))].sort();
  const goTo=nk=>{k=nk;const [y,m]=dparts(k);if(calM[0]!==y||calM[1]!==m-1){calM=[y,m-1];renderCal()}setSel(k);cell=$('#cal').querySelector(`[data-d="${k}"]`);fill();box.scrollTop=0};
  let sw=null;const T='transform .26s cubic-bezier(.3,.8,.25,1),opacity .26s';
  box.addEventListener('touchstart',e=>{if(e.touches.length!==1||e.target.closest('.phs,input')){sw=null;return}const t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now(),dir:0,dx:0}},{passive:true});
  box.addEventListener('touchmove',e=>{if(!sw)return;const t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;
    if(!sw.dir){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3)sw.dir=1;else if(Math.abs(dy)>10){sw=null;return}else return}
    e.preventDefault();const ds=days(),i=ds.indexOf(k),nb=dx<0?ds[i+1]:ds[i-1];sw.dx=nb?dx:dx*.25;pg.style.transition='none';pg.style.transform=`translateX(${sw.dx}px)`;pg.style.opacity=String(1-Math.min(.5,Math.abs(sw.dx)/box.clientWidth))},{passive:false});
  const end=()=>{if(!sw||!sw.dir){sw=null;return}const s2=sw;sw=null;const W=box.clientWidth,ds=days(),i=ds.indexOf(k),nb=s2.dx<0?ds[i+1]:ds[i-1],v=Math.abs(s2.dx)/Math.max(1,Date.now()-s2.t);
    pg.style.transition=T;
    if(nb&&(Math.abs(s2.dx)>W*.28||(v>.45&&Math.abs(s2.dx)>40))){const out=s2.dx<0?-W:W;pg.style.transform=`translateX(${out}px)`;pg.style.opacity='0';
      setTimeout(()=>{goTo(nb);pg.style.transition='none';pg.style.transform=`translateX(${-out*.6}px)`;void pg.offsetWidth;pg.style.transition=T;pg.style.transform='';pg.style.opacity=''},200)}
    else{pg.style.transform='';pg.style.opacity=''}};
  box.addEventListener('touchend',end,{passive:true});box.addEventListener('touchcancel',end,{passive:true});
  md.addEventListener('click',e=>{
    if(e.target.closest('[data-back]')){shut();return}
    const del=e.target.closest('[data-del]');
    if(del){if(!del.classList.contains('arm')){del.classList.add('arm');del.textContent='Tap again to delete';setTimeout(()=>{if(del.isConnected){del.classList.remove('arm');del.textContent='Delete session'}},4000);return}
      const gone=sessions.find(s=>s._id===del.dataset.del);(gone&&gone.photos||[]).forEach(PH.del);
      tomb.add(del.dataset.del);saveTomb();sessions=sessions.filter(s=>s._id!==del.dataset.del);saveS();toast('Session deleted');
      if(!(sessByDay()[k]||[]).length){cell=null;selDay=null;shut();setTimeout(renderCalendar,260)}else{fill();renderCalendar();setSel(k)}}
  });
  md.addEventListener('change',e=>{const i=e.target.closest('[data-en]');if(!i)return;const s=sessions.find(x=>x._id===i.dataset.en);if(s){s.energy=i.checked;saveS()}});
}
function calStep(d){calM=d<0?(calM[1]?[calM[0],calM[1]-1]:[calM[0]-1,11]):(calM[1]<11?[calM[0],calM[1]+1]:[calM[0]+1,0]);selDay=null;renderCal(d)}
$('#calP').addEventListener('click',e=>{again(e.currentTarget,'tap');setTimeout(()=>$('#calP').classList.remove('tap'),160);calStep(-1)});
$('#calN').addEventListener('click',e=>{again(e.currentTarget,'tap');setTimeout(()=>$('#calN').classList.remove('tap'),160);calStep(1)});
$('#v-calendar').addEventListener('click',e=>{
  const c=e.target.closest('#cal .cd[data-d],#cal .cd[data-e]');
  if(c){again(c,'tap');const k=c.dataset.d||c.dataset.e;
    if(c.dataset.d){setSel(k);openDay(k,c)}else setSel(selDay===k?null:k);return}
  if(selDay&&!e.target.closest('.calh'))setSel(null);
});
