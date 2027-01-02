/* Shared controls: the sliding tabs, the pull-up sheet and the exercise picker. */
/* ---------- segmented controls ---------- */
function placeSeg(el,anim){const b=el.querySelector('button.on'),ind=el.querySelector('.ind');if(!b||!ind)return;if(!anim)el.classList.remove('go');ind.style.width=b.offsetWidth+'px';ind.style.transform=`translateX(${b.offsetLeft}px)`;if(!anim)requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('go')))}
/* press, or hold and slide: the item under the finger is selected as soon as the finger reaches it */
function segSlide(el,pick){let on=false;const at=e=>sideways()?btnAt(e,el):[...el.querySelectorAll('button')].find(b=>{const r=b.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right});
  el.addEventListener('pointerdown',e=>{on=true;try{el.setPointerCapture(e.pointerId)}catch(_){}const b=at(e);if(b)pick(b)});
  el.addEventListener('pointermove',e=>{if(!on)return;const b=at(e);if(b)pick(b)});
  ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,()=>{on=false}));
  el.addEventListener('keydown',e=>{const b=e.target.closest('button');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick(b)}})}
function setSeg(el,sel){el.querySelectorAll('button').forEach(b=>{const on=b.matches(sel);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});placeSeg(el,el.classList.contains('go'))}
const segRO=new ResizeObserver(es=>es.forEach(e=>placeSeg(e.target,false)));

/* ---------- sheet ---------- */
let sheetClose=null;
function openSheet(title,html,onMount){
  const r=$('#sheetRoot');r.innerHTML=`<div class="sheetbg"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div><div class="shd"><h2>${esc(title)}</h2><button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="sbody">${html}</div></div></div>`;
  const bg=r.firstElementChild;document.body.style.overflow='hidden';
  const close=()=>{if(sheetClose!==close)return;sheetClose=null;document.body.style.overflow=$('#modalRoot').firstElementChild?'hidden':'';if(reduced()){r.innerHTML='';return}bg.classList.add('out');setTimeout(()=>{if(r.firstElementChild===bg)r.innerHTML=''},240)};sheetClose=close;
  bg.addEventListener('click',e=>{if(e.target.closest('[data-close]'))close()});
  if(onMount)onMount(bg.querySelector('.sbody'),close);
}
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(sheetClose)sheetClose();else if(modalClose)modalClose()});

/* ---------- exercise picker ---------- */
function picker(title,focusM,exclude,cb){
  let f=focusM||'all',q='';
  const used=new Set(sessions.flatMap(s=>s.entries.map(e=>e.id)));
  const inPlan=new Set(plan.days.flatMap(d=>d.ex.map(e=>e.id)));
  const html=`<input class="ps" type="search" placeholder="Search exercises" aria-label="Search exercises"><div class="chips"></div><div class="pk"></div>
  <div class="cust"><b>Not listed? Add your own</b><input id="cn" placeholder="Exercise name" aria-label="Custom exercise name"><select id="cm" aria-label="Muscle group">${MORDER.map(m=>`<option value="${m}"${m===focusM?' selected':''}>${MUS[m][0]}</option>`).join('')}</select><button class="btn" id="ca">Add custom exercise</button></div>`;
  openSheet(title,html,(b,close)=>{
    const draw=()=>{
      b.querySelector('.chips').innerHTML=['all',...MORDER].map(m=>`<button data-m="${m}" class="${m===f?'on':''}" style="--mc:${m==='all'?'var(--teal);--mon:var(--bg)':mcol(m)}">${m==='all'?'All':MUS[m][0]}</button>`).join('');
      const ql=q.toLowerCase(),list=allLib().filter(x=>(f==='all'||x.m===f)&&(!ql||x.name.toLowerCase().includes(ql)||(x.eq||'').toLowerCase().includes(ql)));
      b.querySelector('.pk').innerHTML=MORDER.filter(m=>list.some(x=>x.m===m)).map(m=>`<h4 style="--mc:${mcol(m)}">${MUS[m][0]}</h4>`+list.filter(x=>x.m===m).map(x=>`<button class="pi${exclude.has(x.id)?' cur':''}" data-id="${esc(x.id)}"${exclude.has(x.id)?' disabled':''}><span>${esc(x.name)}<small>${esc(x.eq||'Custom')}</small></span>${inPlan.has(x.id)?'<em>In plan</em>':used.has(x.id)?'<em>Done before</em>':''}</button>`).join('')).join('')||'<p class="sub">No matches.</p>';
      const on=b.querySelector('.chips .on');if(on)on.scrollIntoView({block:'nearest',inline:'center'});
    };draw();
    b.querySelector('.ps').addEventListener('input',e=>{q=e.target.value;draw()});
    b.addEventListener('click',e=>{const c=e.target.closest('[data-m]');if(c){f=c.dataset.m;draw();return}
      const it=e.target.closest('.pi[data-id]');if(it&&!it.disabled){close();cb(it.dataset.id);return}
      if(e.target.id==='ca'){const n=b.querySelector('#cn').value.trim();if(!n){b.querySelector('#cn').focus();return}const m=b.querySelector('#cm').value,id=uid('c');custom.push({id,name:n,m,eq:'Custom',lo:8,hi:12,inc:2.5,rest:120,tip:''});saveC();close();cb(id)}});
  });
}
