/* The Plan screen. */
/* ---------- plan view ---------- */
const planSub=e=>`${(MUS[info(e.id).m]||['Other'])[0]} · +${fmt(e.inc)} kg · ${mmss(e.rest)} rest`,planAmt=e=>`${e.sets} × ${e.lo}–${e.hi}`;
function renderPlan(){
  if(!planDay||!plan.days.some(d=>d.id===planDay))planDay=draft?draft.day:plan.days[0].id;
  const seg=$('#planSeg');
  if([...seg.querySelectorAll('button')].map(b=>b.dataset.pd).join()!==plan.days.map(d=>d.id).join()){seg.querySelectorAll('button').forEach(b=>b.remove());seg.insertAdjacentHTML('beforeend',plan.days.map(d=>`<button data-pd="${esc(d.id)}">${esc(d.short)}</button>`).join(''))}
  seg.style.setProperty('--c',COL[planDay]||'var(--teal)');seg.style.setProperty('--son','var(--onc)');setSeg(seg,`[data-pd="${CSS.escape(planDay)}"]`);
  const d=dayOf(planDay);if(view==='plan')setHeader();
  const F=[['sets','Sets'],['lo','Reps min'],['hi','Reps max'],['inc','+ kg'],['rest','Rest (s)']];
  $('#plist').innerHTML=d.ex.map((e,i)=>{const m=info(e.id).m;return`<div class="pc${openPlan===e.id?' open':''}" data-i="${i}" style="--c:${COL[planDay]};--mc:${mcol(m)}"><button data-pa="toggle" aria-expanded="${openPlan===e.id}"><span class="no" style="--c:${mcol(m)}">${i+1}</span><span class="pn"><b>${esc(e.name)}</b><small>${planSub(e)}</small></span><span class="amt">${planAmt(e)}</span><span class="chev">▶</span></button>
<div class="gl"><div><div class="pbody"><div class="pnum">${F.map(([f,l])=>`<label>${l}<input data-f="${f}" inputmode="decimal" value="${esc(e[f])}"></label>`).join('')}</div><label class="ptip">Tip<input data-f="tip" value="${esc(e.tip||'')}"></label>
<div class="pact"><button data-pa="up" aria-label="Move up">↑</button><button data-pa="down" aria-label="Move down">↓</button><button data-pa="replace">Replace</button><button data-pa="rm" class="rm">Remove</button></div></div></div></div></div>`}).join('')||'<p class="sub">No exercises yet.</p>';
  renderData();
}
/* exercises for one muscle group always sit together; groups keep the order they first appear in */
function groupDay(d){const ms=[];d.ex.forEach(e=>{const m=info(e.id).m||'other';if(!ms.includes(m))ms.push(m)});const out=ms.flatMap(m=>d.ex.filter(e=>(info(e.id).m||'other')===m));const ch=out.some((e,i)=>e!==d.ex[i]);d.ex=out;return ch}
/* up/down: within a group swap two lifts; at a group's edge the whole group moves past the next one */
function moveEx(d,i,dir){const j=i+dir;if(j<0||j>=d.ex.length)return false;const M=k=>info(d.ex[k].id).m||'other';
  if(M(i)===M(j)){[d.ex[i],d.ex[j]]=[d.ex[j],d.ex[i]];return true}
  const blk=m=>{const a=d.ex.findIndex(e=>(info(e.id).m||'other')===m);let b=a;while(b+1<d.ex.length&&M(b+1)===m)b++;return[a,b]};
  const [a1,b1]=blk(M(i)),[a2,b2]=blk(M(j)),lo=Math.min(a1,a2),first=a1<a2?[a1,b1]:[a2,b2],second=a1<a2?[a2,b2]:[a1,b1];
  d.ex.splice(lo,second[1]-lo+1,...d.ex.slice(second[0],second[1]+1),...d.ex.slice(first[0],first[1]+1));return true}
let pt;
function planChanged(msg){savePlan();refreshDraft();clearTimeout(pt);pt=setTimeout(()=>{if(msg)toast(msg)},300)}
const planNb=dx=>{const i=plan.days.findIndex(d=>d.id===planDay),n=dx<0?i+1:i-1;return plan.days[n]&&plan.days[n].id};
function planTo(id,dir){planDay=id;openPlan=null;renderPlan();const l=$('#plist');if(dir&&!reduced())l.animate([{transform:`translateX(${dir*60}px)`,opacity:0},{transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.3,.8,.25,1)'});else again(l,'view-in')}
{let sw=null;const L=$('#plist');
 L.addEventListener('touchstart',e=>{if(e.touches.length!==1||e.target.closest('input,select,textarea')){sw=null;return}const t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now(),dir:0,dx:0}},{passive:true});
 L.addEventListener('touchmove',e=>{if(!sw)return;const t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;
   if(!sw.dir){if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.4){if(!planNb(dx)){sw=null;return}sw.dir=1}else if(Math.abs(dy)>12){sw=null;return}else return}
   e.preventDefault();sw.dx=planNb(dx)?dx:dx*.2;L.style.transition='none';L.style.transform=`translateX(${sw.dx}px)`;L.style.opacity=String(1-Math.min(.6,Math.abs(sw.dx)/L.clientWidth))},{passive:false});
 const end=()=>{if(!sw)return;const s2=sw;sw=null;if(!s2.dir)return;const W=L.clientWidth,v=Math.abs(s2.dx)/Math.max(1,Date.now()-s2.t),nb=planNb(s2.dx);
   L.style.transition='transform .22s ease,opacity .22s ease';
   if(nb&&(Math.abs(s2.dx)>W*.25||(v>.45&&Math.abs(s2.dx)>40))){L.style.transform=`translateX(${s2.dx<0?-W:W}px)`;L.style.opacity='0';setTimeout(()=>{L.style.transition='';L.style.transform='';L.style.opacity='';planTo(nb,s2.dx<0?1:-1)},200)}
   else{L.style.transform='';L.style.opacity='';setTimeout(()=>{L.style.transition=''},230)}};
 L.addEventListener('touchend',end,{passive:true});L.addEventListener('touchcancel',end,{passive:true});}
$('#planSeg').addEventListener('click',e=>{const b=e.target.closest('[data-pd]');if(!b||b.dataset.pd===planDay)return;planDay=b.dataset.pd;openPlan=null;renderPlan();again($('#plist'),'view-in')});
$('#plist').addEventListener('click',e=>{
  const b=e.target.closest('[data-pa]');if(!b)return;const r=b.closest('.pc'),d=dayOf(planDay),i=+r.dataset.i,ex=d.ex[i],a=b.dataset.pa;
  if(a==='toggle'){const open=!r.classList.contains('open');openPlan=open?ex.id:null;document.querySelectorAll('.pc.open').forEach(x=>{if(x!==r)x.classList.remove('open')});r.classList.toggle('open',open);b.setAttribute('aria-expanded',String(open));return}
  if(a==='up'||a==='down'){if(moveEx(d,i,a==='up'?-1:1)){planChanged();renderPlan()}return}
  if(a==='rm'){if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Tap again to remove';setTimeout(()=>{b.classList.remove('arm');b.textContent='Remove'},3500);return}d.ex.splice(i,1);openPlan=null;planChanged(`Removed ${ex.name}. Its history is kept.`);renderPlan();return}
  if(a==='replace'){picker(`Replace ${ex.name}`,info(ex.id).m,new Set(d.ex.map(x=>x.id)),nid=>{const n=info(nid);d.ex[i]=okEx({...n,sets:ex.sets,id:nid,name:n.name,m:n.m});groupDay(d);openPlan=nid;planChanged(`Replaced with ${n.name}`);renderPlan()})}
});
$('#plist').addEventListener('change',e=>{const i=e.target,f=i.dataset.f;if(!f)return;const r=i.closest('.pc'),d=dayOf(planDay),k=+r.dataset.i,ex=d.ex[k];const nx=okEx({...ex,[f]:i.value});d.ex[k]=nx;planChanged('Saved');r.querySelector('.pn small').textContent=planSub(nx);r.querySelector('.amt').textContent=planAmt(nx)});
$('#planAdd').addEventListener('click',()=>{const d=dayOf(planDay);picker(`Add to ${d.short}`,null,new Set(d.ex.map(x=>x.id)),nid=>{const n=info(nid);const ne=okEx({...n,sets:3,id:nid}),at=d.ex.map(x=>info(x.id).m).lastIndexOf(n.m);d.ex.splice(at<0?d.ex.length:at+1,0,ne);openPlan=nid;planChanged(`Added ${n.name}`);renderPlan();const l=$('#plist').querySelector(`.pc[data-i="${d.ex.indexOf(ne)}"]`);if(l){l.classList.add('new');l.scrollIntoView({behavior:'smooth',block:'center'})}})});
$('#resetPlan').addEventListener('click',e=>{const b=e.target;if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Tap again to restore it';setTimeout(()=>{b.classList.remove('arm');b.textContent='Restore my original plan'},3500);return}plan=clone(DEF);plan.days.forEach(groupDay);openPlan=null;planChanged('Original plan restored');renderPlan()});
