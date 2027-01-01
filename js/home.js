/* The header, the Home screen cards and their charts. */
const onHome=()=>!draft.picked&&!stale;
function setHeader(){const ins=view==='session'&&!onHome();document.body.classList.toggle('insess',ins);document.body.classList.toggle('onhome',view==='session'&&onHome());document.body.style.setProperty('--dc',COL[draft.day]||'var(--teal)');
  requestAnimationFrame(()=>{const m=document.querySelector('meta[name=theme-color]'),c=getComputedStyle(document.documentElement).backgroundColor;if(m&&c)m.content=c;sizeHome()});const hd=ins?draft.day:view==='plan'&&planDay?planDay:nextDay(); /* Plan: the day being viewed */$('.top').style.setProperty('--c',ins?COL[hd]||'var(--teal)':'var(--main)');setTitle($('#title'),ins?dayOf(draft.day).short:(TITLES[view]||'Gym log'));
  tickRest()}
/* main lifts of a day: the ones with the longest rest (compounds), abs left out, at most three */
function primaries(dayId){const d=dayOf(dayId);return d.ex.map((e,i)=>({e,i})).filter(o=>info(o.e.id).m!=='abs').sort((p,q)=>q.e.rest-p.e.rest||p.i-q.i).slice(0,3).sort((p,q)=>p.i-q.i).map(o=>o.e.id)}
let homeSeen=false;
function renderHome(){
  /* the cards rise into place once, when the app opens */
  $('#home').classList.toggle('intro',!homeSeen);homeSeen=true;
  renderSummary();const nd=nextDay(),n0=doneCount(),top=n0?draft.day:nd,k=Math.max(0,plan.days.findIndex(d=>d.id===top));
  /* rotate so the day that's up next (or in progress) is always the big card */
  const ds=[...plan.days.slice(k),...plan.days.slice(0,k)],d=ds[0],last=sessions.find(s=>s.day===d.id),a=adjust({...d,ex:dayEx(d)}),going=n0&&d.id===draft.day,mo=!n0&&maxOffer(d.id);
  const tag=going?`In progress · ${n0} set${n0>1?'s':''}`:d.id===nd?mo?`Next up · ${esc(mo.name)} max due`:'Next workout':'';
  $('#bigs').innerHTML=`<div class="days3"><button class="big hero" data-pick="${esc(d.id)}" style="--c:${COL[d.id]||'var(--teal)'};--i:0"><span class="ht"><span>${tag?`<em>${tag}</em>`:''}<b>${esc(d.short)}</b><small>${esc(d.name)}</small></span><span class="bi">${ICON[d.id]||ICON.def}</span></span><span class="hs"><span><b class="num">${d.ex.length}</b>exercises</span><span><b class="num">${a.mins}<i>min</i></b>estimated</span><span><b class="num">${last?esc(dshort(last.date)):'–'}</b>${last?'last done':'not done yet'}</span></span><span class="go">${going?'Back to':'Start'} ${esc(d.short)}</span></button>
<div class="smalls">${ds.slice(1).map((x,i)=>{const l=sessions.find(s=>s.day===x.id);return`<button class="hr" data-pick="${esc(x.id)}" style="--c:${COL[x.id]||'var(--teal)'}"><span class="bi">${ICON[x.id]||ICON.def}</span><b>${esc(x.short)}</b><span class="ld">${l?`Last done ${esc(dshort(l.date))}`:'Not done yet'}</span><i class="chev" aria-hidden="true"></i></button>`}).join('')}</div></div>
<div class="pcard" id="pcard"></div>`;
  homeChart();
}
/* 4-week chart: each main lift's change from its first session in the window, scored as on Progression (weight first, then reps),
   so a line ends on the same figure as that lift's own row there */
/* the home chart always shows these three: one main lift per day, each drawn in its muscle group's colour */
const HOMELIFTS=['squat','dbbench','lpd'],SHORT={squat:'Squat',dbbench:'DB bench press',lpd:'Lat pulldown'};
/* the home card has four views: that chart, then the bench, squat and deadlift maxes. Swiping goes round in a loop */
const HOMEV=[null,'bbbench','squat','deadlift'];let homeV=0,homeRO=null;
function homeChart(){
  const el=$('#pcard');if(!el)return;const N=HOMEV.length,views=HOMEV.map(id=>id?maxView(id):liftView());
  el.innerHTML=`<div class="hvp">${views.map(v=>`<div class="hpg">${v.html}</div>`).join('')}</div><button class="mdots" data-hv aria-label="Next chart">${HOMEV.map(()=>'<i></i>').join('')}</button>`;
  const vp=el.firstElementChild,pgs=[...vp.children],dots=[...el.lastElementChild.children],pos=i=>(i-homeV+N+1)%N-1;
  /* each view sits one card's width from its neighbours; only views that are on screen slide, so the one going round the loop is never seen crossing */
  const put=(dx,go)=>pgs.forEach((g,i)=>{const o=pos(i);g.style.transition=go&&go.includes(i)?'transform .34s cubic-bezier(.3,.8,.25,1)':'none';g.style.transform=`translateX(calc(${o*100}% + ${o*28+dx}px))`;g.inert=i!==homeV});
  const mark=()=>dots.forEach((d,i)=>d.classList.toggle('on',i===homeV));
  const step=d=>{const old=homeV;homeV=(homeV+d+N)%N;put(0,reduced()?[]:[old,homeV]);mark()};
  put(0);mark();el.lastElementChild.addEventListener('click',()=>{const old=homeV;homeV=(old+1)%N;const to=homeV;homeV=old;put(0);void vp.offsetWidth;homeV=to;put(0,reduced()?[]:[old,to]);mark()});
  let sw=null;
  el.addEventListener('touchstart',e=>{if(e.touches.length!==1){end();return}const t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now(),dir:0,dx:0}},{passive:true});
  el.addEventListener('touchmove',e=>{if(!sw)return;const t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;
    if(!sw.dir){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3)sw.dir=1;else if(Math.abs(dy)>10){sw=null;return}else return}
    if(e.cancelable)e.preventDefault();vp.classList.add('drag');const W=vp.clientWidth;sw.dx=Math.max(-W,Math.min(W,dx));put(sw.dx)},{passive:false});
  const end=()=>{if(!sw)return;const q=sw;sw=null;if(!q.dir)return;vp.classList.remove('drag');const W=vp.clientWidth,v=Math.abs(q.dx)/Math.max(1,Date.now()-q.t);
    if(Math.abs(q.dx)>W*.25||(v>.45&&Math.abs(q.dx)>40))step(q.dx<0?1:-1);else put(0,reduced()?[]:[0,1,2,3].filter(i=>pos(i)<2))};
  el.addEventListener('touchend',end,{passive:true});el.addEventListener('touchcancel',end,{passive:true});
  const draw=()=>views.forEach((v,i)=>{const sv=pgs[i].querySelector('svg');if(!sv)return;const W=sv.clientWidth,H=sv.clientHeight;if(!W||!H||(sv._w===W&&sv._h===H))return;sv._w=W;sv._h=H;sv.innerHTML=v.draw(W,H)});
  draw();if(homeRO)homeRO.disconnect();homeRO=new ResizeObserver(draw);homeRO.observe(vp);
}
/* the darker shade of a colour, readable as a thin line or small text on white */
const hcol=m=>mcol(m).replace(')','-l)');
function liftView(){
  const ids=HOMELIFTS,D=28,t1=dnum(today()),t0=t1-D+1,LC=ids.map(id=>hcol(info(id).m));
  const ser=ids.map((id,i)=>{let h=hist(id);if(learns(id))h=h.slice(LEARN-1);h=h.filter(p=>ago(p.date)<D);const b=h.length&&h[0].sc;return{id,i,pts:b>0?h.map(p=>[dnum(p.date),(p.sc-b)/b]):[]}});
  const html=`<h3>Lift Progression<small>last 4 weeks</small></h3><div class="pc-ch">${ser.some(x=>x.pts.length)?'<svg role="img" aria-label="Change in each lift over the last four weeks"></svg>':'<p class="none">None of these lifts logged in the last 4 weeks yet. They’ll chart here.</p>'}</div>
<div class="lg">${ser.map(x=>`<span style="--lc:${LC[x.i]}"><i></i>${esc(SHORT[x.id]||info(x.id).name)}</span>`).join('')}</div>`;
  const draw=(W,H)=>{
    /* scale: round percentage steps up the side (0% = where each lift started), first and last day along the bottom */
    const vals=ser.flatMap(x=>x.pts.map(p=>p[1])),lo=Math.min(0,...vals),hi=Math.max(.05,...vals),rows=H>110?4:3;
    const st=[.05,.1,.2,.25,.5,1,2,5].find(q=>Math.ceil(hi/q-1e-9)-Math.floor(lo/q+1e-9)<=rows)||10,a=Math.floor(lo/st+1e-9),b=Math.ceil(hi/st-1e-9),y0=a*st,y1=b*st;
    const dates=H>76,m={l:6,r:46,t:8,b:dates?24:8},X=v=>m.l+(v-t0)/(t1-t0)*(W-m.l-m.r),Y=v=>H-m.b-(v-y0)/(y1-y0)*(H-m.t-m.b);
    let g='';for(let k=a;k<=b;k++)g+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(k*st)}" y2="${Y(k*st)}" class="gl2${k?'':' zero'}"/><text x="${W-m.r+10}" y="${Y(k*st)+4}">${k>0?'+':k<0?'−':''}${Math.round(Math.abs(k)*st*100)}%</text>`;
    if(dates)g+=`<text x="${m.l}" y="${H-3}">4 weeks ago</text><text x="${W-m.r}" y="${H-3}" text-anchor="end">Today</text>`;
    return g+ser.map(x=>plot(x.pts.map(p=>[X(p[0]),Y(p[1])]),LC[x.i])).join('')};
  return{html,draw}}
/* a line with a dot per session, the latest one filled */
function plot(P,col){if(!P.length)return'';
  return(P.length>1?`<path d="${P.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ')}" pathLength="1" class="pl0" stroke="${col}"/>`:'')+
    P.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i===P.length-1?4:3}" fill="${i===P.length-1?col:'var(--card)'}" stroke="${col}" stroke-width="2"/>`).join('')}
/* one lift's max over the last year, in kg: tested maxes as the solid line, the estimate from normal sets dashed behind it */
function maxView(id){
  const yr=p=>ago(p.date)<365,T=maxHist(id).filter(yr),E=hist(id).filter(yr).map(p=>({date:p.date,top:Math.max(estOf(p.sets)||0,tested(id,p.date))})).filter(p=>p.top),col=hcol(muscleOf(id)),L=T[T.length-1],est=estMax(id);
  const html=`<h3>${maxOf(id).name} max<small>${L?`${esc(fmt(L.top))} kg tested`:est?`about ${Math.round(est)} kg`:''}</small></h3><div class="pc-ch">${T.length||E.length?`<svg role="img" aria-label="${maxOf(id).name} max in kilograms over the last year"></svg>`:`<p class="none">Not logged yet. ${cap(maxWhen(id))}.</p>`}</div>
<div class="lg mxl" style="--lc:${col}"><span><i></i>Tested max</span><span><i class="dash"></i>Estimate from normal sets</span></div>`;
  const draw=(W,H)=>{
    const all=[...T,...E],vs=all.map(p=>p.top),xs=all.map(p=>dnum(p.date)),x0=Math.min(...xs),x1=Math.max(dnum(today()),x0+1);
    let lo=Math.min(...vs),hi=Math.max(...vs);const rows=H>110?4:3,mid=(lo+hi)/2;if(hi-lo<8){lo=mid-4;hi=mid+4}
    const st=[2.5,5,10,20,25,50,100].find(q=>Math.ceil(hi/q)-Math.floor(lo/q)<=rows)||200,y0=Math.floor(lo/st)*st,y1=Math.ceil(hi/st)*st;
    const dates=H>76,m={l:6,r:46,t:8,b:dates?24:8},X=v=>m.l+(v-x0)/(x1-x0)*(W-m.l-m.r),Y=v=>H-m.b-(v-y0)/(y1-y0)*(H-m.t-m.b),pt=a=>a.map(p=>[X(dnum(p.date)),Y(p.top)]);
    let g='';for(let v=y0;v<=y1+.01;v+=st)g+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" class="gl2"/><text x="${W-m.r+10}" y="${Y(v)+4}">${fmt(v)}${v+st>y1+.01?' kg':''}</text>`;
    if(dates)g+=`<text x="${m.l}" y="${H-3}">${esc(dshort(all.reduce((a,b)=>a.date<b.date?a:b).date))}</text><text x="${W-m.r}" y="${H-3}" text-anchor="end">Today</text>`;
    const e=pt(E);if(e.length>1)g+=`<path d="${e.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ')}" class="est" stroke="${col}"/>`;
    g+=e.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="var(--card)" stroke="${col}" stroke-width="1.6"/>`).join('');
    return g+plot(pt(T),col)};
  return{html,draw}}
