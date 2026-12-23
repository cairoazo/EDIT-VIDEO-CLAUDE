// Dijana oleh tools/build_iphone_app.py. Simpan semua fail app supaya ia berfungsi tanpa internet.
const NAMA='kewangan-__VERSI__',FAIL=__FAIL__;
self.addEventListener('install',e=>e.waitUntil(caches.open(NAMA).then(c=>c.addAll(FAIL.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k.startsWith('kewangan-')&&k!==NAMA).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='kemas')self.skipWaiting()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(NAMA).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
