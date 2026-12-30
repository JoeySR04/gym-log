/* The Progression screen. */
/* ---------- progress view ---------- */
function renderFigs(){
  const d7=sessions.filter(s=>ago(s.date)<7).length,d28=sessions.filter(s=>ago(s.date)<28).length;
  const ms=sessions.slice(0,10).map(s=>s.mins).filter(m=>m>0),avg=ms.length?Math.round(ms.reduce((a,b)=>a+b,0)/ms.length):null;
  const stl=allIds().filter(id=>{const h=hist(id);return isStalled(h)&&!learning(id,h)}).length;
  $('#figs').innerHTML=[[d7,`session${d7===1?'':'s'} in the last week`],[String(Math.round(d28/4*10)/10),'avg/week last month'],[avg??'–','min avg session'],[stl,`stalled lift${stl===1?'':'s'}`]].map(([v,l])=>`<div class="fig"><b class="num">${v}</b><span>${l}</span></div>`).join('');
}
function renderCalendar(){renderCal();setTimeout(sizeHome)}
const allIds=()=>[...new Set([...plan.days.flatMap(d=>d.ex.map(e=>e.id)),...sessions.flatMap(s=>s.entries.map(e=>e.id))])];
/* periods for the muscle table: 4 weeks, 12 weeks, all time (0) */
const PERS=[4,12,0],perW=w=>w||1e5,perTxt=w=>w?`last ${w} weeks`:'all time',perHead=w=>w?`Last ${w} weeks`:'All time';
function groupData(ids){const by={};ids.forEach(id=>{const m=muscleOf(id);(by[m]=by[m]||[]).push(id)});return by}
function grpInfo(m,list,w=weeks){const ch=list.map(id=>exChange(id,perW(w))).filter(c=>c!==null),avg=ch.length?ch.reduce((a,b)=>a+b,0)/ch.length:null;const lr=avg===null&&list.some(id=>learning(id,hist(id)));return{ch,avg,lr,st:lr?['learn','Learning']:cstat(avg),name:m==='other'?'Other':MUS[m][0],col:m==='other'?'var(--teal)':mcol(m)}}
/* muscle bars run from -20% to +20% over 4 weeks and -40% to +40% over 12; anything past that fills its side, and the number beside it still
   says how much. All time has no fixed range: the biggest change fills its side and the rest are drawn against it. */
const BARMAX={4:.2,12:.4};let lastIds=[];
function renderMuscles(){
  lastIds=allIds();const by=groupData(lastIds),groups=[...MORDER,'other'].filter(m=>by[m]);
  $('#mTrack').innerHTML=PERS.map(w=>{const rows=groups.map(m=>({m,list:by[m],g:grpInfo(m,by[m],w)})),mx=BARMAX[w]||Math.max(.05,...rows.map(r=>Math.abs(r.g.avg||0)));
    return`<div class="mpg">${rows.map(({m,list,g})=>{const v=g.avg,n=list.filter(id=>hist(id).filter(p=>ago(p.date)<perW(w)*7).length).length;
      return`<button class="mr" data-g="${m}" style="--c:${g.col}"><span class="mn">${g.name}<small>${list.length} lift${list.length>1?'s':''}</small></span><span class="mb">${v!==null&&Math.abs(v)>=.0005?`<i class="${v>0?'pos':'neg'}" style="--w:${(Math.min(1,Math.abs(v)/mx)*50).toFixed(1)}%"></i>`:''}</span>${v===null?`<span class="mv na">${g.lr?'Learning':n?'1 session':'No data'}</span>`:`<span class="mv ${v>.0005?'up':v<-.0005?'down':''}">${pct(v)}</span>`}</button>`}).join('')}</div>`}).join('');
  renderMax();renderFigs();setPer(false);setTimeout(sizeHome);
}
/* true one-rep maxes: tested weight on the right, the estimate and the next test date under the name */
const maxWhen=id=>{const d=maxDue(id);return d>today()?`${maxHist(id).length?'next':'first'} test from ${dshort(d)}`:maxReady(id)?`test due${maxDay(id)?` on ${maxDay(id).short} day`:''}`:`test due after ${2-hist(id).length} more normal session${hist(id).length===1?'':'s'}`};
const maxChg=h=>h.length<2?null:h[h.length-1].top-h[h.length-2].top,kgChg=c=>(c>0?'+':c<0?'−':'')+fmt(Math.abs(c))+' kg',cap=t=>t[0].toUpperCase()+t.slice(1);
const MXS={squat:'Squat',bbbench:'Bench',deadlift:'Deadlift'};
function renderMax(){$('#mxRows').innerHTML=MAXL.map(l=>{const h=maxHist(l.id),L=h[h.length-1],c=maxChg(h),est=estMax(l.id),d=maxDue(l.id);
  return`<button class="mxk" data-mx="${l.id}" style="--c:${mcol(muscleOf(l.id))}"><span>${MXS[l.id]} max</span><b class="num">${L?`${esc(fmt(L.top))}<i>kg</i>`:'–'}</b>${L?c===null?`<small>Tested ${esc(dshort(L.date))}</small>`:`<small class="${c>0?'up':c<0?'down':''}">${c?kgChg(c):'No change'}</small>`:`<small>${est?`Estimate ${Math.round(est)} kg`:'Not tested'}</small>`}${L&&est>L.top+.5?`<small>Now about ${Math.round(est)} kg</small>`:`<small>${d>today()?`${L?'Next':'First'} test ${esc(dshort(d))}`:maxReady(l.id)?'Test due':'Needs practice'}</small>`}</button>`}).join('')}
function openMax(id,from){const l=maxOf(id),h=maxHist(id),L=h[h.length-1],c=maxChg(h),est=estMax(id),o=takeover(from),col=mcol(muscleOf(id)),w=maxWhen(id);o.box.style.setProperty('--c',col);$('#dT').textContent=l.name+' max';
  o.pg.innerHTML=`<div class="mini" style="--c:${col}"><div><b class="num">${L?esc(fmt(L.top))+' kg':'–'}</b><span>tested max</span></div><div><b class="num">${L&&!(est>L.top+.5)?esc(dshort(maxDue(id))):est?Math.round(est)+' kg':'–'}</b><span>${L&&!(est>L.top+.5)?'next test':'estimate'}</span></div><div><b class="num">${c===null?'–':kgChg(c)}</b><span>since last test</span></div></div>
<div class="chart" style="--c:${col}"><svg role="img" aria-label="Tested max over time"></svg></div><p class="sub">${cap(w)}. The app offers it when you open that session, and it stays due until you’ve done it. Estimates come from your normal sets, so a tested max always replaces a lower one.</p>
<ul class="hl2">${h.slice().reverse().map(t=>`<li><span>${esc(dlabel(t.date))}</span><span class="num">${triesTxt(t.tries)}</span></li>`).join('')||'<li>Not tested yet.</li>'}</ul>`;
  o.open();requestAnimationFrame(()=>drawChart(o.pg.querySelector('svg'),h.map(t=>({date:t.date,top:t.top,mx:true,sets:[{w:t.top,r:1}]}))))}
$('#v-muscles').addEventListener('click',e=>{const b=e.target.closest('[data-info]');if(!b)return;const p=$('#'+b.dataset.info),on=!p.classList.contains('open');p.classList.toggle('open',on);p.inert=!on;setTimeout(sizeHome,320);b.setAttribute('aria-expanded',on)});
$('#mxRows').addEventListener('click',e=>{const b=e.target.closest('[data-mx]');if(b)openMax(b.dataset.mx,b)});
function setPer(anim){const k=Math.max(0,PERS.indexOf(weeks)),tr=$('#mTrack');
  if(!anim)tr.style.transition='none';tr.style.transform=`translateX(${-k*100}%)`;$('#mPer').textContent=weeks?`Last ${weeks} weeks`:'All time';
  [...$('#mDots').children].forEach((d,i)=>d.classList.toggle('on',i===k));
  if(!anim)requestAnimationFrame(()=>{tr.style.transition=''})}
function stepPer(d){const k=PERS.indexOf(weeks),n=Math.max(0,Math.min(PERS.length-1,k+d));weeks=PERS[n];LS.set('gl2.weeks',weeks);setPer(true)}
/* swipe the card to change period; the next table follows the finger */
{let sw=null;const vp=$('#mvp'),tr=$('#mTrack');
 vp.addEventListener('touchstart',e=>{if(e.touches.length!==1){sw=null;return}const t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now(),dir:0,dx:0}},{passive:true});
 vp.addEventListener('touchmove',e=>{if(!sw)return;const t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;
   if(!sw.dir){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3)sw.dir=1;else if(Math.abs(dy)>10){sw=null;return}else return}
   e.preventDefault();const k=PERS.indexOf(weeks),edge=(dx>0&&k===0)||(dx<0&&k===PERS.length-1);sw.dx=edge?dx*.25:dx;tr.style.transition='none';tr.style.transform=`translateX(calc(${-k*100}% + ${sw.dx}px))`},{passive:false});
 const end=()=>{if(!sw)return;const s2=sw;sw=null;tr.style.transition='';if(!s2.dir)return;const W=vp.clientWidth,v=Math.abs(s2.dx)/Math.max(1,Date.now()-s2.t);
   if(Math.abs(s2.dx)>W*.25||(v>.45&&Math.abs(s2.dx)>40))stepPer(s2.dx<0?1:-1);else setPer(true)};
 vp.addEventListener('touchend',end,{passive:true});vp.addEventListener('touchcancel',end,{passive:true});
 /* mouse / trackpad users: the dots step through the periods too */
 $('#mDots').parentElement.addEventListener('click',e=>{if(e.target.closest('.ib'))return;const k=PERS.indexOf(weeks);weeks=PERS[(k+1)%PERS.length];LS.set('gl2.weeks',weeks);setPer(true)});}
const exRow=(id,k)=>{const h=hist(id),L=h[h.length-1],c=exChange(id,perW(weeks)),s=exStat(id,h,c);return`<button class="exr" style="--k:${k}" data-ex="${esc(id)}"><span class="en">${esc(info(id).name)}<small>${L?`Last: ${esc(setTxt(L,L.best))} · ${esc(dshort(L.date))}`:'Not logged yet'}</small></span>${L?`<span class="badge ${s[0]}">${s[1]}</span>`:''}<span class="chg">${learning(id,h)?`${h.length}/${LEARN}`:pct(c)}</span><span class="chev">▶</span></button>`};
function exHTML(id){
  const e=info(id),h=hist(id),L=h[h.length-1],c=exChange(id,perW(weeks)),s=exStat(id,h,c),bw=L&&L.bw,noW=L&&bwOnly(L.sets),lr=learning(id,h),
    best=!h.length?null:bw?Math.max(...h.flatMap(p=>p.sets.map(t=>num(t.r)||0))):Math.round(Math.max(...h.map(p=>p.e1))),tm=Math.max(0,...maxHist(id).map(t=>t.top)),real=tm>0&&tm>=(best||0);
  return`<p class="sub" style="margin:0 0 10px"><span class="mtag" style="--mc:${mcol(e.m)}">${esc((MUS[e.m]||['Other'])[0])}</span>${h.length?`<span class="badge ${s[0]}">${s[1]}</span>`:''}</p>
<div class="mini" style="--c:${mcol(e.m)}"><div><b class="num">${L?noW?esc(L.best.r):esc(fmt(num(L.best.w)))+'×'+esc(L.best.r):'–'}</b><span>last best set${noW?' (reps)':''}</span></div><div><b class="num">${real?esc(fmt(tm)):best??'–'}${real||best&&!bw?' kg':''}</b><span>${real?'best tested max':bw?'most reps in a set':'best est. max'}</span></div><div><b class="num">${lr?`${h.length}/${LEARN}`:pct(c)}</b><span>${lr?'learning sessions':perTxt(weeks)}</span></div></div>
<div class="chart" style="--c:${mcol(e.m)}"><svg role="img" aria-label="${noW?'Average reps per set':'Top working weight'} over time"></svg></div>
<p class="sub">${noW?'Average reps per set each session. The percentage compares the first and latest session in the period.':bw?'Added weight each session. More weight counts as progress once a set reaches '+e.lo+' reps; after that, average reps per set.':`Top working weight each session. A heavier weight counts as progress once a set reaches ${e.lo} reps; at the same weight, it’s your average reps per set. Est. max is only a guide and isn’t used for the percentage.`}</p>
<label class="mchk lrn"><span>Learning period<small>For lifts that are new to you. Progress is measured from your ${LEARN}th session, not your first.</small></span><input type="checkbox" data-learn="${esc(id)}"${learns(id)?' checked':''}><span class="ck" aria-hidden="true">${CHECK}</span></label>
<ul class="hl2">${h.slice().reverse().map(p=>`<li><span>${esc(dlabel(p.date))}</span><span class="num">${p.sets.map(t=>noW&&bwOnly(p.sets)?esc(t.r):esc(fmt(num(t.w)))+'×'+esc(t.r)).join(noW&&bwOnly(p.sets)?', ':' ')}${noW&&bwOnly(p.sets)?' reps':''}</span></li>`).join('')||'<li>Not logged yet.</li>'}</ul>`;
}
/* a bubble that takes over the screen, growing out of the element that was tapped; only its back button closes it */
function takeover(fromEl){
  const r=$('#modalRoot');
  r.innerHTML=`<div class="modal dm" role="dialog" aria-modal="true" aria-labelledby="dT"><div class="mbox dbox"><div class="dtop"><button class="bk" data-back aria-label="Back">${BACK}</button><h2 id="dT"></h2></div><div class="dpg"></div></div></div>`;
  document.body.style.overflow='hidden';const md=r.firstElementChild,box=md.firstElementChild,o={md,box,pg:box.querySelector('.dpg'),from:fromEl,onBack:null};
  const rect=()=>{const c=o.from;if(!c||!c.isConnected||reduced())return null;const a=c.getBoundingClientRect(),b=box.getBoundingClientRect();return`translate(${a.left+a.width/2-(b.left+b.width/2)}px,${a.top+a.height/2-(b.top+b.height/2)}px) scale(${Math.max(.08,a.width/b.width)},${Math.max(.08,a.height/b.height)})`};
  o.open=()=>{const f=rect();if(f)box.animate([{transform:f,opacity:.3,borderRadius:'40px'},{transform:'none',opacity:1,borderRadius:'22px'}],{duration:380,easing:'cubic-bezier(.3,.8,.25,1)'});else box.animate([{transform:'scale(.92)',opacity:0},{transform:'none',opacity:1}],{duration:280,easing:'ease'});box.querySelector('[data-back]').focus({preventScroll:true})};
  let gone=false;o.shut=()=>{if(gone)return;gone=true;modalClose=null;md.classList.add('out');const g=rect();if(g)box.animate([{transform:'none',opacity:1},{transform:g,opacity:0}],{duration:260,easing:'cubic-bezier(.5,0,.75,0)',fill:'forwards'});setTimeout(()=>{if(r.firstElementChild===md){r.innerHTML='';document.body.style.overflow=''}},250)};
  const mc=()=>{if(o.onBack&&o.onBack())return;o.shut()};modalClose=mc;
  md.addEventListener('click',e=>{if(e.target.closest('[data-back]'))mc()});
  return o;
}
function openGroupPop(m,fromEl){
  const list=groupData(lastIds)[m]||[],g=grpInfo(m,list),o=takeover(fromEl);o.box.style.setProperty('--c',g.col);
  const page=(html,dir)=>{o.pg.innerHTML=html;if(dir){o.pg.classList.remove('v-l','v-r');again(o.pg,dir>0?'v-l':'v-r')}o.box.scrollTop=0};
  const showList=dir=>{$('#dT').textContent=g.name;o.onBack=null;page(`<div class="gsum"><span class="vb2"></span><span class="badge ${g.st[0]}">${g.st[1]}</span><span class="chg">${pct(g.avg)}</span><span class="sub">average change, ${perTxt(weeks)}</span></div><div class="glist">${list.map(exRow).join('')}</div><p class="sub">Change between your first and latest session of each lift in the period. Heavier weight counts first, then average reps per set.</p>`,dir)};
  const showEx=(id,still)=>{const h=hist(id);$('#dT').textContent=info(id).name;o.onBack=()=>{showList(-1);return true};page(exHTML(id),still?0:1);requestAnimationFrame(()=>drawChart(o.pg.querySelector('svg'),h))};
  showList();o.open();
  o.pg.addEventListener('click',e=>{const x=e.target.closest('[data-ex]');if(x)showEx(x.dataset.ex)});
  o.pg.addEventListener('change',e=>{const id=e.target.dataset.learn;if(!id)return;learn[id]=e.target.checked;LS.set('gl2.learn',learn);markDirty();
    const y=o.box.scrollTop;Object.assign(g,grpInfo(m,list));showEx(id,true);o.box.scrollTop=y;renderMuscles()});
}
$('#mTrack').addEventListener('click',e=>{const g=e.target.closest('[data-g]');if(g)openGroupPop(g.dataset.g,g)});

function drawChart(s,h){
  const W=s.clientWidth,H=s.clientHeight;if(!W||!H)return;
  if(h.length&&h.every(p=>bwOnly(p.sets)))h=h.map(p=>({...p,top:p.avg,rp:true}));
  if(h.length<2){s.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle">${h.length?h[0].mx?'One test so far. The next one starts the chart.':'One session so far. Log it again to see the trend.':'Nothing logged yet.'}</text>`;return}
  const m={l:40,r:W<520?80:100,t:26,b:32},xs=h.map(p=>dnum(p.date)),x0=Math.min(...xs),x1=Math.max(...xs);
  let y0=Math.min(...h.map(p=>p.top)),y1=Math.max(...h.map(p=>p.top));const pd=Math.max((y1-y0)*.2,y1*.03,1);y0=Math.max(0,y0-pd);y1+=pd;
  const X=v=>m.l+(x1===x0?.5:(v-x0)/(x1-x0))*(W-m.l-m.r),Y=v=>H-m.b-(v-y0)/(y1-y0)*(H-m.t-m.b);
  const pts=h.map(p=>[X(dnum(p.date)),Y(p.top)]),line=pts.map((p,i)=>(i?`H${p[0].toFixed(1)} V`:'M'+p[0].toFixed(1)+' ')+p[1].toFixed(1)).join(' ');
  let g=[y0,(y0+y1)/2,y1].map((v,i)=>i===0?Math.ceil(v):i===2?Math.floor(v):Math.round(v)).filter((v,i,a)=>a.indexOf(v)===i).map(v=>`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" class="gl2"/><text x="${m.l-6}" y="${Y(v)+5}" text-anchor="end">${v}</text>`).join('');
  g+=`<path d="${line} L${pts[pts.length-1][0].toFixed(1)} ${H-m.b} L${pts[0][0].toFixed(1)} ${H-m.b} Z" class="ar"/><path d="${line}" pathLength="1" class="ln"/>`;
  g+=pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${i===pts.length-1?6:4}" class="pt${i===pts.length-1?' lt':''}"/>`).join('');
  const lp=pts[pts.length-1],L=h[h.length-1],up=lp[1]>H/2?-30:0;
  g+=`<text x="${lp[0]+10}" y="${lp[1]+up+2}" class="big">${L.rp?String(Math.round(L.top*10)/10):esc(fmt(L.top))+' kg'}</text><text x="${lp[0]+10}" y="${lp[1]+up+20}">${L.mx?'tested':L.rp?'reps/set':esc(L.reps)+' reps'}</text>`;
  g+=[...new Set([h[0],L])].map((p,i,a)=>`<text x="${X(dnum(p.date))}" y="${H-9}" text-anchor="${i===0?'start':'end'}">${esc(dshort(p.date))}</text>`).join('');
  s.innerHTML=g;
}
