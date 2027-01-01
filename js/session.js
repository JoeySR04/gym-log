/* Lays out the workout screen: list view, one-exercise view and the rest bar. */
let smode='list';
/* the list of exercises is the default; an exercise that's part-done opens full screen instead */
function defMode(){const part=id=>{const x=draft.ex[id],n=x.sets.filter(t=>t.d).length;return n>0&&n<x.sets.length};
  if(draft.order[curI()]&&part(draft.order[curI()]))return'one';const k=draft.order.findIndex(part);if(k>=0){draft.cur=k;return'one'}return'list'}
/* exercises run in the order they're done: finished ones first (in the order they were finished), then the one in progress,
   then the rest in their planned order. x.o remembers the planned place, so unticking everything puts a lift back. */
const nDone=x=>x.sets.filter(t=>t.d).length,isPart=id=>{const x=draft.ex[id];if(!x)return false;const n=nDone(x);return n>0&&n<x.sets.length};
const inProg=()=>isPart(draft.lastEx)?draft.lastEx:draft.order.find(isPart);
function reorder(){
  const X=draft.ex,old=draft.order,at=id=>X[id].sets.filter(t=>t.d).map(t=>t.at||0);
  let mx=Math.max(-1,...old.map(id=>X[id].o??-1));old.forEach(id=>{X[id].o??=++mx});
  const rest=old.filter(id=>!nDone(X[id])).sort((a,b)=>X[a].o-X[b].o),part=old.filter(isPart).sort((a,b)=>Math.min(...at(b))-Math.min(...at(a))),
    done=old.filter(id=>nDone(X[id])&&!isPart(id)).sort((a,b)=>Math.max(...at(a))-Math.max(...at(b)));
  const nw=[...done,...part,...rest];if(nw.every((id,i)=>id===old[i]))return false;
  const cur=old[curI()];draft.order=nw;draft.cur=Math.max(0,nw.indexOf(cur));return true}
/* same, with the cards already on the page moved to match; the card on screen stays on screen */
function reorderCards(){if(!reorder())return;const cs=$('#cards');cs.innerHTML=draft.order.map((id,i)=>card(id,i)).join('');[...cs.children].forEach(c=>centreDb(c,false));fitPager(false)}
const curI=()=>Math.min(Math.max(0,draft.cur|0),Math.max(0,draft.order.length-1));
/* the bars under the title: one per exercise, filled when it's finished, half-tinted when it's started, dark for the one on screen.
   Tapping them swaps between the exercise and the list */
function renderStrip(){const c=curI(),n=draft.order.length,f=draft.order.filter(id=>nDone(draft.ex[id])&&!isPart(id)).length;$('#strip').innerHTML=draft.order.map((id,i)=>`<i class="${isPart(id)?'part':nDone(draft.ex[id])?'done':''}${i===c&&smode==='one'?' cur':''}"></i>`).join('');
  $('#strip').setAttribute('aria-label',`${f} of ${n} exercises done. Tap to ${smode==='one'?'see every exercise':'go back to the exercise'}`);syncGo()}
const xSub=(id,x,n,all)=>{const e=info(id),w=num((x.sets.find(t=>!t.d)||x.sets[0]||{}).w);return x.max?'Single attempts':all?`${n} set${n>1?'s':''} done`:n?`${n} of ${x.sets.length} sets done`:`${x.sets.length} × ${e.lo===e.hi?e.lo:`${e.lo}–${e.hi}`}${w>0?`, ${esc(fmt(w))} kg`:''}`};
function renderXList(){const c=curI(),ip=inProg();$('#xrows').innerHTML=draft.order.map((id,i)=>{const x=draft.ex[id],n=x.sets.filter(t=>t.d).length,all=n&&n>=x.sets.length;return`<button class="xr${all?' done':''}${i===c?' cur':''}${id===ip?' now':''}" data-k="${i}" style="--k:${i};--mc:${mcol(info(id).m)}"><span class="no">${all?CHECK:i+1}</span><span class="xt">${esc(info(id).name)}${x.max?' max test':''}<small>${xSub(id,x,n,all)}</small></span><i class="chev" aria-hidden="true"></i></button>`}).join('')||'<p class="sub">Nothing planned for this day. Add exercises in Plan, or add one for today below.</p>'}
function fitPager(anim){
  const cs=$('#cards'),pg=$('#pager'),c=curI(),p=cs.children[c];
  if(!anim){cs.classList.add('drag');pg.style.transition='none'}
  cs.style.transform=`translateX(${-c*100}%)`;pg.style.height=p?p.offsetHeight+'px':'auto';
  if(!anim)requestAnimationFrame(()=>{cs.classList.remove('drag');pg.style.transition=''});
}
/* rows change size when a set is ticked (a ticked set is shorter); measure before, then ease each row from its old height to its new one */
const rowHs=c=>{const m={};c.querySelectorAll('.sets .set').forEach(r=>{const b=r.querySelector('.sv b');m[r.dataset.j]=[r.offsetHeight,b?parseFloat(getComputedStyle(b).fontSize):0]});return m};
function flipRows(c,old){if(!c||reduced())return;let any=false;
  c.querySelectorAll('.sets .set').forEach(r=>{const o=old[r.dataset.j];if(!o)return;const h=r.offsetHeight;if(Math.abs(h-o[0])<1)return;any=true;
    const opt={duration:280,easing:'cubic-bezier(.3,.8,.25,1)'};
    if(h>o[0])r.animate([{height:o[0]+'px',overflow:'hidden'},{height:h+'px',overflow:'hidden'}],opt);else r.animate([{height:o[0]+'px'},{height:h+'px'}],opt);
    r.querySelectorAll('.sv b').forEach(b=>{const f=parseFloat(getComputedStyle(b).fontSize);if(o[1]&&f&&Math.abs(f-o[1])>.5)b.animate([{transform:`scale(${o[1]/f})`},{transform:'none'}],opt)})});
  if(any)trackH(c,320)}
/* while a panel inside the card opens or closes, the pager's height follows it frame by frame */
function trackH(c,ms=380){const pg=$('#pager'),t0=performance.now();pg.style.transition='none';
  /* the card may be redrawn meanwhile (a quick second tap): follow the new one */
  const f=()=>{if(!c.isConnected)c=$('#cards').children[curI()]||c;pg.style.height=c.offsetHeight+'px';if(performance.now()-t0<ms)requestAnimationFrame(f);else pg.style.transition=''};requestAnimationFrame(f)}
function goEx(i,anim=true){const n=draft.order.length;if(!n)return;i=Math.max(0,Math.min(n-1,i));const ch=i!==curI();draft.cur=i;saveDraft();renderStrip();fitPager(anim);centreDb($('#cards').children[i],false);
  if(ch&&scrollY>0)scrollTo({top:0,behavior:reduced()?'auto':'smooth'})}
const markList=()=>document.body.classList.toggle('inlist',smode==='list'&&document.body.classList.contains('insess'));
/* inside a session: the exercise on screen, or the list */
const sessPane=()=>$(smode==='one'?'#pager':'#xlist');
/* The list and the exercise slide past each other. Both are the real thing, not copies, and nothing is redrawn on the way, so the phone only has to
   move two finished pictures. Tapping again halfway turns them round from where they are. If the page was scrolled, the title and bars ease back in. */
function setMode(m){
  if(m===smode)return;
  const dir=m==='one'?1:-1,W=document.documentElement.clientWidth,out=sessPane(),inn=$(m==='one'?'#pager':'#xlist'),box=$('#panes'),y=scrollY,
    xOf=el=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m41,mid=slideNow&&slideNow.mode?[xOf(out),xOf(inn)]:null;
  slideEnd();smode=m;if(m==='list')renderXList();inn.hidden=false;
  const cs=[...$('#cards').children],done=()=>{out.hidden=true;out.inert=false;out.classList.remove('leave');out.style.top='';box.style.clipPath='';cs.forEach(c=>{c.style.visibility=''})};
  if(m==='one'){fitPager(false);centreDb(cs[curI()],false,true)}
  markList();renderStrip();
  if(reduced()){done();scrollTo(0,0);return}
  out.inert=true;out.classList.add('leave');out.style.top=-y+'px';box.style.clipPath='inset(0 -100vw -100vh)';if(y)scrollTo(0,0);
  /* the exercises either side aren't on show, so they needn't be drawn */
  cs.forEach((c,i)=>{if(i!==curI())c.style.visibility='hidden'});
  const o={duration:SLIDE,easing:EASE,fill:'both'},X=v=>({transform:`translate3d(${v}px,0,0)`}),an=[out.animate([X(mid?mid[0]:0),X(-dir*W)],o),inn.animate([X(mid?mid[1]:dir*W),X(0)],o)];
  if(y){const h=Math.min(y,$('.top').offsetHeight);[$('.top'),$('#strip')].forEach(el=>an.push(el.animate([{transform:`translateY(${-h}px)`},{transform:'none'}],o)))}
  const me=slideNow={mode:true,host:{remove(){}},an,end:()=>{done();const p=sessPane();p.hidden=false}};an[0].onfinish=()=>{if(slideNow===me)slideEnd()}
}
function renderSession(dayAnim){
  ensure();const h=onHome();$('#home').hidden=!h;$('#sess').hidden=h;
  setHeader();
  if(h){renderHome();updBar();return}
  renderSummary();
  if(document.activeElement!==$('#note'))$('#note').value=draft.note||'';
  renderDraftPhotos();
  renderNotice();renderEst();
  document.body.style.setProperty('--dc',COL[draft.day]||'var(--teal)');
  const cs=$('#cards');cs.style.setProperty('--c',COL[draft.day]||'var(--teal)');
  if(!draft.order.length)smode='list';
  cs.innerHTML=draft.order.map((id,i)=>card(id,i)).join('');[...cs.children].forEach(c=>centreDb(c,false));
  $('#pager').hidden=smode!=='one';$('#xlist').hidden=smode!=='list';renderXList();renderStrip();
  updBar();requestAnimationFrame(()=>fitPager(false));
}
function rerenderCard(id){const i=draft.order.indexOf(id),c=$('#cards').querySelector(`.card[data-id="${CSS.escape(id)}"]`);if(i<0||!c)return null;c.outerHTML=card(id,i);requestAnimationFrame(()=>fitPager(true));const nc=$('#cards').children[i];centreDb(nc,false);return nc}
function sizeHome(){const R=document.documentElement.style,b=$('#bar'),nv=!document.body.classList.contains('insess'),sh=b.classList.contains('show'),home=document.body.classList.contains('onhome');R.setProperty('--navv',nv?$('#nav').offsetHeight+'px':'0px');R.setProperty('--sbb',nv?'0px':'env(safe-area-inset-bottom,0px)');R.setProperty('--hh',$('.top').offsetHeight+'px');document.documentElement.classList.toggle('lock',home);requestAnimationFrame(()=>{R.setProperty('--bh',(sh?b.offsetHeight:0)+'px');if(home&&scrollY)scrollTo(0,0)})}
/* the big button under an exercise: completes the set in hand, then leads on to the next exercise, then to finishing */
function goState(){
  if(view!=='session'||smode!=='one'||!document.body.classList.contains('insess'))return null;const id=draft.order[curI()],x=draft.ex[id];if(!x)return null;
  const fj=focJ(x),j=x.sets[fj]&&!x.sets[fj].d?fj:x.sets.findIndex(t=>!t.d);if(j>=0)return x.max?null:{t:`Complete set ${j+1}`,go:()=>{
    if(focJ(x)!==j){delete x.f;rerenderCard(id)}const b=$('#cards').children[curI()].querySelector('.foc [data-a=tick]');if(b)b.click()}};
  const k=draft.order.findIndex(q=>draft.ex[q].sets.some(t=>!t.d));return k>=0?{t:'Next exercise',go:()=>goEx(k)}:{t:'Finish session',go:confirmFinish}}
function syncGo(){const g=goState(),n=doneCount(),bar=$('#bar');if(g)$('#goT').textContent=g.t;
  bar.classList.toggle('one',!!g);bar.style.setProperty('--c',COL[draft.day]||'var(--teal)');bar.classList.toggle('show',n>0||!!g);document.body.classList.toggle('hasbar',n>0||!!g);
  /* sets done out of sets planned: along the bottom of Finish when that's showing, else under the session time */
  const all=draft.order.reduce((a,id)=>a+draft.ex[id].sets.length,0);document.body.style.setProperty('--sp',all?Math.min(1,n/all):0);document.body.classList.toggle('finbar',n>0&&!g)}
$('#goSet').addEventListener('click',()=>{const g=goState();if(g)g.go()});
function updBar(){markList();const n=doneCount();syncGo();sizeHome();$('#finish').textContent=n?`Finish (${n} set${n>1?'s':''})`:'Finish session';tickRest()}
function tickRest(){
  if(!draft)return;{const t=draft.start&&draft.date===today()?Math.floor((Date.now()-draft.start)/1000):0;$('#elT').textContent=t>=3600?Math.floor(t/3600)+':'+pad2(Math.floor(t%3600/60))+':'+pad2(t%60):mmss(t)}const st=$('#stime');
  st.textContent=draft.start&&draft.date===today()?`Started ${new Date(draft.start).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}, ${Math.round((Date.now()-draft.start)/60000)} min in.`:'';
  const el=draft.lastTick?Math.floor((Date.now()-draft.lastTick)/1000):-1;
  $('#goSet').classList.toggle('resting',el>=0&&el<=1200);$('#goR').textContent=el<0||el>1200?'':el>=((draft.lastEx&&info(draft.lastEx).rest)||120)?`Rested, ${mmss(el)}`:`Rest ${mmss(el)} of ${mmss((draft.lastEx&&info(draft.lastEx).rest)||120)}`;
  if(el<0||el>1200){$('#bar').style.setProperty('--rp',0);$('#rest').textContent='0:00';$('#restT').textContent='rest';$('#bar').classList.remove('ready');return}
  const tgt=(draft.lastEx&&info(draft.lastEx).rest)||120;
  $('#rest').textContent=mmss(el);$('#restT').textContent=el>=tgt?'Rested. Next set.':`of ${mmss(tgt)} rest`;$('#bar').classList.toggle('ready',el>=tgt);$('#bar').style.setProperty('--rp',Math.min(1,el/tgt));
}
function burst(c){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const rc=c.getBoundingClientRect(),W=rc.width,H=rc.height,cols=['var(--c)','var(--c)','var(--c)','var(--good)','#ffd23f','var(--ink)'];let h='';
  for(let i=0;i<30;i++){const side=i%4,t=Math.random();const x=side===0?t*W:side===1?W:side===2?t*W:0,y=side===0?0:side===1?t*H:side===2?H:t*H;
    const ang=Math.atan2(y-H/2,x-W/2)+(Math.random()-.5)*.9,d=40+Math.random()*70;
    h+=`<i class="pp${i%3?'':' sq'}" style="left:${rc.left+x}px;top:${rc.top+y}px;--c:${getComputedStyle(c).getPropertyValue('--c')};--s:${5+Math.random()*6}px;--pc:${cols[i%cols.length]};--dx:${Math.cos(ang)*d}px;--dy:${Math.sin(ang)*d}px;--rot:${Math.random()*360}deg;--t:${650+Math.random()*450}ms"></i>`}
  const fx=$('#fx'),box=document.createElement('div');box.innerHTML=h;fx.append(box);setTimeout(()=>box.remove(),1300);
}
function flash(row,k){const i=row.querySelector(`[data-k="${k}"]`);i.parentElement.classList.add('need');i.focus();setTimeout(()=>i.parentElement.classList.remove('need'),1400);toast(k==='w'?'Enter the weight first (0 for bodyweight)':'Enter your reps first')}

/* a session ends when it's saved, or at its last ticked set if it was left open for more than 20 minutes after that */
const sessEnd=()=>{const l=Math.max(0,...Object.values(draft.ex).flatMap(x=>x.sets.filter(t=>t.d&&t.at).map(t=>t.at))),n=Date.now();return l&&n-l>12e5?l:n};
const sessMins=()=>{const m=draft.start?sessEnd()-draft.start:-1;return m>=0&&m<6*36e5?Math.max(1,Math.round(m/6e4)):null};
