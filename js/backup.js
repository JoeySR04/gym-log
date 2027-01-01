/* The Settings screen: backup, restore and the copy kept on GitHub. */
/* ---------- data: backup, restore, import ---------- */
function renderData(){
  const el=$('#bkNote');if(el)el.textContent=meta.lastBackup?'Last '+dshort(meta.lastBackup):'';
  renderGhStatus();
}
/* rows that open in place (Automatic backup, Paste to import) */
function openRow(b,on){const g=$('#'+b.getAttribute('aria-controls'));b.setAttribute('aria-expanded',on);g.classList.toggle('open',on);g.inert=!on}
document.querySelectorAll('.sr[aria-controls]').forEach(b=>openRow(b,false));
$('#ghRow').addEventListener('click',e=>{const b=e.currentTarget;openRow(b,b.getAttribute('aria-expanded')!=='true')});
const whenTxt=t=>{const d=new Date(t),k=ymd(d),tm=d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});return k===today()?`today at ${tm}`:`${dlabel(k)} at ${tm}`};
function renderGhStatus(){
  const st=$('#ghStat');if(!st)return;const on=ghOn();
  $('#ghNote').innerHTML=!on?'Off':gh.err?'<span class="bad">Not working</span>':gh.dirty?'Waiting to upload':gh.last?'Saved '+dshort(ymd(new Date(gh.last))):'On';
  $('#ghForm').hidden=on;$('#ghBtns').hidden=!on;
  st.innerHTML=on?`Saving your log and photos to <b>${esc(gh.repo)}</b> after every session. ${gh.err?`<span class="bad">${esc(gh.err)}</span>`:gh.dirty?'Changes waiting to upload.':gh.last?`<span class="ok">Up to date</span>, last saved ${esc(whenTxt(gh.last))}.`:''}`:'Connect a private GitHub repository and your log saves itself after every session. Never paste the token anywhere except here.';
  if(on&&gh.err&&gh.bad){$('#ghForm').hidden=false;$('#ghRepo').value=gh.repo}
}
/* GitHub sync */
let gh=LS.get('gl2.gh')||{};
const saveGh=()=>LS.set('gl2.gh',gh),ghOn=()=>!!(gh.repo&&gh.token);
const FILE='/contents/gym-log.json';
const ghReq=(path,opt={})=>fetch('https://api.github.com/repos/'+gh.repo+path,{...opt,cache:'no-store',headers:{Authorization:'Bearer '+gh.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
function b64(t){const b=new TextEncoder().encode(t);let x='';for(let i=0;i<b.length;i+=0x8000)x+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(x)}
function unb64(v){const bin=atob(String(v).replace(/\s/g,''));const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new TextDecoder().decode(u)}
const payload=()=>JSON.stringify({app:'gym-log',v:2,exported:new Date().toISOString(),plan,sessions,custom,learn,maxes,deleted:[...tomb]});
/* deleted session ids, so a merge never brings a deleted session back */
const tomb=new Set(Array.isArray(LS.get('gl2.deleted'))?LS.get('gl2.deleted'):[]);const saveTomb=()=>LS.set('gl2.deleted',[...tomb]);
/* before uploading, pull in anything the backup has that this phone doesn't, so one copy of the app can never wipe another's sessions */
function mergeRemote(data){if(!data)return 0;(data.deleted||[]).forEach(id=>tomb.add(id));saveTomb();const before=sessions.length;sessions=sessions.filter(s=>!tomb.has(s._id));
  const have=new Set(sessions.map(s=>s._id)),keys=new Set(sessions.map(s=>s.date+'|'+s.day+'|'+s.entries.length));let added=0;
  okSessions(data.sessions).forEach(s=>{if(!s._id||tomb.has(s._id)||have.has(s._id)||keys.has(s.date+'|'+s.day+'|'+s.entries.length))return;sessions.push({...s,energy:s.energy??true});added++});
  if(added||sessions.length!==before){sessions=sortS(sessions);LS.set('gl2.sessions',sessions);if(view==='muscles')renderMuscles();else if(view==='calendar')renderCalendar();else if(view==='session'&&onHome())renderHome()}return added}
function ghErr(e){const c=e&&e.status;return c===401?'GitHub rejected the token. It may have expired: make a new one and paste it in.':c===403?'The token can’t write to that repository. It needs Contents: Read and write.':c===404?'Repository not found. Check the name, and that the token has access to it.':'Couldn’t reach GitHub. It will try again when you’re back online.'}
let syncing=false,syncAgain=false,syncT;
function markDirty(){if(!ghOn())return;gh.dirty=true;saveGh();clearTimeout(syncT);syncT=setTimeout(sync,3000)}
/* photos go up as separate files (photos/<id>.jpg) after the log itself; gh.ph remembers what's uploaded */
function b64bin(u){let x='';for(let i=0;i<u.length;i+=0x8000)x+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(x)}
const PFILE=id=>`/contents/photos/${encodeURIComponent(id)}.jpg`;
async function syncPhotos(){
  gh.ph=gh.ph||{};const want=new Set(sessions.flatMap(s=>s.photos||[]));let failed=false;
  for(const id of want){if(gh.ph[id])continue;
    try{const b=await PH.get(id);if(!b)continue;const body={message:`Gym log photo ${id}`,content:b64bin(new Uint8Array(await b.arrayBuffer()))};
      let r=await ghReq(PFILE(id),{method:'PUT',body:JSON.stringify(body)});
      if(r.status===422){const g=await ghReq(PFILE(id));if(g.ok){const j=await g.json();gh.ph[id]=j.sha;saveGh();continue}}
      if(!r.ok){failed=true;continue}const j=await r.json();gh.ph[id]=j.content.sha;saveGh()}catch(e){failed=true}}
  for(const id of Object.keys(gh.ph)){if(want.has(id))continue;
    try{const r=await ghReq(PFILE(id),{method:'DELETE',body:JSON.stringify({message:`Remove gym log photo ${id}`,sha:gh.ph[id]})});if(r.ok||r.status===404){delete gh.ph[id];saveGh()}else failed=true}catch(e){failed=true}}
  if(failed){gh.dirty=true;saveGh()}
}
/* a photo that isn't on this phone (e.g. after restoring) is fetched from the GitHub backup */
async function photoFromGh(id){if(!ghOn())return null;try{const r=await ghReq(PFILE(id),{headers:{}});if(!r.ok)return null;const j=await r.json();if(!j.content)return null;const bin=atob(j.content.replace(/\s/g,'')),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const b=new Blob([u],{type:'image/jpeg'});await PH.put(id,b);gh.ph=gh.ph||{};gh.ph[id]=j.sha;saveGh();return b}catch(e){return null}}
async function remote(){const r=await ghReq(FILE);if(r.status===404)return null;if(!r.ok)throw r;const j=await r.json();return{sha:j.sha,data:j.content?JSON.parse(unb64(j.content)):null}}
async function sync(force){
  if(!ghOn()||(!gh.dirty&&!force))return;if(syncing){syncAgain=true;return}
  syncing=true;
  try{for(let k=0;k<2;k++){
      {const rm=await remote();gh.sha=rm?rm.sha:'';if(rm)mergeRemote(rm.data)}
      const body={message:`Gym log backup, ${today()} (${sessions.length} sessions)`,content:b64(payload())};if(gh.sha)body.sha=gh.sha;
      const r=await ghReq(FILE,{method:'PUT',body:JSON.stringify(body)});
      if(r.ok){const j=await r.json();gh.sha=j.content.sha;gh.last=Date.now();gh.err='';gh.bad=false;gh.dirty=false;await syncPhotos();break}
      if((r.status===409||r.status===422)&&k===0){gh.sha='';continue}
      throw r}
  }catch(e){gh.err=ghErr(e);gh.bad=e&&(e.status===401||e.status===403||e.status===404)}
  syncing=false;saveGh();renderData();if(view==='session')renderNotice();
  if(syncAgain){syncAgain=false;sync()}
}
function parseRepo(v){v=String(v||'').trim().replace(/^https?:\/\/github\.com\//,'').replace(/\.git$/,'').replace(/\/+$/,'');return /^[\w.-]+\/[\w.-]+$/.test(v)?v:null}
$('#ghForm').addEventListener('submit',async e=>{e.preventDefault();
  const repo=parseRepo($('#ghRepo').value),tok=$('#ghTok').value.trim();
  if(!repo){toast('Repository should look like your-username/gym-log-data');$('#ghRepo').focus();return}
  if(!tok){toast('Paste your access token');$('#ghTok').focus();return}
  const old=gh;gh={repo,token:tok};$('#ghGo').textContent='Connecting…';$('#ghGo').disabled=true;
  try{const t=await ghReq('');if(!t.ok)throw t;
    const rm=await remote();let n=0;
    if(rm&&rm.data){const fresh=!sessions.length;n=importJSON(rm.data,!fresh);gh.sha=rm.sha}
    gh.dirty=true;saveGh();$('#ghTok').value='';await sync(true);
    toast(n?`Connected. Restored ${n} session${n>1?'s':''} from GitHub.`:'Connected. Your log is backed up.');checkStale();renderPlan();
  }catch(err){gh=old.repo?old:{};saveGh();toast(ghErr(err))}
  $('#ghGo').textContent='Connect';$('#ghGo').disabled=false;
});
$('#ghNow').addEventListener('click',async()=>{if(!navigator.onLine){toast('No signal. It will upload when you’re back online.');return}$('#ghNow').textContent='Backing up…';await sync(true);$('#ghNow').textContent='Back up now';toast(gh.err?gh.err:'Backed up to GitHub')});
$('#ghPull').addEventListener('click',async()=>{try{const rm=await remote();if(!rm||!rm.data){toast('No backup on GitHub yet');return}const n=importJSON(rm.data,false);gh.sha=rm.sha;saveGh();afterImport(n)}catch(err){toast(ghErr(err))}});
$('#ghOff').addEventListener('click',e=>{const b=e.target;if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Tap again to disconnect';setTimeout(()=>{b.classList.remove('arm');b.textContent='Disconnect'},3500);return}gh={};saveGh();renderData();renderNotice();toast('Automatic backup turned off')});
addEventListener('online',()=>sync());
async function backup(){
  const txt=payload(),name=`gym-log-backup-${today()}.json`;
  let done=false;
  try{const f=new File([txt],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Gym log backup'});done=true}}catch(e){if(e&&e.name==='AbortError')return}
  if(!done){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);done=true}
  meta.lastBackup=today();saveMeta();renderData();renderNotice();toast('Backup created. Save it to iCloud Drive or Files.');
}
function mergeSessions(list){
  const have=new Set(sessions.map(s=>s._id)),keys=new Set(sessions.map(s=>s.date+'|'+s.day+'|'+s.entries.length));let added=0;
  okSessions(list).forEach(s=>{const id=s._id||uid('s');if(tomb.has(id))return;const k=s.date+'|'+s.day+'|'+s.entries.length;if(have.has(id)||keys.has(k))return;sessions.push({...s,energy:s.energy??true,_id:id,ts:s.ts||dnum(s.date)*864e5});have.add(id);keys.add(k);added++});
  sessions=sortS(sessions);saveS();return added;
}
function importJSON(o,keepPlan){
  if(o.learn&&typeof o.learn==='object'&&!Array.isArray(o.learn)){learn=keepPlan?{...o.learn,...learn}:{...learn,...o.learn};LS.set('gl2.learn',learn)}
  if(o.maxes&&/^\d{4}-\d\d-\d\d$/.test(o.maxes.start)&&o.maxes.start<maxes.start){maxes={start:o.maxes.start};LS.set('gl2.max',maxes)}
  const p=keepPlan?null:okPlan(o.plan);if(p)plan=p;if(Array.isArray(o.custom))o.custom.forEach(c=>{if(c&&c.id&&!customOf(c.id))custom.push(c)});saveC();
  const n=mergeSessions(o.sessions||[]);savePlan();if(p)refreshDraft();return n;
}
function parseCSV(t){const rows=[];let r=[],v='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){v+='"';i++}else q=false}else v+=ch}else if(ch==='"')q=true;else if(ch===','){r.push(v);v=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(v);rows.push(r);r=[];v=''}else v+=ch}if(v||r.length){r.push(v);rows.push(r)}return rows.filter(x=>x.length>=6)}
function importCSV(t){
  const rows=parseCSV(t.trim());if(!rows.length)return -1;const head=rows[0].map(x=>x.trim().toLowerCase());if(head[0]==='date')rows.shift();
  const byName={};[...plan.days.flatMap(d=>d.ex),...allLib()].forEach(x=>{byName[x.name.toLowerCase()]=byName[x.name.toLowerCase()]||x.id});
  const grp={};rows.forEach(([date,day,ex,set,kg,reps])=>{const k=date+'|'+day;const s=grp[k]||(grp[k]={date,day,dayName:(dayOf(day)||{}).name,mins:null,note:'',entries:[]});
    const mxn=ex.trim().endsWith(MAXCSV)&&ex.trim().slice(0,-MAXCSV.length),ml=mxn&&MAXL.find(l=>info(l.id).name.toLowerCase()===mxn.toLowerCase());
    if(ml){s.max=s.max||[];let m=s.max.find(q=>q.id===ml.id);if(!m){m={id:ml.id,name:mxn,tries:[]};s.max.push(m)}m.tries.push({w:num(kg)||0,ok:num(reps)>0});return}
    let id=byName[ex.trim().toLowerCase()];if(!id){id=uid('c');custom.push({id,name:ex.trim(),m:'other',eq:'Custom',lo:8,hi:12,inc:2.5,rest:120,tip:''});byName[ex.trim().toLowerCase()]=id}
    let en=s.entries.find(e=>e.id===id);if(!en){en={id,name:ex.trim(),sets:[]};s.entries.push(en)}en.sets.push({w:num(kg)||0,r:num(reps)||0})});
  saveC();return mergeSessions(Object.values(grp));
}
function afterImport(n){toast(n>0?`Imported ${n} session${n>1?'s':''}`:'Nothing new to import');checkStale();renderPlan();renderNotice()}
$('#bk').addEventListener('click',backup);
$('#rsF').addEventListener('click',()=>$('#file').click());
$('#file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const t=await f.text();const n=t.trim().startsWith('{')?importJSON(JSON.parse(t)):importCSV(t);if(n<0)throw 0;afterImport(n)}catch(err){toast('That file isn’t a gym log backup')}});
$('#paste').addEventListener('click',()=>{const b=$('#pasteBox'),r=$('#paste');if(r.getAttribute('aria-expanded')==='true'){openRow(r,false);return}b.innerHTML='<label class="sub" for="pt">Paste a backup, or the CSV from the old “Copy log as CSV” button:</label><textarea id="pt" rows="6"></textarea><div class="row"><button class="btn" id="ptGo">Import</button></div>';openRow(r,true);$('#pt').focus()});
$('#pasteBox').addEventListener('click',e=>{if(e.target.id!=='ptGo')return;const t=$('#pt').value.trim();if(!t)return;try{const n=t.startsWith('{')?importJSON(JSON.parse(t)):importCSV(t);if(n<0)throw 0;openRow($('#paste'),false);afterImport(n)}catch(err){toast('Couldn’t read that. Paste the whole backup or CSV.')}});
const hm=t=>t?new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'';
const MAXCSV=' (max test)';
function csv(){const rows=[['date','day','exercise','set','kg','reps','energy_drink','set_time','exercise_order','session_start','session_end']];sessions.slice().reverse().forEach(s=>{
  /* max attempts go in as "<lift> (max test)" with 1 rep for made and 0 for missed; importing puts them back where they belong */
  (s.max||[]).forEach(m=>m.tries.forEach((t,i)=>rows.push([s.date,s.day,m.name+MAXCSV,i+1,t.w,t.ok?1:0,s.energy?'yes':'no',hm(t.at),'',hm(s.start),hm(s.start&&s.end)])));
  s.entries.forEach(e=>e.sets.forEach((t,i)=>rows.push([s.date,s.day,e.name,i+1,t.w,t.r,s.energy?'yes':'no',hm(t.at),(s.done||[]).indexOf(e.id)+1||'',hm(s.start),hm(s.start&&s.end)])))});return rows.map(r=>r.map(v=>/[",\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':v).join(',')).join('\n')}
$('#csvB').addEventListener('click',async()=>{const t=csv();try{await navigator.clipboard.writeText(t);toast('Log copied. Paste it to Claude for a review.')}catch(e){$('#pasteBox').innerHTML='<label class="sub" for="cv">Copy this text:</label><textarea id="cv" rows="6" readonly></textarea>';openRow($('#paste'),true);$('#cv').value=t;$('#cv').select()}});
