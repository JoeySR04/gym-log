// Keeps the app working with poor gym signal: every file is saved on the phone and served from there.
// Bump the number in C on every change, or phones will never see it. The new version downloads in full in the background, then shows
// the next time the app is opened, so the phone never runs a mix of old and new files. A new file must be added to FILES.
const C='gym-log-v70';
const FILES=[
  './','index.html','manifest.json','css/base.css','css/session.css',
  'css/progress-calendar.css','css/plan-settings.css','css/finish.css','js/exercises.js','js/state.js',
  'js/motion.js','js/training.js','js/controls.js','js/session-cards.js','js/home.js','js/session.js',
  'js/photos.js','js/finish.js','js/session-actions.js','js/progress.js','js/calendar.js',
  'js/plan.js','js/backup.js','js/navigation.js','js/start.js','fonts/chakra-petch-400.woff2',
  'fonts/chakra-petch-500.woff2','fonts/chakra-petch-600.woff2','fonts/chakra-petch-700.woff2','icon-180.png','icon-192.png'];
// 'reload' skips the browser's own cache, so a new version is never built from old files
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// backups to GitHub, and anything else outside the app, always go straight to the network
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
  e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(hit=>hit||fetch(e.request)))});
