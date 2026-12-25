const V = 'vkusy-2';
const FILES = ['./', 'index.html', 'style.css', 'data.js', 'calc.js', 'kitchen.js', 'app.js', 'manifest.json', 'icons/180.png', 'icons/192.png', 'icons/512.png',
  ...['adj.jpg', 'imer.jpg', 'khin.jpg', 'khar.jpg', 'badr.jpg', 'chakh.jpg', 'lobio.jpg', 'pela.jpg', 'tkem.jpg', 'tarkh.jpg', 'szech.jpg'].map(f => 'img/' + f)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('vkusy-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
