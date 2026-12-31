const C='inkline-v3',FILES=['./','index.html','Inkline.html','export.js','extra.js','look.js','anim.js','vendor/rock.jpg','vendor/jspdf.umd.min.js','vendor/fonts.js','manifest.webmanifest','icon.png'];
self.oninstall=e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>skipWaiting()));
self.onactivate=e=>e.waitUntil(clients.claim());
/* сначала сеть (свежая версия), без интернета — кэш */
self.onfetch=e=>{if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))};
