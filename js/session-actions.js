/* What happens when you tap or swipe during a session. */
function pickDay(id){
  if(doneCount()&&id!==draft.day){toast(`Finish or discard your ${dayOf(draft.day).short} session first`);return}
  slide(paneNow,1,()=>{if(view!=='session'){view='session';VIEWS.forEach(k=>{$('#v-'+k).hidden=k!=='session'});setSeg($('#tabs'),'[data-v="session"]')}
    if(!doneCount()&&id!==draft.day)draft=newDraft(id);draft.picked=true;smode=defMode();summary=null;saveDraft();renderSession();window.scrollTo(0,0)});
}
function backHome(){slide(paneNow,-1,()=>{draft.picked=false;saveDraft();fresh($('#home'));renderSession();window.scrollTo(0,0)})}
const toSession=()=>pickDay(draft.day);
$('#homeBtn').addEventListener('click',backHome);
/* the rest bar is a shortcut to the exercise screen: the lift in progress, else the next one not finished, else the last one done */
function openCurrent(){const id=inProg()||draft.order.find(k=>nDone(draft.ex[k])<draft.ex[k].sets.length)||draft.lastEx,i=draft.order.indexOf(id);if(i<0)return;draft.cur=i;saveDraft();renderXList();setMode('one')}
$('#restArea').addEventListener('click',()=>{if(!document.body.classList.contains('insess'))toSession();else if(smode==='list')openCurrent()});
$('#restArea').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#restArea').click()}});
$('#v-session').addEventListener('click',ev=>{
  const pk=ev.target.closest('[data-pick]');if(pk){pickDay(pk.dataset.pick);return}
  const dy=ev.target.closest('[data-day]');
  if(dy){const id=dy.dataset.day;if(id===draft.day)return;if(doneCount()>0){pendingDay=id;renderNotice();$('#notice').scrollIntoView({block:'nearest'});return}const keep=draft.date;slide(paneNow,1,()=>{draft=newDraft(id);draft.date=keep;draft.picked=true;saveDraft();renderSession()});return}
  if(ev.target.id==='addToday'){picker('Add for today',null,new Set(draft.order),id=>{draft.ex[id]={...fresh(id),extra:true,auto:false};draft.order.push(id);saveDraft();renderSession();renderEst();const c=$('#xrows').lastElementChild;if(c){again(c,'in');c.scrollIntoView({behavior:'smooth',block:'center'})}});return}
  const nb=ev.target.closest('[data-n]');if(!nb)return;const a=nb.dataset.n;
  if(a==='save')confirmFinish();
  if(a==='discard')slide(paneNow,-1,()=>{stale=false;draft=newDraft(nextDay());saveDraft();renderSession();scrollTo(0,0)});
  if(a==='switch'){const id=pendingDay;slide(paneNow,1,()=>{pendingDay=null;draft=newDraft(id);draft.picked=true;saveDraft();renderSession();scrollTo(0,0)})}
  if(a==='keep'){pendingDay=null;renderNotice()}
  if(a==='maxgo'||a==='maxno'){const mo=maxOffer(draft.day);if(a==='maxgo'&&mo)redraft(mo.id);else{draft.noMax=true;saveDraft();renderNotice();toast('It’ll be offered again next time')}}
  if(a==='dismiss'){summary=null;renderSummary()}
  if(a==='home')backHome();
  if(a==='backup')backup();
  if(a==='toplan'){if(sessions.length)openRow($('#ghRow'),true);goView('settings',true)}
});
/* rebuild today's session with or without a max test, keeping the note, photos and date */
function redraft(maxId){slide(paneNow,1,()=>{const o=draft;draft=newDraft(o.day,maxId);Object.assign(draft,{date:o.date,note:o.note,photos:o.photos,energy:o.energy,picked:true,noMax:!maxId});smode=maxId?'one':defMode();saveDraft();renderSession();window.scrollTo(0,0)})}
const cardOf=id=>$('#cards').querySelector(`.card[data-id="${CSS.escape(id)}"]`);
function setW(id,j,w,p){const x=draft.ex[id],t=x.sets[j];x.auto=false;t.w=fmt(Math.max(0,w));if(p&&p.length)t.p=p;else delete t.p;saveDraft()}
/* only the bar widget and the weight box change, so nothing else on the page jumps; new plates slide on from the bar ends */
const rowW=(c,j,w)=>{const b=c.querySelector(`.set[data-j="${j}"] .wr2 b`);if(b)b.textContent=w};
/* same for the dumbbells and kettlebells: the picture grows or shrinks to the new weight with a small bounce, and the rack rolls along to it */
function stepRack(c,id,w,d){const r=c.querySelector('.dbrow'),it=r&&[...r.children].find(b=>+b.dataset.k===w);if(!it)return false;
  rackPick(r,it);saveDraft();rackTo(r,it);const ic=c.querySelector('.dbb .wi');ic.classList.remove('grow','shrink');again(ic,d>0?'grow':'shrink');again(c.querySelector('.foc [data-k="w"]'),'bump');return true}
function updPlates(id,slide){const c=cardOf(id),x=draft.ex[id],e=info(id);if(!c)return;const j=focJ(x),w=c.querySelector('.bbw');
  if(w){const t=document.createElement('div');t.innerHTML=eqHTML(e,x);w.replaceWith(t.firstElementChild)}
  const inp=c.querySelector('.foc [data-k="w"]');if(inp){inp.value=x.sets[j].w;again(inp,'bump')}else rowW(c,j,x.sets[j].w)
  if(slide&&!reduced())c.querySelectorAll('.bbsvg .pl[data-last]').forEach(pl=>pl.animate([{transform:`translateX(${pl.dataset.side==='l'?-70:70}px)`,opacity:0},{opacity:1,offset:.35},{transform:'none',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.8,.25,1)'}))}
$('#cards').addEventListener('click',ev=>{
  const b=ev.target.closest('[data-a]');if(!b)return;let c=b.closest('.card');const id=c.dataset.id,x=draft.ex[id];if(!x)return;
  const e=info(id),row=b.closest('.set'),fj=focJ(x);let a=b.dataset.a;
  /* the thin middle of the bar (between the collars, 70 to 270 of the drawing's 340) folds the plate buttons, like the total does */
  if(a==='unplate'){const q=b.getBoundingClientRect(),f=(!sideways()?(ev.clientX-q.left)/q.width:document.documentElement.classList.contains('r')?(ev.clientY-q.top)/q.height:(q.bottom-ev.clientY)/q.height)*340;if(f>=70&&f<=270)a='plfold'}
  if(a==='next'){goEx(draft.order.indexOf(id)+1);return}
  if(a==='nomax'){redraft(null);return}
  if(a==='made'||a==='miss'||a==='untry'||a==='endtry'||a==='moretry'){
    const j=a==='untry'?+row.dataset.j:x.sets.length-1,t=x.sets[j],fin0=x.sets.every(q=>q.d);delete x.f;
    if(a==='made'||a==='miss'){if(!(num(t.w)>0)){flash(row,'w');return}
      const now=Date.now();t.w=fmt(num(t.w));t.d=true;t.ok=a==='made';t.at=now;draft.start=draft.start||now;draft.lastTick=now;draft.lastEx=id;
      const nw=x.sets.length<MAXTRIES?nextTry(triesNow(x),x.base):null;if(nw)x.sets.push({w:fmt(nw),r:'1',d:false})}
    if(a==='untry'){t.d=false;delete t.ok;delete t.at;x.sets.length=j+1;if(!doneCount()){draft.start=null;draft.lastTick=null;draft.lastEx=null}}
    if(a==='endtry')x.sets=x.sets.filter(q=>q.d);
    if(a==='moretry'){const tr=triesNow(x);x.sets.push({w:fmt(nextTry(tr,x.base)||tr[tr.length-1].w),r:'1',d:false})}
    const fin=x.sets.every(q=>q.d);reorderCards();const nc=rerenderCard(id);if(a==='made'||a==='miss'){const nr=nc.querySelector(`.set[data-j="${j}"]`);if(nr)again(nr,'pop')}
    saveDraft();updBar();renderStrip();
    if(fin&&!fin0&&x.sets.some(q=>q.ok)){burst(nc.querySelector('.sets'));try{navigator.vibrate&&navigator.vibrate([20,40,30])}catch(_){}}
    if(stale||pendingDay||!doneCount())renderNotice();return}
  if(a==='plate'){const t=x.sets[fj],w=num(t.w),k=+b.dataset.p;setW(id,fj,(w>=BAR?w:BAR)+2*k,[...loadOf(w,t.p).out.map(p=>p[0]),k]);updPlates(id,true);try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}return}
  if(a==='unplate'){const t=x.sets[fj],w=num(t.w);if(!(w>BAR))return;const {out}=loadOf(w,t.p);const lp=out[out.length-1];setW(id,fj,lp?w-2*lp[0]:BAR,out.slice(0,-1).map(p=>p[0]));
    /* the bar updates at once (so taps never wait); copies of the removed plates slide off the ends */
    const gone=[...c.querySelectorAll('.bbsvg .pl[data-last]')].map(pl=>pl.cloneNode(true));updPlates(id,false);
    const sv=c.querySelector('.bbsvg');if(sv&&!reduced())gone.forEach(pl=>{pl.removeAttribute('data-last');pl.classList.add('gone');sv.append(pl);
      pl.animate([{transform:'none',opacity:1},{transform:`translateX(${pl.dataset.side==='l'?-70:70}px)`,opacity:0}],{duration:280,easing:'cubic-bezier(.4,0,.7,.4)',fill:'forwards'}).finished.then(()=>pl.remove())});return}
  if(a==='dbopen'){const o=dbShut.has(id);if(o)dbShut.delete(id);else dbShut.add(id);b.setAttribute('aria-expanded',o);
    c.querySelector('.dbwrap').classList.toggle('open',o);if(o)centreDb(c,false);trackH(c);return}
  if(a==='plfold'){plFold=!plFold;localStorage.setItem('gl2.plfold',plFold?'1':'0');
    $('#cards').querySelectorAll('.bbw').forEach(w=>{w.classList.toggle('fold',plFold);const t=w.querySelector('.tot');t.setAttribute('aria-expanded',!plFold)});trackH(c);return}
  if(a==='dbpick'){const r=b.closest('.dbrow');if(r._noclick)return;r._user=true;
    /* a tapped pair is picked straight away, then the rack slides it into the middle */
    rackPick(r,b);
    rackTo(r,b);return}
  if(a==='about'){const p=c.querySelector('.mi'),o=!aboutOpen.has(id);if(o)aboutOpen.add(id);else aboutOpen.delete(id);p.classList.toggle('open',o);p.inert=!o;b.setAttribute('aria-expanded',o);trackH(c);return}
  /* a finished set opens again, as if it had never been ticked */
  if(a==='focus'&&row&&x.sets[+row.dataset.j].d)a='tick';
  if(a==='focus'&&row){x.f=+row.dataset.j;rerenderCard(id);return}
  if(row){const j=+row.dataset.j,t=x.sets[j];x.auto=false;
    if(a==='w-'||a==='w+'||a==='r-'||a==='r+'){const k=a[0];
      if(k==='w'){const d=a==='w+'?1:-1,w=stepW(e,num(t.w)||0,d);if(w===num(t.w))return;if(stepRack(c,id,w,d))return;
        setW(id,j,w);if(isBar(e)){updPlates(id,d>0);return}}else t.r=String(Math.max(0,(num(t.r)||0)+(a==='r+'?1:-1)));
      saveDraft();if(k==='w'){const nc=rerenderCard(id);again(nc.querySelector('.foc [data-k="w"]'),'bump');return}
      const inp=row.querySelector(`[data-k="${k}"]`);inp.value=t[k];again(inp,'bump');return}
    if(a==='tick'){
      if(!t.d&&!Number.isFinite(num(t.w))){if(row.querySelector('input'))flash(row,'w');else{x.f=j;flash(rerenderCard(id).querySelector('.foc'),'w')}return}
      if(!t.d&&!(num(t.r)>0)){if(row.querySelector('input'))flash(row,'r');else{x.f=j;flash(rerenderCard(id).querySelector('.foc'),'r')}return}
      t.d=!t.d;const was=x.sets.filter(s=>s.d).length-(t.d?1:0)>=x.sets.length;
      if(t.d){const now=Date.now(),old=t.was,fix=old&&Object.values(draft.ex).some(q=>q.sets.some(s=>s!==t&&s.d&&s.at>old)),w0=draft.was;delete t.was;delete draft.was;delete x.f;
        /* ticking a reopened set again: if others were done after it, it's a correction, so it keeps its old time and the rest timer runs on */
        if(fix)t.at=old;
        else{draft.start=draft.start||(w0&&now-w0.t<6e5?w0.start:now);draft.lastTick=now;draft.lastEx=id;t.at=now;
          for(let k=j+1;k<x.sets.length;k++)if(!x.sets[k].d){x.sets[k].w=t.w;if(t.p)x.sets[k].p=t.p.slice();else delete x.sets[k].p}}}
      else{t.was=t.at;delete t.at;x.f=j}
      if(!t.d&&!doneCount()){/* the only set reopened: the clock picks up where it was if it's ticked again within ten minutes */draft.was={start:draft.start,t:Date.now()};draft.start=null;draft.lastTick=null;draft.lastEx=null}
      const oh=rowHs(c);reorderCards();const nc=rerenderCard(id),nr=nc.querySelector(`.set[data-j="${j}"]`);if(t.d&&nr)again(nr,'pop');flipRows(nc,oh);
      const all=x.sets.every(s=>s.d);
      saveDraft();updBar();renderStrip();
      if(all&&!was){const sg=$('#strip').children[draft.order.indexOf(id)];if(sg)again(sg,'pop');burst(nc.querySelector('.sets'));try{navigator.vibrate&&navigator.vibrate([20,40,30])}catch(e){}
        /* exercise finished: after the celebration, go back to the list */
        setTimeout(()=>{if(smode==='one'&&document.body.classList.contains('insess')&&draft.order[curI()]===id&&draft.ex[id]&&draft.ex[id].sets.every(s=>s.d))setMode('list')},1100)}
      if(stale||pendingDay)renderNotice();return}
  }
  if(a==='add'){x.auto=false;const l=x.sets[x.sets.length-1]||{w:'',r:''};x.sets.push({w:l.w,r:l.r,d:false,...(l.p?{p:l.p.slice()}:{})});reorderCards();saveDraft();const nc=rerenderCard(id);const rows=nc.querySelectorAll('.set');rows[rows.length-1].classList.add('new');renderEst();renderStrip();updBar();return}
  if(a==='del'&&x.sets.length>1){x.auto=false;x.sets.pop();if(x.f>=x.sets.length)delete x.f;reorderCards();saveDraft();rerenderCard(id);renderEst();renderStrip();updBar();return}
  if(a==='skip'){if(x.sets.some(s=>s.d)){toast('Untick its sets first');return}const i=draft.order.indexOf(id),ci=curI();draft.order=draft.order.filter(k=>k!==id);delete draft.ex[id];if(x.max)draft.noMax=true;draft.cur=ci>i?ci-1:Math.min(ci,Math.max(0,draft.order.length-1));saveDraft();slide(sessPane,ci>=draft.order.length?-1:1,()=>renderSession(),{clip:below($('#strip'))});toast(`Skipped ${e.name} today`);return}
  if(a==='swap'){if(x.sets.some(s=>s.d)){toast('Untick its sets first');return}
    picker(`Swap ${e.name}`,e.m,new Set(draft.order),nid=>{const i=draft.order.indexOf(id),orig=x.from||id;draft.order[i]=nid;delete draft.ex[id];draft.ex[nid]={...fresh(nid,x.sets.length),auto:false,o:x.o};if(nid!==orig)draft.ex[nid].from=orig;saveDraft();
      slide(sessPane,1,()=>{const cc=cardOf(id);if(cc)cc.outerHTML=card(nid,i);if(i>0){const pv=$('#cards').children[i-1];if(pv)pv.outerHTML=card(draft.order[i-1],i-1)}renderEst();renderStrip();renderXList();fitPager(false)},{clip:below($('#strip'))});toast(`Swapped to ${info(nid).name} for today`)})}
});
$('#cards').addEventListener('input',ev=>{const i=ev.target;if(!i.dataset||!i.dataset.k)return;const c=i.closest('.card'),row=i.closest('.set'),x=draft.ex[c.dataset.id];if(!x)return;const t=x.sets[+row.dataset.j];t[i.dataset.k]=i.value.trim();if(i.dataset.k==='w')delete t.p;x.auto=false;saveDraft()});
$('#cards').addEventListener('change',ev=>{const i=ev.target;if(!i.dataset||i.dataset.k!=='w')return;const id=i.closest('.card').dataset.id;rerenderCard(id)});
/* dumbbell rack: whichever pair sits in the middle when the row stops is the one picked */
function centreDb(nc,smooth,now){const r=nc&&nc.querySelector('.dbrow');if(!r)return;const sel=r.querySelector('.dbi.on'),on=sel||[...r.children].find(b=>+b.dataset.k>=10);r._k=sel;if(!on)return;
  const go=()=>r.scrollTo({left:on.offsetLeft+on.offsetWidth/2-r.clientWidth/2,behavior:smooth?'smooth':'auto'});if(now)go();else requestAnimationFrame(go)}
/* rack: whatever sits in the middle is the pick, updated on every frame of the scroll */
let rackSave=null;
function rackPick(r,item){if(!item||r._k===item)return;r._k=item;[...r.children].forEach(b=>b.classList.toggle('on',b===item));
  const id=r.dataset.id,x=draft.ex[id],c=cardOf(id);if(!x||!c)return;const j=focJ(x),k=+item.dataset.k;if(num(x.sets[j].w)===k)return;
  x.auto=false;x.sets[j].w=fmt(k);clearTimeout(rackSave);rackSave=setTimeout(saveDraft,250);
  const inp=c.querySelector('.foc [data-k="w"]');if(inp)inp.value=x.sets[j].w;else rowW(c,j,x.sets[j].w);const bb=c.querySelector('.dbb');if(bb){bb.querySelector('b').textContent=fmt(k)+' kg';bb.querySelector('.wi').style.cssText=wiVars(r.dataset.kind,k)}
  try{navigator.vibrate&&navigator.vibrate(5)}catch(_){}}
$('#cards').addEventListener('scroll',ev=>{const r=ev.target;if(!r.classList||!r.classList.contains('dbrow'))return;
  const mid=r.scrollLeft+r.clientWidth/2,items=[...r.children],near=items.reduce((a,b)=>Math.abs(b.offsetLeft+b.offsetWidth/2-mid)<Math.abs(a.offsetLeft+a.offsetWidth/2-mid)?b:a,items[0]);
  if(r._user&&!r._hold)rackPick(r,near)},true);
/* only a finger (or a tap on a dumbbell) picks; scrolling the rack into place when it opens doesn't */
['touchstart','pointerdown','wheel'].forEach(t=>$('#cards').addEventListener(t,e=>{const r=e.target.closest&&e.target.closest('.dbrow');if(r)r._user=true},{passive:true,capture:true}));
/* The rack follows the finger, then coasts to rest exactly on a weight. A flick carries on past several; a slow drag always
   moves at least one weight the way it was dragged, rather than springing back when it stops short of halfway. */
const rackX=(r,b)=>b.offsetLeft+b.offsetWidth/2-r.clientWidth/2;
const rackNear=(r,x)=>[...r.children].reduce((a,b)=>Math.abs(rackX(r,b)-x)<Math.abs(rackX(r,a)-x)?b:a);
let rackRaf=0,rackRun=null;
function rackStop(){cancelAnimationFrame(rackRaf);if(rackRun){rackRun._hold=false;rackRun=null}}
function rackTo(r,b){rackStop();const to=rackX(r,b),from=r.scrollLeft,bs=[...r.children];
  /* a short move is picked at once, so a set ticked straight after gets the right weight; a long glide counts through the weights it passes */
  if(r._k===b||Math.abs(bs.indexOf(b)-bs.indexOf(rackNear(r,from)))<=1){r._hold=true;rackPick(r,b)}
  rackRun=r;const end=()=>{r.scrollLeft=to;rackPick(r,b);rackRaf=requestAnimationFrame(()=>{if(rackRun===r)rackStop()})};
  if(reduced()){r._hold=true;end();return}
  const t0=performance.now(),step=t=>{if(!r.isConnected){rackStop();return}const x=(from-to)*Math.exp(-Math.max(0,t-t0)/GLIDE);if(Math.abs(x)<.6){r._hold=true;end();return}r.scrollLeft=to+x;rackRaf=requestAnimationFrame(step)};
  rackRaf=requestAnimationFrame(step)}
const GLIDE=167;/* ms: how far a flick coasts (same reach as before) */
{let d=null;const cs=$('#cards');
 cs.addEventListener('pointerdown',e=>{const r=e.target.closest('.dbrow');if(!r||d)return;const run=rackRun===r;rackStop();r._user=true;
   d={r,x:e.clientX,y:e.clientY,s:r.scrollLeft,k:rackNear(r,r.scrollLeft),run,moved:false,far:0,v:0,lx:e.clientX,lt:performance.now(),id:e.pointerId}});
 cs.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x,ax=Math.abs(dx);
   if(!d.moved&&ax>6&&ax>Math.abs(e.clientY-d.y)){d.moved=true;try{d.r.setPointerCapture(e.pointerId)}catch(_){}}if(!d.moved)return;
   const t=performance.now(),dt=Math.max(1,t-d.lt);d.v=.8*((d.lx-e.clientX)/dt)+.2*d.v;d.lx=e.clientX;d.lt=t;d.far=Math.max(d.far,ax);d.r.scrollLeft=d.s-dx});
 /* once the drag is sideways, the phone mustn't take it over as a page scroll: that would cut a slow drag short */
 cs.addEventListener('touchmove',e=>{if(d&&d.moved&&e.cancelable)e.preventDefault()},{passive:false});
 const up=e=>{if(!d||e.pointerId!==d.id)return;const {r,moved,k,run,far}=d,dx=d.lx-d.x,v=performance.now()-d.lt>80?0:d.v;d=null;
   if(!moved){if(run)rackTo(r,rackNear(r,r.scrollLeft));return}
   r._noclick=true;setTimeout(()=>{r._noclick=false},50);
   let b=rackNear(r,r.scrollLeft+v*GLIDE);
   if(b===k&&Math.abs(dx)>=14&&Math.abs(dx)>=far*.6)b=(dx<0?k.nextElementSibling:k.previousElementSibling)||k;
   rackTo(r,b)};
 cs.addEventListener('pointerup',up);cs.addEventListener('pointercancel',up);}
/* the bars under the title: tap for the list of every exercise; tap a row to open it full screen */
$('#strip').addEventListener('click',()=>setMode(smode==='one'?'list':'one'));
$('#xrows').addEventListener('click',e=>{const r=e.target.closest('.xr');if(!r)return;draft.cur=+r.dataset.k;saveDraft();setMode('one')});
/* swipe left/right between exercises; the next one follows the finger */
{let sw=null;const pg=$('#pager'),cs=$('#cards');
 pg.addEventListener('touchstart',e=>{if(e.touches.length!==1||e.target.closest('input,textarea,.step,.dbrow')){sw=null;return}const t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now(),dir:0,dx:0}},{passive:true});
 pg.addEventListener('touchmove',e=>{if(!sw)return;const t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;
   if(!sw.dir){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3)sw.dir=1;else if(Math.abs(dy)>10){sw=null;return}else return}
   e.preventDefault();const c=curI(),n=draft.order.length,edge=(dx>0&&c===0)||(dx<0&&c>=n-1);sw.dx=edge?dx*.25:dx;
   cs.classList.add('drag');cs.style.transform=`translateX(calc(${-c*100}% + ${sw.dx}px))`},{passive:false});
 const end=()=>{if(!sw)return;const s2=sw;sw=null;cs.classList.remove('drag');if(!s2.dir)return;const W=pg.clientWidth,v=Math.abs(s2.dx)/Math.max(1,Date.now()-s2.t),c=curI();
   if(Math.abs(s2.dx)>W*.25||(v>.45&&Math.abs(s2.dx)>40))goEx(c+(s2.dx<0?1:-1));else fitPager(true)};
 pg.addEventListener('touchend',end,{passive:true});pg.addEventListener('touchcancel',end,{passive:true});}
$('#note').addEventListener('input',e=>{draft.note=e.target.value;saveDraft()});
$('#finish').addEventListener('click',confirmFinish);
