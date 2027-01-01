// Keeps the Fixtures app working with no signal. Change VERSION whenever you upload new files.
// Its stores are named "fx-…" so they never clash with the Score Tracker's.
const VERSION = 'fx-v76';
const FILES = [
  './', 'manifest.webmanifest', 'crest.png', 'crest-gold.png',
  'tv/streamsport.png', 'tv/gaaplus.png', 'tv/tg4.png', 'tv/rte.png', 'tv/sporttg4-youtube.png',
  'sponsors/coop.png', 'sponsors/aib-club.png', 'sponsors/fulfil-u20-hurling.png', 'sponsors/dalata-u20-football.png',
  'sponsors/electric-ireland-minor-hurling.png', 'sponsors/electric-ireland-minor-football.png',
  '../fonts/barlow-400.woff2', '../fonts/barlow-600.woff2',
  '../fonts/barlow-condensed-600.woff2', '../fonts/barlow-condensed-800.woff2',
  '../icons/icon-192.png', '../icons/apple-touch-icon.png', '../icons/favicon-32.png'
];
self.addEventListener('install', e => {
  // The app's page is asked for afresh (not the copy a phone's browser keeps for 10 minutes, GitHub's setting), so the
  // one stored here is the newest. A page that drops partway isn't stored: the install is tried again next visit.
  // The other files are checked with GitHub too (no-cache): a logo replaced under the same name was stored as the old one
  // by a phone that had fetched it in the last 10 minutes.
  e.waitUntil(caches.open(VERSION).then(c => Promise.all([
    c.addAll(FILES.slice(1).map(f => new Request(f, { cache: 'no-cache' }))),
    fetch('./', { cache: 'reload' }).then(r => { if (!r.ok) throw new Error('page ' + r.status); return c.put('./', r); })
  ])).then(() => self.skipWaiting()));
});
// when GitHub published a page (it says so with each one)
const when = r => Date.parse(r.headers.get('last-modified') || '') || 0;
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('fx-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// The page: internet first so updates show, stored copy when there is no signal.
// The fixtures feed from munster.gaa.ie is not touched here: the page saves it itself.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // only a good copy of the app itself is stored: not an error page, nor another file opened in the browser
    const path = new URL(req.url).pathname, app = path === '/fixtures/' || path === '/fixtures/index.html';
    // wait for the whole of it: on a weak signal half a page can arrive, and half a page shows blank
    // A phone's browser may hand back the page it kept (for 10 minutes): if the stored copy is newer, that one opens,
    // so a new version shows as soon as this helper has it.
    const net = fetch(req).then(async r => {
      if (app && r.ok) {
        await r.clone().arrayBuffer();
        const saved = await caches.match('./');
        if (saved && when(r) && when(r) < when(saved)) return saved;
        const copy = r.clone(); caches.open(VERSION).then(c => c.put('./', copy));
      }
      return r;
    });
    net.catch(() => {});
    // an error page from GitHub (a fault there, or a deploy under way): open the stored copy instead, if there is one
    const good = app ? net.then(r => r.ok ? r : caches.match('./').then(hit => hit || r)) : net;
    // a poor signal (a packed ground) can hang for a minute: after 4 seconds, open the stored copy if there is one
    const slow = app ? new Promise(res => setTimeout(res, 4000)).then(() => caches.match('./')).then(hit => hit || good) : good;
    e.respondWith(Promise.race([good, slow]).catch(err => app ? caches.match('./') : Promise.reject(err))); // no signal: the stored app, for the app only
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
