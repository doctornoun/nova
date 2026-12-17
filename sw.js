const CACHE = 'nova-v16';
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
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // network-first: always try the live file, fall back to cache when offline
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.status === 200){
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
      }
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
  );
});
