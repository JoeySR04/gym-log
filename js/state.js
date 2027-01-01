/* Small helper functions, plus everything loaded from the phone when the app opens. */
/* ---------- helpers ---------- */
const CHECK='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SV=b=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const F0='fill="currentColor" stroke="none"';
const ICON={legs:SV(`<circle cx="22.79" cy="8.56" r="2.4" ${F0}/><path d="M17.02 27.5h2.6M17.02 27.5V21.56H8.11L17.02 13.67A3.6 3.6 0 0 0 12.25 8.28A3.6 3.6 0 0 0 17.02 13.67"/><circle cx="14.63" cy="10.98" r=".8" ${F0}/>`),
 push:SV(`<circle cx="12.5" cy="6.4" r="3.6" stroke-width="2.4"/><circle cx="12.5" cy="6.4" r=".8" ${F0}/><path d="M12.5 10.2v6"/><circle cx="5.4" cy="16.2" r="2.4" ${F0}/><path d="M11.1 16.4H24V27h2.6"/><path d="M4.5 21h14.9M7.5 21v6M16.5 21v6"/>`),
 pull:SV(`<circle cx="24.95" cy="7.53" r="2.4" ${F0}/><path d="M5.5 13.5l14-4.3"/><path d="M5.5 13.5l6.2 7-3.1 7.5h2.6"/><path d="M19.5 9.2v10.2"/><circle cx="19.5" cy="23" r="3.6" stroke-width="2.4"/><circle cx="19.5" cy="23" r=".8" ${F0}/>`),
 def:SV('<circle cx="16" cy="16" r="10"/><circle cx="16" cy="16" r="3"/>')};
const ico=id=>`<span class="ico">${ICON[id]||ICON.def}</span>`;
const $=s=>document.querySelector(s);
const clone=o=>JSON.parse(JSON.stringify(o));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return Number.isFinite(n)?n:NaN};
const fmt=n=>(n===''||n===null||n===undefined||!Number.isFinite(+n))?'':String(Math.round(n*100)/100);
const e1=s=>{const w=num(s.w),r=num(s.r);if(!(r>0))return 0;return w>0?w*(r===1?1:1+r/30):r};
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const pad2=n=>String(n).padStart(2,'0');
const ymd=t=>t.getFullYear()+'-'+pad2(t.getMonth()+1)+'-'+pad2(t.getDate());
const today=()=>ymd(new Date());
const dparts=d=>String(d||today()).split('-').map(Number);
const dlabel=d=>{const [y,m,x]=dparts(d);return new Date(y,m-1,x).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})};
const dshort=d=>{const [y,m,x]=dparts(d);return new Date(y,m-1,x).toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
const dnum=d=>{const [y,m,x]=dparts(d);return Date.UTC(y,m-1,x)/864e5};
const ago=d=>dnum(today())-dnum(d);
const mmss=s=>Math.floor(s/60)+':'+pad2(s%60);
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast('Couldn’t save on this phone. Storage may be full.');return false}}};
const sortS=a=>a.slice().sort((p,q)=>String(q.date||'').localeCompare(String(p.date||''))||(q.ts||0)-(p.ts||0));
const clamp=(v,a,b,d)=>{const n=num(v);return Number.isFinite(n)?Math.min(b,Math.max(a,n)):d};
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
/* replay an entrance animation; once it ends the class comes off, so its held end-state can't block later transforms (the stretch-and-bounce) */
function again(el,cls){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
 const f=e=>{if(e.target!==el)return;el.removeEventListener('animationend',f);el.classList.remove(cls)};el.addEventListener('animationend',f)}
let tt;function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2800)}

function okEx(e){const x={id:String(e.id||uid('x')),name:String(e.name||'').trim()||'Exercise',sets:Math.round(clamp(e.sets,1,10,3)),lo:Math.round(clamp(e.lo,1,50,8)),hi:Math.round(clamp(e.hi,1,60,12)),inc:clamp(e.inc,.25,50,2.5),rest:Math.round(clamp(e.rest,15,900,120)),tip:String(e.tip||'').slice(0,240)};if(e.m)x.m=String(e.m);if(x.hi<x.lo)[x.lo,x.hi]=[x.hi,x.lo];return x}
/* a plan saved before v2 (including one in an old backup) gets the longer rests once: two minutes at least except on abs, 2:30 on shoulder
   presses; and dumbbell curls go up by 2 kg like every other dumbbell lift. Rests changed in Plan after that are left alone */
const minRest=(m,r)=>m==='abs'?r:Math.max(120,r);
function planV2(x){const l=LIBM[x.id]||{};x.rest=minRest(l.m||x.m,x.rest);if(['dbsp','machsp','arnold','ohp'].includes(x.id))x.rest=Math.max(150,x.rest);if(x.id==='xmxhvj37a'&&x.inc===2.5)x.inc=2;return x}
function okPlan(p){const days=p&&(Array.isArray(p)?p:p.days);if(!Array.isArray(days)||!days.length)return null;
  return{v:2,days:days.map((d,i)=>({id:String(d.id||(DEF.days[i]||{}).id||'d'+i),short:String(d.short||'Day'),name:String(d.name||''),ex:(Array.isArray(d.ex)?d.ex:[]).map(okEx).map(x=>p.v>=2?x:planV2(x))}))}}
const okSessions=a=>Array.isArray(a)?a.filter(s=>s&&typeof s==='object'&&Array.isArray(s.entries)&&s.date):[];
function okDraft(d){if(!d||typeof d!=='object'||typeof d.day!=='string'||!d.ex||typeof d.ex!=='object'||!Array.isArray(d.order))return false;for(const k of Object.keys(d.ex))if(!d.ex[k]||!Array.isArray(d.ex[k].sets))delete d.ex[k];d.order=d.order.filter(k=>d.ex[k]);return true}

/* ---------- state ---------- */
let plan=okPlan(LS.get('gl2.plan'))||clone(DEF);
let sessions=sortS(okSessions(LS.get('gl2.sessions')));
let custom=Array.isArray(LS.get('gl2.custom'))?LS.get('gl2.custom'):[];
let meta=LS.get('gl2.meta')||{};
let weeks=[4,12,0].includes(LS.get('gl2.weeks'))?LS.get('gl2.weeks'):4;
let draft=LS.get('gl2.draft');
let view='session',summary=null,pendingDay=null,stale=false,planDay=null,openPlan=null,openGroup=null,selDay=null,calM=null;
const openEx=new Set();
const savePlan=()=>{LS.set('gl2.plan',plan);markDirty()},saveS=()=>{LS.set('gl2.sessions',sessions);markDirty()},saveC=()=>{LS.set('gl2.custom',custom);markDirty()},saveMeta=()=>LS.set('gl2.meta',meta);

const dayOf=id=>plan.days.find(d=>d.id===id)||plan.days[0];
const customOf=id=>custom.find(c=>c.id===id);
function planEx(id){for(const d of plan.days){const e=d.ex.find(x=>x.id===id);if(e)return e}return null}
function nameFromHistory(id){for(const s of sessions){const e=s.entries.find(x=>x.id===id);if(e)return e.name}return null}
function info(id){
  const p=planEx(id),l=LIBM[id],c=customOf(id),base=l||c;
  if(p)return{...p,m:p.m||(base&&base.m)||'other',eq:base&&base.eq};
  if(base)return{id,name:base.name,m:base.m,eq:base.eq,sets:3,lo:base.lo||8,hi:base.hi||12,inc:base.inc||2.5,rest:minRest(base.m,base.rest||120),tip:base.tip||''};
  return{id,name:nameFromHistory(id)||'Exercise',m:'other',sets:3,lo:8,hi:12,inc:2.5,rest:120,tip:''};
}
const muscleOf=id=>info(id).m;
function allLib(){return[...LIB.map(r=>LIBM[r[0]]),...custom]}
