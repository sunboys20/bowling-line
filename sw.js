// Offline: this site's own files network-first (updates arrive right away), saved copy when there is no signal.
// Google Fonts: font files are versioned -> saved copy first; the font CSS -> network first, saved copy offline.
const CACHE = 'bowling-line-v1';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = (req, res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === 'https://fonts.gstatic.com') {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => keep(e.request, res))));
    return;
  }
  if (url.origin !== self.location.origin && url.origin !== 'https://fonts.googleapis.com') return;
  e.respondWith(
    fetch(e.request)
      .then(res => keep(e.request, res))
      .catch(() => caches.match(e.request, { ignoreSearch: url.origin === self.location.origin })
        .then(hit => hit || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
