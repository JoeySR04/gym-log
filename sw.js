// Keeps the app working with poor gym signal: serves the saved copy, refreshes it in the background.
// Only the app's own files (its font included) are cached; backups to GitHub always go straight to the network.
const C='gym-log-v69';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.json','fonts/chakra-petch-400.woff2','fonts/chakra-petch-500.woff2','fonts/chakra-petch-600.woff2','fonts/chakra-petch-700.woff2','icon-180.png','icon-192.png'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=e.request.url;if(e.request.method!=='GET'||!u.startsWith(self.location.origin))return;
  e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:true});const net=fetch(e.request).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(e.request,r.clone());return r}).catch(()=>hit);return hit||net}))});
