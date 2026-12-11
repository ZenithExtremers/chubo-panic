// 毎回サーバーの新しい版を確かめ、つながらないときだけ保存分を使う
const VERSION = '1.0.1', PREFIX = 'chubo-panic-', CACHE = PREFIX + VERSION;
const FILES = ['./', 'index.html', 'style.css', 'js/config.js', 'js/engine.js', 'js/draw.js', 'js/audio.js', 'js/main.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/pan.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// 同じドメインに他のアプリもあるので、自分の保存分だけ消す
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFIX) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), 5000);
      const res = await fetch(r.url, { cache: 'no-store', signal: ac.signal }); clearTimeout(t);
      if (res.ok) { e.waitUntil(c.put(r.url, res.clone())); return res; }
      return (await c.match(r, { ignoreSearch: true })) || res;
    } catch (_) { return (await c.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' && (await c.match('index.html'))) || Response.error(); }
  })());
});
