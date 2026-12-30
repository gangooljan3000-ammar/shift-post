const V = 'portal-v2';
const SHELL = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.hostname === 'api.github.com') return;
  const fonts = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !fonts) return;
  if (fonts) {
    e.respondWith(caches.open(V).then(async c => {
      const m = await c.match(r);
      const f = fetch(r).then(x => { c.put(r, x.clone()); return x; }).catch(() => m);
      return m || f;
    }));
    return;
  }
  const key = u.origin + u.pathname;           // بدون query، تا کش پر نشود
  e.respondWith(
    fetch(r).then(x => {
      if (x.ok) { const y = x.clone(); caches.open(V).then(c => c.put(key, y)); }
      return x;
    }).catch(async () => {
      const m = await caches.match(key);
      if (m) return m;
      if (r.mode === 'navigate' && !u.pathname.includes('/lessons/')) return caches.match('./index.html');
      return Response.error();
    })
  );
});
