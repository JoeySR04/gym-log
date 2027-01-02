/* The training rules: progress, session length, monthly swaps, max tests and setting up a session. */
/* ---------- history and progression ---------- */
const bwOnly=sets=>sets.every(t=>!(num(t.w)>0));
/* How good a session was. Everything that says better, worse or by how much uses this.
   - Working up the rep range is the way to the next weight, so the whole range is worth one weight step (Joey, 1 Jan 2027): on 6–12,
     going from 6 to 8 reps is 2/6 of a step. At 60 kg with 2.5 kg steps (4.2%) that's about +1.4%.
   - A weight counts once its best set reaches the bottom of the rep range. Then any heavier weight still beats any lighter one (Joey, Dec 2026):
     the rep credit never quite reaches a whole step.
   - The credit is shared over the best three sets at that weight, a set not done or under the range earning next to nothing. So an extra set,
     or a go at something heavier that fell short, can't pull a session down. Adding a short set to the same best set leaves it level, not down.
   - If no weight got there, it's what the lift is worth at the bottom of the range by estimated max, so a heavy miss isn't a gain.
   - Bodyweight lifts add the share of an average (75 kg) body the lift moves, so 5 kg on a knee raise isn't an endless improvement on 0 kg.
     Between two sessions with no added weight the change is in average reps per set (see exChange).
*/
const BODY={dips:75,pullup:75,chinup:75,pushup:48,tridip:48},bodyOf=id=>BODY[id]||30;
const repPart=(r,lo,hi)=>r<lo?.01*r/lo:hi>lo?.01+.98*(Math.min(hi,r)-lo)/(hi-lo):.99;
const repCredit=(rs,lo,hi)=>rs.map(r=>repPart(r,lo,hi)).sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b,0)/3;
function score(sets,e,bw){
  if(bw){const b=bodyOf(e.id);sets=sets.map(t=>({w:b+Math.max(0,num(t.w)||0),r:t.r}))}
  const by={};sets.forEach(t=>{const r=num(t.r);if(r>0){const w=Math.max(0,num(t.w)||0);(by[w]=by[w]||[]).push(r)}});
  const ws=Object.keys(by).map(w=>{const rs=by[w];return{w:+w,rs,max:Math.max(...rs)}});if(!ws.length)return 0;
  const {lo,hi,inc}=e;
  const ok=ws.filter(x=>x.w>0&&x.max>=lo);
  if(ok.length)return Math.max(...ok.map(x=>x.w+inc*repCredit(x.rs,lo,hi)));
  return Math.max(...ws.map(x=>x.w*(1+x.max/30)/(1+lo/30)))}
function hist(id){
  const out=[],inf=info(id);
  for(let i=sessions.length-1;i>=0;i--){const s=sessions[i];const e=s.entries.find(x=>x&&x.id===id);
    if(e&&Array.isArray(e.sets)&&e.sets.length){const best=e.sets.reduce((a,b)=>e1(b)>e1(a)?b:a),top=Math.max(...e.sets.map(t=>num(t.w)||0)),reps=e.sets.filter(t=>(num(t.w)||0)===top).reduce((a,t)=>a+(num(t.r)||0),0);out.push({lo:inf.lo,date:s.date,e1:e1(best),best,top,reps,sets:e.sets})}}
  /* bodyweight if it ever was done with no weight; judged over the whole history so every session is on one scale */
  const bw=out.some(p=>bwOnly(p.sets));out.forEach(p=>{p.bw=bw;if(bw){const b=bodyOf(id),v=t=>e1({w:b+(num(t.w)||0),r:t.r});p.best=p.sets.reduce((a,t)=>v(t)>v(a)?t:a)}p.sc=score(p.sets,inf,bw);p.avg=p.sets.reduce((a,t)=>a+(num(t.r)||0),0)/p.sets.length});
  return out;
}
const better=(a,b)=>a.sc>b.sc+1e-9||(a.bw&&Math.abs(a.sc-b.sc)<1e-9&&a.avg>b.avg+1e-9);
/* the best session of the last 4 weeks, judged like all progress (weight first, then reps); on a tie, the latest */
const best4=h=>h.filter(p=>ago(p.date)<28).reduce((a,p)=>!a||!better(a,p)?p:a,null);
function stall(h){let ref=null,since=0,prev=null;for(const p of h){if(prev&&p.top<prev.top*.93){ref=p;since=0}else if(!ref||better(p,ref)){ref=p;since=0}else since++;prev=p}return since}
/* Learning: a lift that's new to you jumps for the first few weeks whatever you do. While a lift is set to learn, its first LEARN sessions are
   the run-in: no percentage until they're done, then change is measured from the last of them. On by default for abs and Bulgarian split
   squats (Joey, Dec 2026); the switch is on each lift's page. */
const LEARN=6;let learn=LS.get('gl2.learn');if(!learn||typeof learn!=='object'||Array.isArray(learn))learn={};
const learns=id=>learn[id]??(id==='bss'||muscleOf(id)==='abs'),learning=(id,h)=>learns(id)&&h.length>0&&h.length<=LEARN;
function exChange(id,W){let h=hist(id);if(learns(id))h=h.slice(LEARN-1);h=h.filter(p=>ago(p.date)<W*7);if(h.length<2)return null;
  const p=h[0],q=h[h.length-1],k=p.bw&&bwOnly(p.sets)&&bwOnly(q.sets)?'avg':'sc';return p[k]>0?(q[k]-p[k])/p[k]:null}
const pct=c=>c===null?'–':Math.abs(c)<.0005?'0.0%':(c>0?'+':c<0?'−':'')+(Math.abs(c*100)<10?Math.abs(c*100).toFixed(1):Math.round(Math.abs(c*100)))+'%';
const cstat=c=>c===null?['nodata','Too early']:c>=.0005?['rising','Rising']:c<=-.0005?['dropping','Dropping']:['holding','Holding'];
/* the one label for a lift, on every screen: stalled if the last 3 sessions beat nothing, else which way it moved over the period */
const isStalled=h=>h.length>=2&&stall(h)>=3,exStat=(id,h,c)=>learning(id,h)?['learn','Learning']:isStalled(h)?['stalled','Stalled']:cstat(c);
const setTxt=(p,t)=>p.bw&&!(num(t.w)>0)?`${t.r} reps`:`${fmt(num(t.w))} kg × ${t.r}`;

/* next weight up, and about 10% down. Dumbbells land on a pair that's on the rack; a drop is always at least one step below. */
const onRack=(ex,w,ok)=>rackList(ex).filter(ok).reduce((a,k)=>a===null||Math.abs(k-w)<Math.abs(a-w)?k:a,null);
const stepUp=(ex,top)=>(isDb(ex)?onRack(ex,top+ex.inc,k=>k>top):null)??top+ex.inc;
const stepDown=(ex,top)=>isDb(ex)?onRack(ex,top*.9,k=>k<top)??0:Math.min(Math.round(top*.9/ex.inc),Math.ceil(top/ex.inc-1e-9)-1)*ex.inc;
function suggest(ex,n){
  const h=hist(ex.id);
  if(!h.length){const bw=ex.eq==='Bodyweight';return{kind:'new',head:'First time.',msg:bw?`Bodyweight: log 0 kg and aim for ${ex.lo}–${ex.hi} reps.`:`Pick a weight you can lift for ${ex.lo}–${ex.hi} reps, stopping 1–2 reps short of failure.`,sets:rep(n,()=>({w:bw?'0':'',r:String(ex.lo)}))}}
  const last=h[h.length-1].sets,top=Math.max(...last.map(s=>num(s.w)||0)),first=last.slice(0,Math.min(n,last.length));
  /* 'every set' needs at least two of them: one good set and going home isn't a reason to add weight */
  if(last.length>=Math.min(2,ex.sets)&&first.every(s=>(num(s.w)||0)===top&&num(s.r)>=ex.hi)){
    if(top===0)return{kind:'up',head:'Make it harder.',msg:`You hit ${ex.hi} on every set at bodyweight. Slow the reps right down or hold a light dumbbell (log its weight), and aim for ${ex.lo}+ reps.`,sets:rep(n,()=>({w:'0',r:String(ex.lo)}))};
    const w=stepUp(ex,top);
    return{kind:'up',head:'Add weight.',msg:`You hit ${ex.hi} on every set. Today: ${fmt(w)} kg, aim for ${ex.lo}+ reps.`,sets:rep(n,()=>({w:fmt(w),r:String(ex.lo)}))};
  }
  const sets=rep(n,i=>{const s=last[i]||last[last.length-1];return{w:fmt(num(s.w)),r:String(s.r),p:s.p}});
  const st=stall(h);
  if(st>=3&&top===0)return{kind:'stall',head:`Stalled ${st} sessions.`,msg:'Slow the reps down, pause at the hardest point, or swap the variation.',sets};
  if(st>=3){const w=stepDown(ex,top);return{kind:'stall',head:`Stalled ${st} sessions.`,msg:w>0?`Drop to ${fmt(w)} kg and build back up, or swap the variation.`:'Slow the reps down, or swap the variation.',sets}}
  const tot=first.reduce((a,s)=>a+(num(s.r)||0),0);
  return{kind:'beat',head:'Beat last time.',msg:`Same weight, more than ${tot} total reps. One extra rep on any set counts.`,sets};
}

/* ---------- session length: estimate and auto-adjust to ~60 min ---------- */
const WORK=40,CHG=60,TARGET=60,HI=65,LO=55;
const estSec=items=>items.reduce((a,it)=>a+it.n*(WORK+it.e.rest)+CHG,0);
function pace(){
  const r=[];
  for(const s of sessions.slice(0,8)){if(!(s.mins>0)||(s.max||[]).length)continue;const items=s.entries.map(e=>({e:info(e.id),n:(e.sets||[]).length})).filter(i=>i.n);const est=estSec(items);if(est>300)r.push(s.mins*60/est)}
  if(!r.length)return 1;r.sort((a,b)=>a-b);const m=r[Math.floor(r.length/2)];return Math.min(1.8,Math.max(.6,m));
}
/* extra = minutes already spoken for by a max test: then every lift can lose sets, and the last ones are left out until the day fits */
function adjust(day,extra=0){
  const k=pace(),items=day.ex.map(e=>({e,n:e.sets})),min=()=>extra+k*estSec(items)/60;let g=0;
  while(min()>HI&&g++<40){let changed=false;for(let i=items.length-1;i>(extra?-1:0)&&min()>HI;i--){if(items[i].n>2){items[i].n--;changed=true}}if(!changed)break}
  const out=[];while(extra&&min()>HI&&items.length>2)out.unshift(items.pop());
  for(let i=0;i<items.length&&min()<LO;i++){const it=items[i];if(it.e.m!=='abs'&&info(it.e.id).m!=='abs'&&it.n<5){it.n++}}
  const notes=items.filter(it=>it.n!==it.e.sets).map(it=>`${it.n>it.e.sets?'+':'−'}${Math.abs(it.n-it.e.sets)} set${Math.abs(it.n-it.e.sets)>1?'s':''} ${it.e.name}`).concat(out.map(it=>`no ${it.e.name}`));
  return{counts:Object.fromEntries(items.map(it=>[it.e.id,it.n])),notes,mins:Math.round(min()),k};
}

/* ---------- monthly barbell swap and one-rep-max tests (Joey, 23 Dec 2026) ----------
   Dumbbell bench is the main bench and Romanian deadlift the main hinge. Once it's been SWAPGAP days since the barbell version was last done,
   it takes the main lift's place for one session; 24 days, because the next Push or Legs day can be up to a week later and it has to happen monthly.
   Each max is tested every 3 months. The first tests start a month apart, and a lift needs two normal sessions first.
   Attempts are saved on the session as max:[{id,name,tries:[{w,ok,at}]}], never in entries, so they can't count as bad sets in normal progress. */
const SWAPS=[{out:'dbbench',in:'bbbench'},{out:'rdl',in:'deadlift'}],SWAPGAP=24;
const MAXL=[{id:'squat',name:'Back squat',off:0},{id:'bbbench',name:'Barbell bench',off:1},{id:'deadlift',name:'Deadlift',off:2}],MAXTRIES=5,MAXMINS=25,MAXGAP=14;
let maxes=LS.get('gl2.max');const maxNew=!maxes||!/^\d{4}-\d\d-\d\d$/.test(maxes.start);if(maxNew){maxes={start:today()};LS.set('gl2.max',maxes)}
const maxOf=id=>MAXL.find(l=>l.id===id),swapFor=id=>SWAPS.find(w=>w.in===id);
const addMonths=(d,n)=>{const [y,m,x]=dparts(d),last=new Date(y,m+n,0).getDate();return ymd(new Date(y,m-1+n,Math.min(x,last)))};
const triesOf=(ss,id)=>((ss.max||[]).find(m=>m.id===id)||{}).tries||[];
/* tested maxes, oldest first: the heaviest attempt made that day. A day with nothing made isn't a test */
function maxHist(id){return sessions.map(ss=>({date:ss.date,tries:triesOf(ss,id)})).filter(t=>t.tries.some(a=>a.ok)).map(t=>({...t,top:Math.max(...t.tries.filter(a=>a.ok).map(a=>a.w))})).reverse()}
const maxDue=id=>{const h=maxHist(id);return h.length?addMonths(h[h.length-1].date,3):addMonths(maxes.start,maxOf(id).off)};
const maxReady=id=>hist(id).length>=2;
/* the plan day a lift belongs to: where it is, or where the lift it stands in for is */
const maxDay=id=>{const w=swapFor(id),has=x=>plan.days.find(d=>d.ex.some(e=>e.id===x));return has(id)||(w&&has(w.out))||null};
/* the one lift to offer on this day: due, practised, most overdue first, and never within two weeks of another max test */
function maxOffer(dayId){
  if(sessions.some(ss=>(ss.max||[]).length&&ago(ss.date)<MAXGAP))return null;
  return MAXL.map(l=>({...l,due:maxDue(l.id)})).filter(l=>l.due<=today()&&(maxDay(l.id)||{}).id===dayId&&maxReady(l.id)).sort((a,b)=>a.due.localeCompare(b.due))[0]||null}
/* the latest tested max on a given day, if it was within 12 weeks of it */
const tested=(id,d=today())=>{const t=maxHist(id).filter(q=>q.date<=d&&dnum(d)-dnum(q.date)<84).pop();return t?t.top:0};
/* best guess at today's max, from normal sets of 10 reps or fewer in the last 12 weeks (else the latest session).
   Never below a recent tested max: a weight that's really been lifted beats a formula */
function estMax(id){
  const h=hist(id),t=tested(id);if(!h.length)return t||null;const rec=h.filter(x=>ago(x.date)<84);return Math.max(t,estOf((rec.length?rec:h.slice(-1)).flatMap(x=>x.sets))||0)||null}
function estOf(all){const low=all.filter(t=>num(t.r)<=10),v=Math.max(...(low.length?low:all).map(t=>e1({w:t.w,r:Math.min(10,num(t.r)||0)})));return v>0?v:null}
const r25=w=>Math.max(BAR,Math.round(w/2.5)*2.5);
/* what to plan the attempts around: the estimate, but no more than 5% past the last tested max, and never below it */
function maxBase(id){const e=estMax(id),h=maxHist(id),t=h.length?h[h.length-1].top:0;return t?Math.max(t,Math.min(e||t,t*1.05)):e||0}
const warmUps=b=>[[.4,8],[.55,5],[.7,3],[.85,1]].map(([k,n])=>[r25(b*k),n]).filter(([w],i,a)=>!i||w>a[i-1][0]);
/* next attempt: up about 5%, then 2.5%; once one is missed, halfway back. Null when there's no weight left to try in between */
function nextTry(tries,b){
  const made=Math.max(0,...tries.filter(t=>t.ok).map(t=>t.w)),miss=Math.min(Infinity,...tries.filter(t=>!t.ok&&t.w>made).map(t=>t.w));
  if(!tries.length)return r25(b*.92);
  if(!made)return miss>BAR?Math.min(miss-2.5,r25(miss*.93)):null;
  if(miss<Infinity){const m=Math.floor((made+miss)/2/2.5)*2.5,w=m>made?m:made+2.5;return w<miss?w:null}
  return Math.max(made+2.5,r25(made*(tries.length===1?1.05:1.025)))}
/* today's exercises: the plan, with a barbell swap if one is due, or the lift being tested taken out of its normal place */
function dayEx(d,maxId){
  if(maxId){const w=swapFor(maxId),own=d.ex.some(e=>e.id===maxId);return d.ex.filter(e=>e.id!==(own||!w?maxId:w.out)).map(e=>({...e}))}
  return d.ex.map(e=>{const w=SWAPS.find(q=>q.out===e.id);if(!w||d.ex.some(q=>q.id===w.in))return e;
    const last=sessions.find(ss=>ss.entries.some(q=>q.id===w.in)||triesOf(ss,w.in).length);
    return last&&ago(last.date)<SWAPGAP?e:{...info(w.in),sets:e.sets,mon:w.out}})}

/* ---------- draft ---------- */
function fresh(id,n){const e=info(id),c=n||e.sets,s=suggest(e,c);return{name:e.name,auto:true,sets:s.sets.map(x=>({w:x.w,r:x.r,d:false,...(Array.isArray(x.p)?{p:x.p.slice()}:{})}))}}
function nextDay(){const ids=plan.days.map(d=>d.id),s=sessions[0];if(!s)return ids[0];const i=ids.indexOf(s.day);return ids[(i+1)%ids.length]}
function newDraft(dayId,maxId){const d=dayOf(dayId),day=dayEx(d,maxId),a=adjust({...d,ex:day},maxId?MAXMINS:0),list=day.filter(e=>a.counts[e.id]),ex={},order=list.map(e=>e.id);
  list.forEach(e=>{ex[e.id]=fresh(e.id,a.counts[e.id]);if(e.mon){ex[e.id].from=e.mon;ex[e.id].mon=true}});
  if(maxId){const b=maxBase(maxId);ex[maxId]={name:info(maxId).name,auto:false,max:true,base:b,sets:[{w:b?fmt(nextTry([],b)):'',r:'1',d:false}]};order.unshift(maxId)}
  return{day:d.id,date:today(),start:null,lastTick:null,lastEx:null,note:'',order,ex,adj:a.notes,upd:Date.now()}}
function ensure(){if(!okDraft(draft))draft=newDraft(nextDay());if(!plan.days.some(d=>d.id===draft.day))draft=newDraft(plan.days[0].id)}
const doneCount=()=>draft&&draft.ex?Object.values(draft.ex).reduce((a,x)=>a+x.sets.filter(s=>s.d).length,0):0;
const untouched=()=>draft&&draft.order.every(k=>draft.ex[k].auto)&&!doneCount();
function refreshDraft(){if(untouched()){const keep=draft.date;draft=newDraft(draft.day);draft.date=keep;saveDraft()}}
function checkStale(){ensure();if(draft.date!==today()){if(doneCount()>0)stale=true;else{draft=newDraft(nextDay());stale=false}}}
function saveDraft(){draft.upd=Date.now();LS.set('gl2.draft',draft)}
function todayMins(){const mx=draft.order.some(id=>draft.ex[id].max),items=draft.order.filter(id=>!draft.ex[id].max).map(id=>({e:info(id),n:draft.ex[id].sets.length}));return Math.round((mx?MAXMINS:0)+pace()*estSec(items)/60)}
