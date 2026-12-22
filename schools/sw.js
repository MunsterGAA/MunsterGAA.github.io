// Keeps the Schools app working with no signal. Change VERSION whenever you upload new files.
// Its stores are named "sc-…" so they never clash with the other apps'.
const VERSION = 'sc-v4';
const FILES = [
  './', 'manifest.webmanifest', 'data.json', '../fixtures/crest.png',
  '../fonts/barlow-400.woff2', '../fonts/barlow-600.woff2',
  '../fonts/barlow-condensed-600.woff2', '../fonts/barlow-condensed-800.woff2',
  '../icons/icon-192.png', '../icons/apple-touch-icon.png', '../icons/favicon-32.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('sc-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// The page and the spare copy of the games: internet first so updates show, stored copy when there is no signal.
// The games copied every 30 minutes (from raw.githubusercontent.com) are not touched here: the page saves them itself.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isData = new URL(req.url).pathname.endsWith('/schools/data.json');
  if (req.mode === 'navigate' || isData) {
    const key = isData ? 'data.json' : './';
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(key, copy)); return r; })
      .catch(() => caches.match(key)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
