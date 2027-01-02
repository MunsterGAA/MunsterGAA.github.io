// Keeps the app working with no signal: everything is stored on the phone
// after the first visit. Change VERSION whenever you upload new files.
const VERSION = 'v42';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'fonts/barlow-400.woff2', 'fonts/barlow-600.woff2',
  'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-800.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png', 'icons/favicon-32.png',
  // "Live on" logos for the photo (tv/ and sponsors/ hold copies of the Fixtures app's files: keep them in step)
  'tv/streamsport.png', 'tv/tg4.png', 'tv/sporttg4.png', 'tv/youtube.png', 'tv/gaaplus.png', 'tv/rte.png',
  // sponsors' logos for the photo
  'sponsors/coop.png', 'sponsors/aib-club.png', 'sponsors/fulfil-u20-hurling.png', 'sponsors/dalata-u20-football.png',
  'sponsors/electric-ireland-minor-hurling.png', 'sponsors/electric-ireland-minor-football.png'
];
self.addEventListener('install', e => {
  // Each file is checked with GitHub (no-cache), not taken from the copy a phone's browser keeps for 10 minutes: a new
  // version that arrived within 10 minutes of the app being opened stored the old page under its own name.
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && !k.startsWith('fx-') && !k.startsWith('sc-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// when GitHub published a page (it says so with each one)
const when = r => Date.parse(r.headers.get('last-modified') || '') || 0;
// The page itself: try the internet first so updates show, fall back to the stored copy.
// Everything else: stored copy first.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const path = new URL(req.url).pathname;
  if (path.startsWith('/preview/') || path.startsWith('/fixtures/') || path.startsWith('/schools/')) return; // these look after themselves
  if (req.mode === 'navigate') {
    // the bare address: the stored app at once. It moves itself to /index.html, where the wait below applies: a weak signal is waited out once, not twice
    if (path === '/') { e.respondWith(caches.match('index.html').then(hit => hit || fetch(req))); return; }
    // only a good copy of the app itself is stored: not an error page, nor another file opened in the browser
    const app = path === '/' || path === '/index.html';
    // wait for the whole of it: on a weak signal half a page can arrive, and half a page shows blank
    // A phone's browser may hand back the page it kept (for 10 minutes), above all for a Keep score link, which is an
    // address of its own: if the stored copy is newer, that one opens and stays stored (as in the Fixtures app).
    const net = fetch(req).then(async r => {
      if (app && r.ok) {
        await r.clone().arrayBuffer();
        const saved = await caches.match('index.html');
        if (saved && when(r) && when(r) < when(saved)) return saved;
        const copy = r.clone(); caches.open(VERSION).then(c => c.put('index.html', copy));
      }
      return r;
    });
    net.catch(() => {});
    // an error page from GitHub (a fault there, or a deploy under way): open the stored app instead, if there is one
    const good = app ? net.then(r => r.ok ? r : caches.match('index.html').then(hit => hit || r)) : net;
    // a poor signal (a packed ground) can hang for a minute: after 4 seconds, open the stored app if there is one
    const slow = app ? new Promise(res => setTimeout(res, 4000)).then(() => caches.match('index.html')).then(hit => hit || good) : good;
    e.respondWith(Promise.race([good, slow]).catch(err => app ? caches.match('index.html') : Promise.reject(err))); // no signal: the stored app, for the app only
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
