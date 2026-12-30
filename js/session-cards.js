/* Draws one exercise: barbell plates, dumbbell rack and set rows. */
/* ---------- session view ---------- */
/* plates in a typical gym, per side; colours follow competition plates */
const PLATES=[[25,'#f43627',90,15],[20,'#2a77f7',90,14],[15,'#ffd000',90,13],[10,'#1bd13c',90,12],[5,'#f4f4ef',90,11],[2.5,'#a3231a',42,7],[1.25,'#b9bdc1',34,6]];
const BAR=20;
const isBar=e=>e.eq==='Barbell',isDb=e=>e.eq==='Dumbbell';
/* plates on one side. p = the plates the user actually put on, collar outwards; used as long as it still fits the weight.
   Without it (weight typed, or changed with + and −) the fewest plates that make the weight. */
function loadOf(w,p){const per=(w-BAR)/2,out=[];let r=per;if(!(per>0))return{out,left:0};
  if(Array.isArray(p)&&p.length){const own=p.map(k=>PLATES.find(q=>q[0]===k)),left=Math.round((per-p.reduce((a,b)=>a+b,0))*1000)/1000;if(own.every(Boolean)&&left>=0&&left<1.25)return{out:own,left}}
  for(const p of PLATES){while(r>=p[0]-1e-9){out.push(p);r=Math.round((r-p[0])*1000)/1000}}return{out,left:r}}
const sideTxt=(w,p)=>{const {out,left}=loadOf(w,p);if(!(w>BAR))return w>0&&w<BAR?'Lighter than the 20 kg bar':'Just the 20 kg bar';const g=[];out.forEach(p=>{const l=g[g.length-1];if(l&&l[0]===p[0])l[1]++;else g.push([p[0],1])});return'Each side: '+g.map(([k,n])=>(n>1?n+'×':'')+fmt(k)).join(' + ')+(left>0?` + ${fmt(left)} not in plates`:'')};
/* side view of an Olympic bar to scale-ish: sleeves are the outer fifth each side, plates load from the collar outwards.
   The bar is drawn as SVG; the plates are boxes on top of it so they can carry the same grain finish as the session cards. */
function barSVG(w,p){
  const {out}=loadOf(w,p),W=340,H=110,cy=55,cl=70,cr=W-70,k=Math.min(1,62/Math.max(1,out.reduce((a,p)=>a+p[3],0)));let xl=cl,xr=cr,h='';
  const plate=(x,p,side,last)=>`<i class="pl"${last?' data-last="1"':''} data-side="${side}" style="--s:${p[1]};left:${x/W*100}%;top:${(cy-p[2]/2)/H*100}%;width:${p[3]*k/W*100}%;height:${p[2]/H*100}%"></i>`;
  out.forEach((p,i)=>{const last=i===out.length-1,pw=p[3]*k;xl-=pw;h+=plate(xl,p,'l',last)+plate(xr,p,'r',last);xr+=pw});
  return`<div class="bbsvg" data-a="unplate" role="img" aria-label="${esc(fmt(w))} kg on the bar. Tap either end to take off the outer plates, or the middle to hide the plate buttons."><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect x="6" y="${cy-7}" width="${cl-6}" height="14" rx="2.5" fill="#6b7277"/><rect x="${cr}" y="${cy-7}" width="${W-6-cr}" height="14" rx="2.5" fill="#6b7277"/><rect x="${cl+8}" y="${cy-3}" width="${cr-cl-16}" height="6" fill="#6b7277"/><rect x="${cl}" y="${cy-11}" width="8" height="22" rx="2" fill="#565d62"/><rect x="${cr-8}" y="${cy-11}" width="8" height="22" rx="2" fill="#565d62"/></svg>${h}</div>`;
}
/* a plate seen face-on, for the buttons: coloured disc, raised rim, centre hole, weight printed on it */
const plateFace=(p,txt)=>{const r=p[0]>=5?21:p[0]>=2.5?15:12;return`<span class="pf" style="--s:${p[1]};width:${2*r}px;height:${2*r}px"><svg viewBox="-27 -27 54 54" aria-hidden="true"><circle r="20.5" fill="none" stroke="rgb(0 0 0/.18)" stroke-width="2"/><circle r="6.5" fill="#5f666b"/><circle r="3.6" fill="var(--card)"/>${p[0]<5?'':`<text y="-9.5" text-anchor="middle" dominant-baseline="middle" style="font:700 ${p[0]>=10?11:12}px var(--fh);fill:${txt};stroke:none">${fmt(p[0])}</text>`}</svg></span>`};
const DBS=[1,2,3,4,5,6,7,8,9,10,12,14,16,18,20,22,24,26,28,30,32,34,36,38,40,42.5,45,47.5,50];
const dbSVG=k=>{const h=Math.min(30,12+Math.sqrt(k)*3.2),hw=Math.min(16,6+Math.sqrt(k)*1.6);return`<svg viewBox="0 0 60 36" aria-hidden="true"><rect x="12" y="16" width="36" height="4" fill="currentColor" opacity=".55"/><rect x="${16-hw}" y="${18-h/2}" width="${hw}" height="${h}" rx="3" fill="currentColor"/><rect x="44" y="${18-h/2}" width="${hw}" height="${h}" rx="3" fill="currentColor"/></svg>`};
const kbSVG=k=>{const r=Math.min(14,7+Math.sqrt(k)*.55);return`<svg viewBox="0 0 60 36" aria-hidden="true"><path d="M${30-r*.62} ${33-r*1.7}a${r*.62} ${r*.75} 0 0 1 ${r*1.24} 0" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="30" cy="${34.5-r}" r="${r}" fill="currentColor"/></svg>`};
const RICON={db:k=>dbSVG(k),kb:k=>kbSVG(k)};
const KBS=Array.from({length:200},(_,i)=>i+1);
const rackList=(e,wv)=>[...new Set([...(e.eq==='Bodyweight'?[0]:[]),...(isDb(e)?DBS:KBS),...(wv>0?[wv]:[])])].sort((a,b)=>a-b);
/* racks start open; ids in dbShut were closed by the user. plFold: barbell plate buttons hidden (tap the total) */
const dbShut=new Set();let plFold=localStorage.getItem('gl2.plfold')==='1';
/* the set being worked on: the one tapped, else the first not yet ticked */
const focJ=x=>{if(Number.isInteger(x.f)&&x.sets[x.f])return x.f;const k=x.sets.findIndex(t=>!t.d);return k<0?x.sets.length-1:k};
function eqHTML(e,x){
  const j=focJ(x),w=num(x.sets[j]&&x.sets[j].w);
  if(isBar(e)){const wv=Number.isFinite(w)?w:0,own=x.sets[j]&&x.sets[j].p;
    return`<div class="eqw bbw${plFold?' fold':''}"><div class="bbh"><span class="l">Set ${j+1}</span><button class="tot num" data-a="plfold" aria-expanded="${!plFold}" aria-label="${wv?esc(fmt(wv))+' kg':'No weight'}. Tap to ${plFold?'show':'hide'} the plates">${wv?esc(fmt(wv))+' kg':'– kg'}</button><span class="r">${esc(sideTxt(wv,own))}</span></div>${barSVG(wv,own)}
<div class="plwrap"><div><div class="plates">${PLATES.map(p=>`<button class="plb" data-a="plate" data-p="${p[0]}" aria-label="Add a ${fmt(p[0])} kg plate each side">${plateFace(p,p[0]===5||p[0]===1.25||p[0]===15?'#141414':'#fff')}<small>${fmt(p[0])}</small></button>`).join('')}</div></div></div></div>`}
  /* every other lift gets a rack too: dumbbells for dumbbell lifts, kettlebells (1–200 kg) for machines, cables and the rest */
  const kind=isDb(e)?'db':'kb',wv=Number.isFinite(w)?w:0,o=!dbShut.has(e.id),list=rackList(e,wv);
  return`<div class="eqw dbw"><button class="dbb" data-a="dbopen" aria-expanded="${o}">${RICON[kind](wv||10)}<div><b class="num">${wv||e.eq==='Bodyweight'?esc(fmt(wv))+' kg':'– kg'}</b><span>${kind==='db'?'Each dumbbell':e.eq==='Bodyweight'?'Added weight':'Weight'} · set ${j+1} · tap to <i>${o?'close':'open'}</i></span></div></button>
<div class="dbwrap${o?' open':''}"><div>${`<div class="dbrow" data-id="${esc(e.id)}" data-kind="${kind}">${list.map(k=>`<button class="dbi${k===wv?' on':''}" data-a="dbpick" data-k="${k}">${RICON[kind](k)}<span>${fmt(k)}</span></button>`).join('')}</div><p>Swipe along to the weight you’re using, or tap one</p>`}</div></div></div>`;
  return'';
}
/* a max test: warm-up weights to follow, then single attempts marked made or missed. The next weight is worked out from the last attempt */
const triesNow=x=>x.sets.filter(t=>t.d).map(t=>({w:num(t.w)||0,ok:!!t.ok}));
const triesTxt=a=>a.map(t=>`${esc(fmt(t.w))} kg ${t.ok?'made':'missed'}`).join(', ');
const nxTxt=(nx,ne,nw)=>nx.max?'max test':`${nx.sets.length} × ${ne.lo}–${ne.hi}${nw>0?` at ${esc(fmt(nw))} kg`:''}`;
function maxCard(id,i){
  const e=info(id),x=draft.ex[id],h=maxHist(id),L=h[h.length-1],fj=focJ(x),tr=triesNow(x),fin=tr.length===x.sets.length,best=Math.max(0,...tr.filter(t=>t.ok).map(t=>t.w)),wu=x.base?warmUps(x.base):[];
  const nid=draft.order[i+1],nx=nid&&draft.ex[nid],ne=nid&&info(nid),nw=nx&&nx.sets[0]&&num(nx.sets[0].w),lastDone=tr.length-1;
  return`<article class="card${fin?' all':tr.length?' part':''}" data-id="${esc(id)}" style="--i:${i}">
<p class="kick"><span>Exercise ${i+1} of ${draft.order.length} · Max test</span>${fin?'<span class="dn">Done</span>':''}</p>
<h2 class="xn"><span>${esc(e.name)}</span><small>1 rep</small></h2>
<p class="last">${L?`Last tested max, ${esc(dshort(L.date))}: <span class="num">${esc(fmt(L.top))} kg</span>`:'First max test'}</p>
${fin?`<p class="aim up"><b>${best?`Max: ${esc(fmt(best))} kg.`:'No attempt made.'}</b> ${best?L?best>L.top?`Up ${esc(fmt(best-L.top))} kg since ${esc(dshort(L.date))}.`:best<L.top?`Down ${esc(fmt(L.top-best))} kg since ${esc(dshort(L.date))}.`:'Same as last time.':'Saved when you finish the session.':'It stays due and is offered again in two weeks.'}</p>`
:tr.length?`<p class="aim"><b>Rest 2 to 4 minutes.</b> ${x.sets[fj].w?`Next: ${esc(x.sets[fj].w)} kg. Change it if that feels wrong.`:''}</p>`
:`<div class="aim"><b>Warm up first.</b> ${wu.length?`Don’t log these.<span class="wu">${wu.map(([w,n])=>`<span><b class="num">${esc(fmt(w))}</b> × ${n}</span>`).join('')}</span>`:'Work up in small jumps.'}Rest 2 to 4 minutes before each attempt. ${id==='deadlift'?'Stop if your back rounds.':id==='bbbench'?'Set the safety bars and use a spotter.':'Set the safety bars just below your lowest point.'}</div>`}
${eqHTML(e,x)}
<div class="sets mx">${x.sets.map((t,j)=>!t.d?`<div class="set foc" data-j="${j}"><span class="n num">${j+1}</span>
<div class="step"><button data-a="w-" aria-label="Less weight">−</button><input data-k="w" inputmode="decimal" autocomplete="off" value="${esc(t.w)}" aria-label="Attempt ${j+1} kilograms"><button data-a="w+" aria-label="More weight">+</button></div>
<button class="try no-" data-a="miss">Missed</button><button class="try yes" data-a="made">Made</button></div>`
:`<div class="set cmp done" data-j="${j}"><span class="n num">${j+1}</span><span class="sv"><b>${esc(t.w)}</b>kg</span><span class="res ${t.ok?'ok':'bad'}">${t.ok?'Made':'Missed'}</span>${j===lastDone?'<button class="lnk" data-a="untry">Undo</button>':'<span></span>'}</div>`).join('')}</div>
<div class="cf">${fin?tr.length<MAXTRIES?'<button class="lnk" data-a="moretry">+ Attempt</button>':'':tr.length?'<button class="lnk" data-a="endtry">Finish test</button>':`${doneCount()?'':'<button class="lnk" data-a="nomax">Do normal sets instead</button>'}<button class="lnk" data-a="skip">Skip</button>`}</div>
${ne?`<button class="nxt" data-a="next"><span>Next: <b>${esc(ne.name)}</b>, ${nxTxt(nx,ne,nw)}</span><span class="chev">▶</span></button>`:''}
</article>`}
function card(id,i){
  if(draft.ex[id].max)return maxCard(id,i);
  const e=info(id),x=draft.ex[id],s=suggest(e,x.sets.length),h=hist(id),L=h[h.length-1],B=best4(h),done=x.sets.filter(t=>t.d).length,sid=esc(id),fj=focJ(x),all=done&&done>=x.sets.length;
  const nid=draft.order[i+1],nx=nid&&draft.ex[nid],ne=nid&&info(nid),nw=nx&&nx.sets[0]&&num(nx.sets[0].w);
  return `<article class="card${all?' all':done?' part':''}" data-id="${sid}" style="--i:${i}">
<p class="kick"><span>Exercise ${i+1} of ${draft.order.length} · ${esc((MUS[e.m]||['Other'])[0])}</span>${all?'<span class="dn">Done</span>':''}</p>
<h2 class="xn"><span>${esc(e.name)}</span><small>${e.lo===e.hi?e.lo:`${e.lo}–${e.hi}`} reps</small></h2>
<p class="last">${L?`${B?'Best in last 4 weeks':'Last time'}, ${esc(dshort((B||L).date))}: `+(B||L).sets.map(t=>`<span class="num">${esc(fmt(num(t.w)))}×${esc(t.r)}</span>`).join(''):'No history yet'}</p>
${x.mon?`<p class="from">Your monthly turn at this lift. Back to ${esc(info(x.from).name)} next time.</p>`:x.from?`<p class="from">Swapped in for ${esc(info(x.from).name)} today</p>`:x.extra?'<p class="from">Added for today</p>':''}
${s.kind==='beat'?'':`<p class="aim ${s.kind}"><b>${esc(s.head)}</b> ${esc(s.msg)}</p>`}
${eqHTML(e,x)}
<div class="sets">${x.sets.map((t,j)=>j===fj?`<div class="set foc${t.d?' done':''}" data-j="${j}"><span class="n num">${j+1}</span>
<div class="step"><button data-a="w-" aria-label="Less weight">−</button><input data-k="w" inputmode="decimal" autocomplete="off" value="${esc(t.w)}" aria-label="Set ${j+1} kilograms"><button data-a="w+" aria-label="More weight">+</button></div>
<div class="step"><button data-a="r-" aria-label="Fewer reps">−</button><input data-k="r" inputmode="numeric" autocomplete="off" value="${esc(t.r)}" aria-label="Set ${j+1} reps"><button data-a="r+" aria-label="More reps">+</button></div>
<button class="tick" data-a="tick" aria-pressed="${t.d}" aria-label="${t.d?'Undo':'Log'} set ${j+1}">${CHECK}</button></div>`
:`<div class="set cmp${t.d?' done':''}" data-j="${j}"><span class="n num">${j+1}</span><button class="sv" data-a="focus" aria-label="Edit set ${j+1}"><b>${esc(t.w)||'–'}</b>kg</button><button class="sv" data-a="focus" aria-label="Edit set ${j+1}"><b>${esc(t.r)||'–'}</b>reps</button><button class="tick" data-a="tick" aria-pressed="${t.d}" aria-label="${t.d?'Undo':'Log'} set ${j+1}">${CHECK}</button></div>`).join('')}</div>
<div class="cf"><button class="lnk" data-a="add">+ Set</button>${x.sets.length>1?'<button class="lnk" data-a="del">− Set</button>':''}<button class="lnk" data-a="swap">Swap</button><button class="lnk" data-a="skip">Skip</button></div>
${e.tip?`<p class="tip">${esc(e.tip)}</p>`:''}
${ne?`<button class="nxt" data-a="next"><span>Next: <b>${esc(ne.name)}</b>, ${nxTxt(nx,ne,nw)}</span><span class="chev">▶</span></button>`:''}
</article>`;
}
function renderNotice(){
  const n=doneCount(),pl=n===1?'':'s';let h='',mo;
  if(stale)h=`<div class="notice"><p>Unfinished ${esc(dayOf(draft.day).short)} session from ${esc(dlabel(draft.date))}: ${n} set${pl} ticked.</p><button class="btn" data-n="save">Save it</button><button class="btn" data-n="discard">Discard</button></div>`;
  else if(pendingDay)h=`<div class="notice"><p>You've ticked ${n} set${pl} of ${esc(dayOf(draft.day).short)}. Switch to ${esc(dayOf(pendingDay).short)} and clear them?</p><button class="btn" data-n="switch">Switch</button><button class="btn" data-n="keep">Keep going</button></div>`;
  else if(!n&&!draft.noMax&&!draft.order.some(id=>draft.ex[id].max)&&(mo=maxOffer(draft.day)))h=`<div class="notice calm"><p><b>${esc(mo.name)} max test is due.</b> About ${MAXMINS} minutes: warm-ups, then 3 to 5 single lifts. Other exercises are trimmed to fit.</p><button class="btn" data-n="maxgo">Test today</button><button class="btn" data-n="maxno">Next time</button></div>`;
  else if(!sessions.length)h=`<div class="notice calm"><p>New here? Bring your old log across from Settings → Your data → Restore from file.</p><button class="btn" data-n="toplan">Go there</button></div>`;
  else if(!doneCount()&&ghOn()&&gh.err)h=`<div class="notice"><p>Automatic backup isn’t working. ${esc(gh.err)}</p><button class="btn" data-n="toplan">Fix it</button></div>`;
  else if(!doneCount()&&!ghOn()&&(!meta.lastBackup||ago(meta.lastBackup)>=14))h=`<div class="notice calm"><p>Your log only lives on this phone. Turn on automatic backup so a lost phone doesn’t lose it.</p><button class="btn" data-n="toplan">Set it up</button></div>`;
  $('#notice').innerHTML=h;
}
function renderSummary(){$('#summary').innerHTML='';return;
  if(!summary){$('#summary').innerHTML='';return}const s=summary,np=s.prs.length;
  $('#summary').innerHTML=`<div class="sum"><h2>Session saved${np?`, ${np} PR${np>1?'s':''}`:''}</h2><div class="sf"><div><b class="num">${s.sets}</b><span>sets</span></div><div><b class="num">${s.mins??'–'}</b><span>minutes</span></div><div><b class="num">${Math.round(s.vol).toLocaleString('en-GB')}</b><span>kg moved</span></div></div>${np?`<ul>${s.prs.map(p=>`<li>${esc(p.name)}: ${esc(fmt(p.set.w))} kg × ${esc(p.set.r)} (${esc(p.what)})</li>`).join('')}</ul>`:''}<button class="btn" data-n="dismiss">Done</button></div>`;
}
function renderDays(anim){
  const el=$('#days'),nd=nextDay();
  el.querySelectorAll('.day').forEach(b=>b.remove());
  el.insertAdjacentHTML('beforeend',plan.days.map(d=>`<button class="day${d.id===draft.day?' on':''}" data-day="${esc(d.id)}" style="--c:${COL[d.id]||'var(--teal)'}" aria-pressed="${d.id===draft.day}"><b>${ico(d.id)}${esc(d.short)}</b><small>${esc(d.name)}</small>${d.id===nd?'<em>Next up</em>':''}</button>`).join(''));
  placeDayHL(anim);
}
function placeDayHL(anim){
  const el=$('#days'),b=el.querySelector('.day.on'),hl=el.querySelector('.hl');if(!b)return;
  if(!anim)el.classList.remove('go');
  hl.style.width=b.offsetWidth+'px';hl.style.transform=`translateX(${b.offsetLeft}px)`;hl.style.setProperty('--c',COL[b.dataset.day]||'var(--teal)');
  if(!anim)requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('go')));
}
function renderEst(){
  const k=pace(),m=todayMins(),hasPace=sessions.some(s=>s.mins>0);
  let t=`Today’s plan: about <b>${m} min</b>${hasPace?' at your pace':''}.`;
  if(draft.adj&&draft.adj.length)t+=` Adjusted to land near an hour: ${esc(draft.adj.join(', '))}.`;
  $('#est').innerHTML=t;
}
