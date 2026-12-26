// Uso sin conexión. Código: primero la red (así nadie se queda con una versión vieja); imágenes: primero lo guardado.
// Si cambias una imagen conservando su nombre, sube el número de CAJA.
const CAJA='panda-7';
const BASE=['./','css/estilos.css','js/config.js','js/reglas.js','js/red.js','js/gente.js','js/tablero.js','js/numeros.js','js/app.js','js/vendor/qrcode.js','js/vendor/firebase-app-compat.js','js/vendor/firebase-app-check-compat.js','js/vendor/firebase-auth-compat.js','js/vendor/firebase-database-compat.js','manifest.webmanifest',
...['lilita','baloo-500','baloo-700'].map(f=>`fuentes/${f}.woff2`),
...['logo','banner','portada','panda','insignia','bolsa','fondo-claro','fondo-negro','fondo-verde'].map(f=>`img/${f}.webp`),
...['y','p','b','bg','r','g','c','k'].flatMap(f=>[`img/pandas/${f}.webp`]),
...Array.from({length:26},(_,i)=>`img/avatares/a${String(i+1).padStart(2,'0')}.webp`),
...Array.from({length:20},(_,i)=>`img/accesorios/${String(i+1).padStart(2,'0')}.webp`),
...['yellow-d6','yellow-d8','purple-d8','purple-d12','blue-d6','blue-d8','blue-d12','blue-d6-glitter','red-d6','red-d8','green-d20','clear-d6','pink-d12'].map(f=>`img/dados/${f}.webp`)];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CAJA).then(c=>{
  const trae=f=>fetch(f,{cache:'reload'}).then(r=>{if(!r.ok)throw Error(f);return c.put(f,r)}); // sin pasar por la copia del navegador
  // Una imagen que falte en el servidor no debe frenar toda la versión nueva; el código sí es obligatorio
  return Promise.all(BASE.map(f=>f.startsWith('img/')?trae(f).catch(()=>{}):trae(f)))}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CAJA).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return; // Firebase pasa directo
  const clave=e.request.mode==='navigate'?new Request('./'):e.request;
  const red=()=>fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CAJA).then(k=>k.put(clave,c))}return r});
  const fijo=/\/(img|fuentes|vendor)\//.test(u.pathname);
  e.respondWith(fijo?caches.match(clave).then(r=>r||red()):red().catch(()=>caches.match(clave)));
});
