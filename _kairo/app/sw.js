/* Echo service worker: precache the app, network-first for pages, cache-first for assets */
const V = 'kairo-v1';
const FILES = ["./","start.js","pad.js", "app.css", "data/skills.json", "data/words5.txt", "icons/apple-touch-icon.png", "icons/favicon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "index.html", "js/ai.js", "js/chat.js", "js/core.js", "js/games.js", "js/pdf.js", "js/skills.js", "js/tools.js", "manifest.webmanifest", "vendor/jszip.min.js", "vendor/leaflet/images/layers-2x.png", "vendor/leaflet/images/layers.png", "vendor/leaflet/images/marker-icon-2x.png", "vendor/leaflet/images/marker-icon.png", "vendor/leaflet/images/marker-shadow.png", "vendor/leaflet/leaflet.css", "vendor/leaflet/leaflet.js", "vendor/marked.min.js", "vendor/pdf.min.js", "vendor/pdf.worker.min.js", "vendor/purify.min.js", "vendor/qrcode.js", "vendor/tabler/fonts/tabler-icons.woff2", "vendor/tabler/tabler-icons.min.css", "vendor/xlsx.full.min.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^kairo-v[0-9]+$/.test(k) && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin && !u.hostname.endsWith('tile.openstreetmap.org') && !u.hostname.includes('fonts.g')) return;
  if (u.hostname.endsWith('tile.openstreetmap.org')) { e.respondWith(caches.open('kairo-tiles').then(async c => { const hit = await c.match(e.request); const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit); return hit || net; })); return; }
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put('./', cp)); return r; }).catch(() => caches.match('./'))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => { if (r.ok && (u.origin === location.origin || u.hostname.includes('fonts.g'))) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return r; })));
});
