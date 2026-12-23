// Bahagian khusus app iPhone: petunjuk pemasangan, mod luar talian dan kemas kini
(()=>{
const terpasang=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
if(terpasang)navigator.storage?.persist?.().catch(()=>{});
if(ios&&!terpasang){const d=document.createElement('div');d.id='pasang';d.className='card';
 d.innerHTML='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg><p><b>Pasang app ini dahulu.</b> Tekan Share, kemudian <b>Add to Home Screen</b>. Isi data selepas dibuka dari Home Screen, sebab data dalam Safari tidak ikut masuk ke app.</p>';
 document.querySelector('.hero').after(d)}
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
 let tukar=false;const tawar=w=>{const b=document.createElement('button');b.className='btn pri';b.style.cssText='width:100%;margin-bottom:14px';b.textContent='Versi baharu tersedia. Kemas kini';b.onclick=()=>{tukar=true;w.postMessage('kemas')};document.querySelector('.hero').after(b)};
 navigator.serviceWorker.register('sw.js').then(r=>{
  if(r.waiting&&navigator.serviceWorker.controller)tawar(r.waiting);
  r.addEventListener('updatefound',()=>{const w=r.installing;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)tawar(w)})});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tukar)location.reload()})}
})();
