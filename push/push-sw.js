/* NOVIA — service worker للإشعارات (push)
 * ------------------------------------------------------------------
 * ده الملف اللي بيستقبل الإشعار والتطبيق مقفول.
 * لو التطبيق عنده service worker أصلاً (sw.js)، الكود اللي تحت ده
 * هو اللي بيتضاف له بالظبط (نفس الـlisteners) — سيب الباقي زي ما هو.
 */
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (err) {
    data = { title: 'نوفيا', body: (event.data && event.data.text && event.data.text()) || '' };
  }
  const title = data.title || 'نوفيا';
  const options = {
    body: data.body || '',
    tag: data.tag || 'novia',
    icon: '../icon-192.png',
    badge: '../icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    vibrate: [90, 40, 90],
    data: { url: data.url || '../' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '../';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) { client.navigate(url).catch(() => {}); return client.focus(); }
      }
      return self.clients.openWindow(url);
    })
  );
});
