/* Moving between screens: footer, swipes and the stretch when you drag. */
/* pages that fit the screen: a drag stretches them with heavy resistance and they spring back */
{let el=null,y0=0,x0=0,dir=0;const M=$('main');
 /* every page: if it all fits on screen, a vertical drag stretches it and it springs back to the same place; pages taller than the screen scroll normally */
 const fits=()=>document.documentElement.scrollHeight<=innerHeight+1;
 const target=()=>document.body.classList.contains('onhome')&&view==='session'?$('#home'):view==='calendar'?$('#v-calendar'):view==='muscles'&&progFit()?$('#v-muscles'):fits()?(view==='session'?$('#sess'):$('#v-'+view)):null;
 const band=d=>{const H=innerHeight,c=.55;return Math.sign(d)*(1-1/(Math.abs(d)*c/H+1))*H};
 M.addEventListener('touchstart',e=>{el=null;dir=0;if(e.touches.length!==1||$('#modalRoot').firstElementChild||$('#sheetRoot').firstElementChild)return;const t=target();if(!t)return;el=t;y0=e.touches[0].clientY;x0=e.touches[0].clientX},{passive:true});
 M.addEventListener('touchmove',e=>{if(!el)return;const t=e.touches[0],dy=t.clientY-y0,dx=t.clientX-x0;
   if(!dir){if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx))dir=1;else if(Math.abs(dx)>8){el=null;return}else return}
   e.preventDefault();el.style.transition='none';el.style.transform=`translateY(${band(dy).toFixed(1)}px)`},{passive:false});
 const end=()=>{if(!el)return;const t=el;el=null;if(!dir)return;t.style.transition='transform .5s cubic-bezier(.2,.9,.25,1)';t.style.transform='';setTimeout(()=>{t.style.transition=''},520)};
 M.addEventListener('touchend',end,{passive:true});M.addEventListener('touchcancel',end,{passive:true});
 /* the same stretch for a mouse wheel / trackpad, and for dragging with a mouse */
 const busy=()=>$('#modalRoot').firstElementChild||$('#sheetRoot').firstElementChild;
 let wa=0,wt=null,wel=null;
 M.addEventListener('wheel',e=>{if(busy()||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;const t=view==='calendar'?$('#v-calendar'):target();if(!t)return;e.preventDefault();wel=t;wa=Math.max(-innerHeight,Math.min(innerHeight,wa-e.deltaY));
   t.style.transition='none';t.style.transform=`translateY(${band(wa).toFixed(1)}px)`;clearTimeout(wt);
   wt=setTimeout(()=>{wa=0;wel.style.transition='transform .5s cubic-bezier(.2,.9,.25,1)';wel.style.transform='';const w=wel;setTimeout(()=>{w.style.transition=''},520)},140)},{passive:false});
 let md=null;
 M.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||busy())return;const t=view==='calendar'?$('#v-calendar'):target();if(!t)return;md={t,y:e.clientY,x:e.clientX,on:false}});
 addEventListener('pointermove',e=>{if(!md)return;const dy=e.clientY-md.y;if(!md.on){if(Math.abs(dy)<8||Math.abs(dy)<Math.abs(e.clientX-md.x))return;md.on=true}
   md.t.style.transition='none';md.t.style.transform=`translateY(${band(dy).toFixed(1)}px)`});
 addEventListener('pointerup',()=>{if(!md)return;const m=md;md=null;if(!m.on)return;
   /* a drag isn't a tap: swallow the click it would otherwise make on a day */
   addEventListener('click',ev=>{ev.stopPropagation();ev.preventDefault()},{capture:true,once:true});setTimeout(()=>removeEventListener('click',()=>{},true),0);
   m.t.style.transition='transform .5s cubic-bezier(.2,.9,.25,1)';m.t.style.transform='';setTimeout(()=>{m.t.style.transition=''},520)});}
/* hold a pressed look for at least ~110 ms, so taps too quick for :active still show */
{let pb=null,t0=0;const off=()=>{if(!pb)return;const b=pb;pb=null;setTimeout(()=>b.classList.remove('press'),Math.max(0,110-(performance.now()-t0)))};
 document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button:not(:disabled),[role=button],label.mchk,label.pha,.bbsvg');if(!b)return;pb=b;t0=performance.now();b.classList.add('press')},{passive:true,capture:true});
 document.addEventListener('pointerup',off,{passive:true,capture:true});
 document.addEventListener('pointercancel',()=>{if(pb){pb.classList.remove('press');pb=null}},{passive:true,capture:true});}
/* while a pop-out is open nothing behind it moves: touches outside it are swallowed, and its own scroll never hands over to the page */
{let py=0,px=0;
 const open=()=>$('#modalRoot').firstElementChild||$('#sheetRoot').firstElementChild||$('#viewRoot').firstElementChild;
 document.addEventListener('touchstart',e=>{py=e.touches[0].clientY;px=e.touches[0].clientX},{passive:true,capture:true});
 document.addEventListener('touchmove',e=>{if(!open())return;const t=e.touches[0],dy=t.clientY-py,dx=t.clientX-px;py=t.clientY;px=t.clientX;
   const sc=e.target.closest('.mbox,.sheet');if(!sc||$('#viewRoot').firstElementChild){e.preventDefault();return}
   if(Math.abs(dx)>Math.abs(dy)){if(!e.target.closest('.phs,.chips'))e.preventDefault();return}
   const top=sc.scrollTop<=0,bot=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-1;if((dy>0&&top)||(dy<0&&bot))e.preventDefault()},{passive:false,capture:true});
 document.addEventListener('wheel',e=>{if(!open())return;const sc=e.target.closest('.mbox,.sheet');if(!sc)e.preventDefault()},{passive:false});}
/* ---------- views ---------- */
const VIEWS=['session','calendar','muscles','plan','settings'];const TITLES={muscles:'Progression',calendar:'Calendar',plan:'Plan',settings:'Settings'};
/* the part of the page that slides: the pinned day picker on Session home, the workout inside a session, otherwise the whole page */
const paneNow=()=>view!=='session'?$('#v-'+view):$('#home').hidden?$('#sess'):$('#home');
/* anim: slide across. swiped: a finger already brought the page in, so only settle it */
function goView(v,anim,after,swiped){
  const dir=Math.sign(VIEWS.indexOf(v)-VIEWS.indexOf(view)),go=()=>{
    view=v;VIEWS.forEach(k=>{const el=$('#v-'+k);el.hidden=k!==v;el.style.transform=''});
    setSeg($('#tabs'),`[data-v="${v}"]`);if(v!=='session')document.body.classList.remove('insess','onhome');
    if(v==='session'||v==='muscles')fresh(v==='session'?$('#home'):$('#v-muscles'),!swiped);
    if(v!=='session')setHeader();
    if(v==='session')renderSession();if(v==='muscles')renderMuscles();if(v==='calendar')renderCalendar();if(v==='plan')renderPlan();if(v==='settings')renderData();
    updBar();window.scrollTo(0,0)};
  if(anim)slide(paneNow,dir,go);else go();if(after)setTimeout(after,50);
}
/* bottom nav: tap or drag along it */
{const tb=$('#tabs'),ind=tb.querySelector('.ind'),btns=[...tb.querySelectorAll('button')];let dr=null;
 const idxAt=x=>{const r=tb.getBoundingClientRect(),w=btns[0].offsetWidth;return Math.max(0,Math.min(btns.length-1,Math.floor((x-r.left-3)/w)))};
 /* sliding a held finger selects each item as it passes over it */
 tb.addEventListener('pointerdown',e=>{dr={x:e.clientX,moved:false,id:e.pointerId,i:idxAt(e.clientX)};try{tb.setPointerCapture(e.pointerId)}catch(_){}});
 tb.addEventListener('pointermove',e=>{if(!dr)return;if(!dr.moved&&Math.abs(e.clientX-dr.x)>6)dr.moved=true;if(!dr.moved)return;const i=idxAt(e.clientX);if(i!==dr.i){dr.i=i;const v=btns[i].dataset.v;if(v!==view)goView(v,true)}});
 const end=e=>{if(!dr)return;const wasDrag=dr.moved;dr=null;if(wasDrag){setSeg(tb,`[data-v="${view}"]`);return}const v=btns[idxAt(e.clientX)].dataset.v;if(v!==view)goView(v,true);else if(v==='session'&&!onHome()&&!document.body.classList.contains('insess'))toSession()};
 tb.addEventListener('pointerup',end);tb.addEventListener('pointercancel',()=>{dr=null;setSeg(tb,`[data-v="${view}"]`)});
 tb.addEventListener('keydown',e=>{const b=e.target.closest('button');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(b.dataset.v!==view)goView(b.dataset.v,true)}});}
/* swipe between pages: both pages follow the finger */
{let sw=null;const M=$('main');
 const rend=v=>{if(v==='session'||v==='muscles')fresh(v==='session'?$('#home'):$('#v-muscles'));if(v==='muscles')renderMuscles();else if(v==='calendar')renderCalendar();else if(v==='plan')renderPlan();else if(v==='settings')renderData();else renderSession()};
 /* the day picker is pinned to the screen, so on Session it's the picker itself that slides */
 const pane=v=>v==='session'&&document.body.classList.contains('onhome')?$('#home'):$('#v-'+v);
 const reset=el=>{if(!el)return;el.style.cssText=el.style.cssText.replace(/(transform|transition|position|top|left|width|opacity)[^;]*;?/g,'')};
 M.addEventListener('touchstart',e=>{slideEnd();if(sw&&sw.dir)done();if((view==='session'&&!onHome())||e.touches.length!==1||$('#modalRoot').firstElementChild||$('#sheetRoot').firstElementChild||e.target.closest('input,textarea,select,.chips,.step,.seg,.mvp,.pcard')){sw=null;return}const t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now(),dir:0,nb:null,ni:-1,plan:view==='plan'&&!!e.target.closest('#plist')}},{passive:true});
 M.addEventListener('touchmove',e=>{if(!sw)return;const t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y,W=M.clientWidth||innerWidth;
   if(!sw.dir){if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.4)sw.dir=1;else if(Math.abs(dy)>12){sw=null;return}else return;
     /* on Plan the list swipes between days first; only past the last day does it move to the next page */
     if(sw.plan&&planNb(dx)){sw=null;return}}
   const i=VIEWS.indexOf(view),ni=dx<0?i+1:i-1,cur=pane(view);
   if(ni!==sw.ni){if(sw.nb){sw.sec.hidden=true;reset(sw.nb)}sw.ni=ni;sw.nb=null;sw.sec=null;
     if(ni>=0&&ni<VIEWS.length&&(ni>0||onHome())){const v=VIEWS[ni],sec=$('#v-'+v),keepView=view;view=v;rend(v);view=keepView;setHeader();updBar();sec.hidden=false;
       const top=Math.max(0,scrollY-M.offsetTop);Object.assign(sec.style,{position:'absolute',top:top+'px',left:'0',width:'100%',transition:'none'});sw.nb=sec;sw.sec=sec}}
   const edge=!sw.nb,x=edge?dx*.15:dx;sw.dx=x;cur.style.transition='none';cur.style.transform=`translateX(${x}px)`;
   if(sw.nb)sw.nb.style.transform=`translateX(${(dx<0?W:-W)+x}px)`;
   const tb=$('#tabs'),ind=tb.querySelector('.ind'),bw=tb.querySelector('button').offsetWidth;tb.classList.add('drag');ind.style.transform=`translateX(${3+(i-x/W)*bw}px)`},{passive:true});
 const done=()=>{if(!sw||!sw.dir){sw=null;return}const s2=sw;sw=null;const W=M.clientWidth||innerWidth,cur=pane(view),dx=s2.dx||0,v=Math.abs(dx)/Math.max(1,Date.now()-s2.t);
   $('#tabs').classList.remove('drag');
   const go=s2.nb&&(Math.abs(dx)>W*.33||(v>.5&&Math.abs(dx)>40));const T='transform .28s cubic-bezier(.3,.8,.25,1)';
   cur.style.transition=T;if(s2.nb)s2.nb.style.transition=T;
   if(go){cur.style.transform=`translateX(${dx<0?-W:W}px)`;s2.nb.style.transform='translateX(0)';
     const v=VIEWS[s2.ni];$('#tabs').classList.add('go');setSeg($('#tabs'),`[data-v="${v}"]`);navDir=dx<0?1:-1;setTitle($('#title'),TITLES[v]||'Gym log');navDir=0;
     setTimeout(()=>{reset(cur);reset(s2.nb);goView(VIEWS[s2.ni],false,null,true)},290)}
   else{cur.style.transform='translateX(0)';if(s2.nb)s2.nb.style.transform=`translateX(${dx<0?W:-W}px)`;setSeg($('#tabs'),`[data-v="${view}"]`);
     setTimeout(()=>{reset(cur);if(s2.nb){s2.sec.hidden=true;reset(s2.nb)}},290)}};
 M.addEventListener('touchend',done,{passive:true});M.addEventListener('touchcancel',done,{passive:true});}
