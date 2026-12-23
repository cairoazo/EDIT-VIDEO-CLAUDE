// Dijana oleh tools/build_iphone_app.py. Simpan semua fail app supaya ia berfungsi tanpa internet.
const NAMA='kewangan-984a6cdee718',FAIL=["./", "app.css", "app.js", "app.webmanifest", "ikon-180.png", "ikon-192.png", "ikon-512.png", "import.js", "vendor/@e965/xlsx@0.20.3/dist/xlsx.full.min.js", "vendor/figtree.woff2", "vendor/pdfjs-dist@3.11.174/legacy/build/pdf.min.js", "vendor/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAMA).then(c=>c.addAll(FAIL.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k.startsWith('kewangan-')&&k!==NAMA).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='kemas')self.skipWaiting()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(NAMA).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
