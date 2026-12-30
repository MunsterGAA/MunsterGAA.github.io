// Keeps the Schools app working with no signal. Change VERSION whenever you upload new files.
// Its stores are named "sc-…" so they never clash with the other apps'.
const VERSION = 'sc-v21';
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
  const path = new URL(req.url).pathname, isData = path.endsWith('/schools/data.json');
  if (req.mode === 'navigate' || isData) {
    const key = isData ? 'data.json' : './';
    // only a good copy is stored: not an error page, nor another file opened in the browser
    const app = path === '/schools/' || path === '/schools/index.html', keep = isData || app;
    // the stored copy of the games is marked, so the app can say "No signal"
    const stored = () => caches.match(key).then(hit => hit && isData ? new Response(hit.body, { headers: { 'Content-Type': 'application/json', 'x-offline': '1' } }) : hit);
    // wait for the whole of it: on a weak signal half a page can arrive, and half a page shows blank
    const net = fetch(req).then(async r => { if (keep && r.ok) { const copy = r.clone(); await r.clone().arrayBuffer(); caches.open(VERSION).then(c => c.put(key, copy)); } return r; });
    net.catch(() => {});
    // an error page from GitHub (a fault there, or a deploy under way): use the stored copy instead, if there is one
    const good = keep ? net.then(r => r.ok ? r : stored().then(hit => hit || r)) : net;
    // a poor signal can hang for a minute: after 4 seconds, open the stored page if there is one
    const slow = app ? new Promise(res => setTimeout(res, 4000)).then(() => caches.match(key)).then(hit => hit || good) : good;
    e.respondWith(Promise.race([good, slow]).catch(err => keep ? stored() : Promise.reject(err))); // no signal: the stored copy, for the app and the games only
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
