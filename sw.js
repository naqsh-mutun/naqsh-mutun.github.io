// Always the newest copy from the network; the saved copy only when there is no internet.
const CACHE = 'naqsh-1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/lame.min.js', '/icon-192.png'])).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // the class data never passes here
  const key = r.mode === 'navigate' ? '/' : u.pathname;
  const saved = () => caches.match(key);
  const live = fetch(r.mode === 'navigate' ? u.pathname + u.search : r, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {})); }
    return res;
  });
  // a very weak network must not leave a blank page: after 6 seconds the saved copy opens
  const slow = new Promise(ok => setTimeout(ok, 6000)).then(saved).then(hit => hit || live);
  e.respondWith(Promise.race([live, slow]).catch(() => saved().then(hit => hit || Response.error())));
});

// A note from the teacher, or a recitation to him, while the app is closed
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (x) {}
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window' }), apple = /iPad|iPhone|Macintosh/.test(navigator.userAgent);
    if (!apple && open.some(c => c.visibilityState === 'visible' && c.focused)) return; // he is in the app and sees it there. Apple asks that every note be shown
    await self.registration.showNotification(d.title || 'نقش', { body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', dir: 'rtl', lang: 'ar', tag: d.id || 'naqsh', data: { go: d.go || '' } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = (e.notification.data || {}).go || '';
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (open.length) { open[0].postMessage({ go }); return open[0].focus(); }
    return self.clients.openWindow('/?go=' + encodeURIComponent(go));
  })());
});
