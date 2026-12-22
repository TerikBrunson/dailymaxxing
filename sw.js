// Newest version when online, last good copy when offline or on a slow signal.
const CACHE = 'dailymaxxing';
const FILES = ['./', 'style.css', 'app.js', 'core.js', 'exercises.js', 'fonts/archivo.woff2', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), old = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!old) return net;
    e.waitUntil(net.catch(() => {}));
    return Promise.race([net.catch(() => old), new Promise(r => setTimeout(r, 2500, old))]);
  })());
});
