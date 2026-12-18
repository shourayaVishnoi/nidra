const C='nidra-8977ae0401',VO='nidra-voice',FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C&&x!=VO).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// the page itself: newest when online, the kept copy when not
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||new URL(r.url).origin!=location.origin)return;
  if(r.mode=='navigate')e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(C).then(c=>c.put('./',y)))}return x}).catch(()=>caches.match('./')));
  else if(r.url.includes('/voice/'))e.respondWith(caches.open(VO).then(async c=>{const h=await c.match(r.url);if(h)return h;const x=await fetch(r.url);if(x.ok)await c.put(r.url,x.clone());return x})); // each voice is kept once heard
  else e.respondWith(caches.match(r).then(x=>x||fetch(r)))});
