/* Session photos. */
/* ---------- photos: kept in IndexedDB on the phone, sessions hold their ids ---------- */
const PH={db:null,
  open(){return this.db||(this.db=new Promise((ok,no)=>{const r=indexedDB.open('gl2-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))},
  async tx(mode,fn){const db=await this.open();return new Promise((ok,no)=>{const t=db.transaction('p',mode),st=t.objectStore('p'),r=fn(st);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})},
  put(id,b){return PH.tx('readwrite',st=>st.put(b,id))},keys(){return PH.tx('readonly',st=>st.getAllKeys())},get(id){return PH.tx('readonly',st=>st.get(id))},del(id){return PH.tx('readwrite',st=>st.delete(id)).catch(()=>{})}};
const purl=new Map();
async function photoURL(id){if(purl.has(id))return purl.get(id);const b=await PH.get(id).catch(()=>null)||await photoFromGh(id);if(!b)return null;const u=URL.createObjectURL(b);purl.set(id,u);return u}
function shrink(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const M=1600,k=Math.min(1,M/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(),'image/jpeg',.8)};im.onerror=()=>{URL.revokeObjectURL(u);no()};im.src=u})}
const CAM='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7.5h2.3L8.1 4.5h7.8l1.8 3H20v12H4z"/><circle cx="12" cy="12" r="3.1"/></svg>';
/* a row of thumbnails plus an "add photo" tile; get() returns the ids, set(ids) stores them */
function photoStrip(el,get,set){
  const draw=()=>{const ids=get();el.innerHTML=ids.map(id=>`<button class="pht" data-ph="${esc(id)}" aria-label="Open photo"><img alt=""></button>`).join('')+`<label class="pha">${CAM}<span>${ids.length?'Add':'Add photo'}</span><input type="file" accept="image/*" multiple></label>`;
    el.querySelectorAll('[data-ph]').forEach(async b=>{const u=await photoURL(b.dataset.ph);if(u&&b.isConnected){const i=b.querySelector('img');i.onload=()=>b.classList.add('ok');i.src=u}})};
  draw();
  el.onchange=async e=>{const inp=e.target.closest('input[type=file]');if(!inp)return;const fs=[...inp.files];inp.value='';if(!fs.length)return;let ids=get().slice(),bad=0;
    for(const f of fs){try{const b=await shrink(f),id=uid('p');await PH.put(id,b);ids.push(id)}catch(err){bad++}}
    set(ids);draw();if(bad)toast('Couldn’t add that photo');else toast(fs.length>1?`${fs.length} photos added`:'Photo added')};
  el.onclick=e=>{const b=e.target.closest('[data-ph]');if(!b)return;viewPhoto(b.dataset.ph,()=>{const ids=get().filter(x=>x!==b.dataset.ph);PH.del(b.dataset.ph);set(ids);draw();toast('Photo removed')})};
  el._draw=draw;
}
function renderDraftPhotos(){const el=$('#dPh');if(!el||!draft)return;photoStrip(el,()=>draft.photos||[],ids=>{draft.photos=ids;saveDraft()})}
async function viewPhoto(id,onDel){
  const u=await photoURL(id);if(!u)return;const r=$('#viewRoot');
  r.innerHTML=`<div class="pv" role="dialog" aria-modal="true" aria-label="Photo"><img src="${u}" alt=""><div class="pvb"><button class="bk" data-pv="back" aria-label="Back">${BACK}</button><button class="btn del" data-pv="del">Remove photo</button></div></div>`;
  const v=r.firstElementChild,shut=()=>{v.classList.add('out');setTimeout(()=>{if(r.firstElementChild===v)r.innerHTML=''},240)};
  v.addEventListener('click',e=>{const b=e.target.closest('[data-pv]');if(!b){if(e.target===v||e.target.tagName==='IMG')shut();return}
    if(b.dataset.pv==='back')shut();
    if(b.dataset.pv==='del'){if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Tap again to remove';return}shut();onDel()}});
}
