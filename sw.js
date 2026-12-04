/* PRISMFALL offline support for the web build: the game shell is cached on first visit,
   audio is cached the first time it plays. Bump VERSION whenever game files change. */
const VERSION = 'prismfall-1.3.0';
const SHELL = ['./', 'index.html', 'privacy.html', 'manifest.webmanifest', 'css/prismfall.css',
  'js/core.js', 'js/shell.js', 'js/audio.js', 'js/render.js', 'js/game.js', 'js/native.js',
  'fonts/unbounded-latin-600-normal.woff2', 'fonts/unbounded-latin-800-normal.woff2',
  'fonts/outfit-latin-400-normal.woff2', 'fonts/outfit-latin-600-normal.woff2', 'fonts/outfit-latin-700-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && /\.(mp3|png|woff2)$/.test(u.pathname)) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return r;
  })));
});
