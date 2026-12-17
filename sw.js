const CACHE = 'nova-v10';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './app.css', './i18n.js', './store.js', './pack-foods.js', './pack-content.js', './pack-conditions.js', './views-book.js', './data.js', './content.js',
  './views-health.js', './views-nutrition.js', './views-fitness.js', './views-more.js', './views-market.js',
  './views-owner.js', './modals.js', './onboarding.js', './app.js',
  './icon.svg', './icon-mono.svg', './icon-192.png', './icon-512.png', './og.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(()=>self.skipWaiting()).catch(()=>{}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
      return res;
    }).catch(()=> caches.match('./index.html')))
  );
});
