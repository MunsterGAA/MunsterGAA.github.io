// © 2026 Munster GAA. All rights reserved.
// Copies the post-primary schools games from munstergaapps.ie into one small file
// (data.json) for the Schools app. Phones can't read munstergaapps.ie directly, so a
// GitHub job runs this every 30 minutes (see .github/workflows/schools.yml).
//
//   node schools/update.mjs [file] [--full]
//
// Without --full it re-reads all fixtures, the group tables and the last three weeks of results,
// and keeps older results from the last copy. --full re-reads every result (done once a night).
// The tables come from munstergaapps.ie's own Tables page: its lists of results miss some games
// that its tables include.
// Names are tidied of stray characters only: spelling fixes live in schools/index.html.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SITE = 'https://munstergaapps.ie';
const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--')) || fileURLToPath(new URL('data.json', import.meta.url));
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
const since = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10), day = new Date().toISOString().slice(0, 10);
// A last copy more than three weeks old (the job off for a time, or the spare copy refreshed here) is read in full:
// a daytime read would leave a hole between that copy's newest results and the three weeks read now.
const full = args.includes('--full') || !old || !(typeof old.checked === 'string' && old.checked.slice(0, 10) > since);
// a school season runs September to August: the year it starts in
const seasonOf = d => +d.slice(0, 4) - (+d.slice(5, 7) >= 9 ? 0 : 1), seasonNow = seasonOf(day);

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const chr = n => { try { return String.fromCodePoint(n); } catch { return ''; } }; // "&#99999999;" is no character: left out (it stopped every run)
const ent = s => s.replace(/&#(\d+);/g, (_, n) => chr(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => chr(parseInt(n, 16)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const text = s => ent(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/[\u0000-\u001f\u007f-\u009f`]/g, '').replace(/\s+/g, ' ').trim();
const pad = n => String(n).padStart(2, '0');

function isoDate(s) { // "Wednesday 18th Nov 2026" -> "2026-11-18"
  const m = /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/.exec(s || '');
  return m && MONTHS[m[2].toLowerCase()] ? `${m[3]}-${pad(MONTHS[m[2].toLowerCase()])}-${pad(m[1])}` : null;
}
const score = s => { const m = /^(\d{1,2})-(\d{1,3})$/.exec(s || ''); return m ? [+m[1], +m[2]] : null; };

// Which competition: code (H/F), age (15/17/19) and grade (A-E, or Dev for development)
const STEMS = { 'corn-ui-mhuiri': 'F19A', 'corn-an-artaigh': 'H19A', 'corn-thomais-mhic-choilm': 'H19B', 'corn-risteard-ui-mhathuana': 'H19C', 'corn-risteard-ui-mhathuna': 'H19C' };
function compKey(code, slug, name) {
  const c = code === 'hurling' ? 'H' : 'F';
  let m = /(?:^|-)u?(15|17|19)-?([a-e])-?([fh])(?:-|$)/.exec(slug) || /\b(15|17|19)\s*([A-E])\s*([FH])\b/i.exec(name);
  if (m) return c + m[1] + m[2].toUpperCase();
  m = /u(15|17|19)\b.*\bdev/i.exec(slug.replace(/-/g, ' ')) || /u(15|17|19)\b.*\bdev/i.exec(name);
  if (m) return c + m[1] + 'Dev';
  for (const [stem, k] of Object.entries(STEMS)) if (slug.includes(stem)) return k;
  return null;
}
function tidyRound(r) {
  r = r.replace(/^Cup Division \d+ - /i, '').replace(/\s+/g, ' ').trim();
  if (/^\d+$/.test(r)) return 'Round ' + r;
  return r.replace(/^FINAL$/, 'Final').replace(/Prelim(?:inary)?\s+QF\b/i, 'Preliminary Quarter Final').replace(/Prelim\b/i, 'Preliminary').replace(/Quarter[ -]?Finals?\s*(\d?)/i, (_, n) => 'Quarter-final' + (n ? ' ' + n : ''))
    .replace(/Semi[ -]?Finals?\s*(\d?)/i, (_, n) => 'Semi-final' + (n ? ' ' + n : '')).replace(/Preliminary Quarter-final/, 'Preliminary quarter-final');
}

const unknown = new Set(); // this season's school competitions the job can't place: reported at the end of the run
function parse(html, results) {
  const out = []; let date = null;
  const re = /fix_res_date[^>]*>([^<]*)<|<div class="competition">([\s\S]*?)(?=<div class="competition">|<h3 class="fix_res_date|$)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[1] !== undefined) { date = isoDate(m[1]); continue; }
    const b = m[2], get = (p, s = b) => { const x = p.exec(s); return x ? text(x[1]) : ''; };
    const link = (/competition-name[^>]*>\s*<a href="([^"]*)"/.exec(b) || [])[1] || '';
    const [, code, level, , slug] = link.split('/').filter(Boolean).concat(['', '', '', '', '']);
    if (level !== 'school' || !date) continue; // inter-county and club games are in the Fixtures app
    const title = get(/competition-name[^>]*>([\s\S]*?)<\/div>/);
    const [base, ...rest] = title.split(' - ');
    const k = compKey(code, slug, base);
    if (!k) { console.warn('Unknown competition, left out:', JSON.stringify(title), JSON.stringify(link)); if (seasonOf(date) === seasonNow && base.trim()) unknown.add(base.trim().slice(0, 120)); continue; }
    // one block holds every game of that competition and round on the day, one row each (with its venue after it)
    for (const row of b.split(/(?=<div class="[^"]*\bcomp_details\b)/).slice(1)) {
      const g = { d: date, t: get(/class="time[^"]*"[^>]*>([\s\S]*?)<\/div>/, row), c: k,
        r: tidyRound(rest.join(' - ')), h: get(/home_team[^>]*>([\s\S]*?)<\/div>/, row), a: get(/away_team[^>]*>([\s\S]*?)<\/div>/, row),
        v: get(/more_info[^>]*>([\s\S]*?)<\/div>/, row).replace(/^Venue:\s*/i, '').replace(/^TBC$/i, ''), u: link };
      const grp = /\bGroup\s*(\d+)/i.exec(base); if (grp) g.g = 'Group ' + grp[1];
      if (/\bKO\b/.test(base) || /final|semi|quarter|prelim/i.test(g.r)) g.ko = 1;
      if (!/^\d{1,2}:\d{2}$/.test(g.t)) delete g.t; else g.t = g.t.padStart(5, '0');
      if (!g.v) delete g.v; if (!g.r) delete g.r;
      if (results) {
        const hs = score(get(/home_score[^>]*>([\s\S]*?)<\/div>/, row)), as = score(get(/away_score[^>]*>([\s\S]*?)<\/div>/, row));
        if (hs && as && (hs[0] + hs[1] + as[0] + as[1] > 0)) { g.hs = hs; g.as = as; } else g.ns = 1; // no score entered (often a walkover)
      }
      out.push(g);
    }
  }
  return out;
}

// munstergaapps.ie not answering at all (no connection, a timeout, a server error), as against a change on the site.
// GitHub's machines can't always reach it for a few minutes while it answers everyone else, so a run that can't
// reach it ends quietly, and only the third such run in a row fails (GitHub then emails the owner).
// Unreachable: no connection, a timeout, a server error (5xx), "too many requests" (429) or a firewall (403).
// Changed: any other answer that isn't the feed (404, a web page in place of the data, ok:false), which
// means munstergaapps.ie has changed: that fails at once.
class Unreachable extends Error {}
class Changed extends Error {}
const byHand = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch';
// The site has changed (the feed gone, a web page in place of the data, no games found): the run fails and emails
// the owner the first time, then about once a day (every 24th run, counted in `changed`) while it lasts, not on
// every run. A run started by hand always fails. The last copy is kept.
function siteChanged(e) {
  if (!old || byHand) throw e;
  const changed = (old.changed || 0) + 1, msg = /may have changed/.test(e.message) ? e.message : `${e.message}: munstergaapps.ie may have changed. Last copy kept.`;
  writeFileSync(file, JSON.stringify({ ...old, changed }));
  if (changed % 24 === 1) throw new Error(`${msg} (${changed} check${changed > 1 ? 's' : ''} in a row)`);
  console.log(`::warning::${msg} (${changed} checks in a row). An email goes about once a day while this lasts.`);
  process.exit(0);
}
const why = e => e.cause ? `${e.message} (${e.cause.code || e.cause.message})` : e.message;
const DEADLINE = Date.now() + 7 * 60e3; // GitHub stops the job at 10 minutes: give up in good time if the site is crawling
async function page(feed, n, size = 50) {
  // checked before every page: a site that crawled but still answered each page never reached the check further down,
  // and GitHub stopped the job at 10 minutes with nothing saved and no miss counted (found 31 Dec 2026)
  if (Date.now() > DEADLINE) throw new Unreachable(`${feed} page ${n}: munstergaapps.ie is answering too slowly`);
  const url = `${SITE}/fixtures-results/?ajax=1&feed_type=${feed}&page=${n}&size=${size}`;
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'MunsterGAA-Schools-app (+https://munstergaa.github.io/schools/)' }, signal: AbortSignal.timeout(60e3) });
      if (!r.ok) { const x = new Error('HTTP ' + r.status); x.changed = r.status < 500 && r.status !== 403 && r.status !== 429; throw x; }
      let j;
      try { j = await r.json(); } catch (x) { x.changed = x instanceof SyntaxError; throw x; } // not the data (a cut-off reply is a network fault)
      if (!j || !j.ok) { const x = new Error('bad reply'); x.changed = true; throw x; }
      return j;
    } catch (e) {
      // munstergaapps.ie sometimes drops out for a minute: wait 10s, 30s, then 60s before giving up
      if (i >= 3 || Date.now() > DEADLINE) throw new (e.changed ? Changed : Unreachable)(`${feed} page ${n}: ${why(e)}`);
      await new Promise(res => setTimeout(res, [10e3, 30e3, 60e3][i]));
    }
  }
}
// The days on a page in the order listed, each with how many games (rows) it has there
const daysOn = html => {
  const out = [];
  for (const m of html.matchAll(/fix_res_date[^>]*>([^<]*)<|<div class="[^"]*\bcomp_details\b/g)) {
    if (m[1] !== undefined) out.push({ d: isoDate(m[1]), n: 0 }); else { if (!out.length) out.push({ d: null, n: 0 }); out.at(-1).n++; }
  }
  return out;
};
// One day's games can lie across the end of a page, and munstergaapps.ie lists the games of a day in no fixed order:
// differently on one page and the next. So one game could come on both pages and another on neither, and a game that
// was on the site was missing from the app (31 Dec 2026: a result was on neither page 16 nor 17 for a time; 217 of
// the 248 fixtures were at 12:30, so every page of them ends among such games). Each day that lies across a page
// end is therefore read again whole, in one request: a page of another size (the site gives up to 100 games a page)
// that begins before the day and ends after it. The reply itself shows whether it did: if not (the list moved
// meanwhile), the next size is tried, 3 at most; then the day stays as the pages gave it. If the site ever stops
// giving pages of other sizes (fewer games than asked for, with more to come), no more are asked for on that run.
let oneSize = false;
async function wholeDays(feed, games, pages) {
  if (oneSize) return;
  let at = 0; const start = pages.map(p => { const s = at; at += p.reduce((n, x) => n + x.n, 0); return s; }); // each page's first place in the list
  const done = new Set();
  for (let i = 0; i + 1 < pages.length; i++) {
    const D = pages[i].at(-1)?.d;
    if (!D || done.has(D) || pages[i + 1][0]?.d !== D) continue;
    done.add(D);
    if (games.cut && D <= games.cut) continue; // a daytime read takes that day and older from the last copy
    let j = i + 1; while (pages[j].length === 1 && pages[j + 1]?.[0]?.d === D) j++; // (a day longer than a page)
    const a = start[i + 1] - pages[i].at(-1).n, b = start[j] + pages[j][0].n - 1; // the day's first and last places
    let tries = 0, got = false;
    for (let s = 100; s > b - a + 1 && tries < 3 && !got; s--) {
      const q = Math.floor(a / s);
      if (!(q * s < a || a === 0) || !((q + 1) * s - 1 > b)) continue; // this size has a page end inside the day
      tries++;
      const w = await page(feed, q, s), wd = daysOn(w.html || ''), k = wd.findIndex(x => x.d === D);
      if (w.hasMore && wd.reduce((n, x) => n + x.n, 0) < s) { oneSize = true; console.warn(`munstergaapps.ie gave fewer games than the ${s} asked for: days that lie across two pages are kept as the pages gave them.`); return; }
      if (k < 0 || !(k > 0 || q === 0) || !(k < wd.length - 1 || !w.hasMore)) continue; // not the whole day after all
      const fresh = parse(w.html || '', feed === 'results').filter(g => g.d === D), had = games.filter(g => g.d === D);
      if (fresh.length < new Set(had.map(key)).size - 1) continue; // far fewer games than the pages had: not trusted
      const rest = games.filter(g => g.d !== D); games.length = 0; games.push(...rest, ...fresh); got = true;
    }
    if (!got) console.warn(`${feed}: the games on ${D} lie across two pages and couldn't be read in one piece. Kept as the pages gave them.`);
  }
}
async function read(feed, stopBefore) {
  const games = [], pages = [];
  for (let n = 0; n < 60; n++) {
    const j = await page(feed, n), gs = parse(j.html || '', feed === 'results');
    games.push(...gs); pages.push(daysOn(j.html || ''));
    const dates = [...(j.html || '').matchAll(/fix_res_date[^>]*>([^<]*)</g)].map(x => isoDate(x[1])).filter(Boolean).sort();
    // dates but no games: the site's layout has changed, so stop rather than save a copy with games missing
    if (dates.length && !/class="[^"]*\bhome_team/.test(j.html)) throw new Changed(`${feed} page ${n}: no games found. munstergaapps.ie may have changed. Last copy kept.`);
    if (!dates.length && j.hasMore) {
      // an empty page that says there's more: if the next page has games, this one was a glitch, and stopping
      // here would lose every older result; a run like that is counted as a miss
      const k = await page(feed, n + 1);
      if (/fix_res_date/.test(k.html || '')) throw new Unreachable(`${feed} page ${n}: came back empty`);
    }
    if (!j.hasMore || !dates.length) break;
    if (stopBefore && dates[0] < stopBefore) { games.cut = dates[0]; break; } // where a daytime read stopped: that day may go on to the next page
  }
  games.rows = pages.flat().reduce((n, x) => n + x.n, 0); // every game listed, school or not
  await wholeDays(feed, games, pages);
  return games;
}

// The group tables on munstergaapps.ie, this season only: one entry per group, each row
// [school, played, won, drawn, lost, scored, conceded, points] in the order shown there.
async function readTables(uuids) {
  const r = await fetch(`${SITE}/fixtures-results/`, { headers: { 'User-Agent': 'MunsterGAA-Schools-app (+https://munstergaa.github.io/schools/)' }, signal: AbortSignal.timeout(60e3) });
  if (!r.ok) throw new (r.status < 500 && r.status !== 403 && r.status !== 429 ? Changed : Error)('Tables page: HTTP ' + r.status); // gone (404): changed; down or a firewall: not answering
  const html = await r.text(), at = html.indexOf('id="accordion_tables"');
  if (at < 0) throw new Changed('Tables page: no tables found');
  const part = html.slice(at, html.indexOf('</footer>', at) > 0 ? html.indexOf('</footer>', at) : undefined);
  const tables = []; let code = '';
  const re = /<h3 class="grade">([^<]*)<\/h3>|data-comp_id="([^"]*)"|<h4[^>]*>([^<]*)<\/h4>([\s\S]*?)<\/table>/g;
  let m, uuid = '';
  while ((m = re.exec(part))) {
    if (m[1] !== undefined) { code = /hurl/i.test(m[1]) ? 'hurling' : 'football'; continue; }
    if (m[2] !== undefined) { uuid = m[2]; continue; }
    const title = text(m[3]);
    const k = uuids.get(uuid) || compKey(code, title.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title);
    if (!k) { console.warn('Unknown competition table, left out:', title); continue; }
    const rows = [];
    for (const tr of m[4].matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
      const td = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => text(x[1]));
      // columns: #, school, points, played, won, lost, drawn, scored, conceded, points
      if (td.length >= 10 && td[1]) rows.push([td[1], +td[3], +td[4], +td[6], +td[5], +td[7], +td[8], +td[9]]);
    }
    if (!rows.length) continue;
    const t = { c: k, rows }, grp = /\bGroup\s*(\d+)/i.exec(title); if (grp) t.g = 'Group ' + grp[1];
    tables.push(t);
  }
  // tables on the page but none could be read (e.g. a column added or taken away): the layout has changed
  // (any table at all: one the pattern above no longer finds, a heading changed, is a changed layout too)
  if (!tables.length && /<table\b/i.test(part)) throw new Changed('Tables page: tables found but none could be read');
  return tables;
}

const key = g => [g.d, g.c, g.h, g.a].join('|');
const sortG = (a, b) => (a.d + (a.t || '')).localeCompare(b.d + (b.t || '')) || a.h.localeCompare(b.h);

let fixtures, results, shrunk = null;
try {
  fixtures = await read('fixtures');
  // an empty or much shorter list while the last copy has games to come: the site may have sent a page with nothing
  // on it (its reply to a page past the end), so it counts as a miss and the last copy is kept, not saved with the
  // games gone. But games really taken off the site (later-round games deleted after a draw) read the same each
  // time: the same shorter list read on 3 runs in a row (counted in `shrunk`), or on a run started by hand, is kept.
  const ahead = list => list.filter(g => g.d > day).length, was = ahead(old?.fixtures || []), left = ahead(fixtures);
  if (was >= 10 && left < was / 2) {
    const seen = old.shrunk?.n === left ? old.shrunk.k + 1 : 1;
    if (seen < 3 && !byHand) { shrunk = { n: left, k: seen }; throw new Unreachable(`fixtures: only ${left} games to come, against ${was} in the last copy (read ${seen} time${seen > 1 ? 's' : ''})`); }
    console.log(`::warning::Only ${left} games to come, against ${was} in the last copy: read the same ${byHand ? 'on a run started by hand' : '3 times in a row'}, so taken as the site's own list.`);
  }
  results = await read('results', full ? null : since);
  // Games are listed, but not one school game could be read among them, while the last copy has school games to come
  // (or results from the days just read): the site's links or competition names have changed. Until 2 Jan 2027 that
  // emptied the app's fixtures after three runs, and dropped three weeks of results, with no failed run.
  if (old && !fixtures.length && !results.length && fixtures.rows + results.rows > 0 &&
    ((old.fixtures || []).some(g => g.d >= day) || (old.results || []).some(g => g.d > (results.cut || '9999'))))
    throw new Changed('Games are listed, but not one school game could be read among them');
} catch (e) {
  if (e instanceof Changed) siteChanged(e);
  // a run started by hand always reports a failure; a scheduled one only after 3 misses in a row
  if (!(e instanceof Unreachable) || !old || byHand) throw e;
  // the count is saved every time (the workflow saves the copy even when this run fails), so an outage
  // emails at the 3rd miss in a row, then only every 12th (about twice a day), not on every run
  const missed = (old.missed || 0) + 1;
  const { shrunk: gone, ...rest } = old; // the count of short reads doesn't outlive a run that read the fixtures whole ("3 runs in a row")
  writeFileSync(file, JSON.stringify({ ...(fixtures && !shrunk ? rest : old), missed, ...(shrunk ? { shrunk } : {}) }));
  if (missed === 3 || missed > 3 && (missed - 3) % 12 === 0) throw new Error(`${e.message}. munstergaapps.ie hasn't answered properly for ${missed} checks in a row (last good check ${old.checked}). Last copy kept.`);
  console.log(`::warning::munstergaapps.ie didn't answer properly (${e.message}). Missed check ${missed} in a row: an email goes at the 3rd, then every 12th. Last copy kept.`);
  process.exit(0);
}
const uuidOf = g => (/([0-9a-f]{8}-[0-9a-f-]{27,})\/?$/.exec(g.u || '') || [])[1];
// a full read that came back with less than half the results of the last copy (the site sent an empty page part-way):
// keep the older results from the last copy, as on a daytime run, rather than lose them until the next night
const short = full && old?.results?.length >= 50 && results.length < old.results.length / 2;
if (short) console.log(`::warning::Only ${results.length} results read, against ${old.results.length} in the last copy: older results kept from it.`);
if (!full || short) { // keep older results from the last copy (the oldest day read may be cut off part-way, so it comes from the last copy too)
  // (until 30 Dec 2026 this was the oldest school game read: when that was the only day with school games in the
  // pages read, the first match day of a season, its results were dropped until the night's full read)
  // (no school result at all in the pages read: every result of the last copy is kept, not cut at where the read stopped)
  const from = !results.length ? '9999' : results.cut || results.reduce((m, g) => g.d < m ? g.d : m, '9999');
  results = results.filter(g => g.d > from).concat((old.results || []).filter(g => g.d <= from));
}
// a game listed twice is kept once; but two later-round games on one day can both read "Winner of Quarter Final v
// Winner of Quarter Final", so those are numbered (the app does the same)
const open = g => /^winner of/i.test(g.h) && /^winner of/i.test(g.a);
const dedupe = list => { const n = new Map();
  return [...new Map(list.map(g => { let k = key(g); if (open(g)) { const i = (n.get(k) || 0) + 1; n.set(k, i); k += '|' + i; } return [k, g]; })).values()].sort(sortG); };
// Links to each competition's page on munstergaapps.ie are stored once, and games point to them by number
const oldLinks = old?.links || [];
for (const g of results) if (typeof g.u === 'number') g.u = oldLinks[g.u] || '';
const links = [...new Set([...fixtures, ...results].map(g => g.u).filter(Boolean))].sort();
const at = new Map(links.map((u, i) => [u, i]));
for (const g of [...fixtures, ...results]) { if (g.u) g.u = at.get(g.u); else delete g.u; }
const uuids = new Map([...fixtures, ...results].filter(g => typeof g.u === 'number').map(g => [uuidOf({ u: links[g.u] }), g.c]));
// the tables page not answering: keep the last tables. Its layout changed: keep them too, save the games,
// and fail the run (after saving) so the owner hears of it: the first time, then about once a day (every 24th
// run, counted in tfail) while it lasts, not on every run
// The page not answering (counted in tmiss) fails the run after about a day of it, then about once a day.
// munstergaapps.ie keeps its tables by the calendar year: on 1 Jan 2027, half-way through the school season, its Tables
// tab went empty and every table was lost from the app, with the knockout games they decide still to play. So once the
// site stops listing a competition, its last tables are kept for the rest of the school season (September to August).
// The last tables known are the last copy's or, if it has none, those of the spare copy shipped with the app
// (schools/data.json). `tsea` in the copy: the season its tables are of (a copy from before this, by when it was read).
// NOKEEP: competitions whose tables are not to be kept that way (a table the site took off because it was wrong).
const NOKEEP = [];
const tseaOf = c => Number.isInteger(c?.tsea) ? c.tsea : typeof c?.checked === 'string' ? seasonOf(c.checked) : null;
function lastTables() {
  let src = old; const spare = fileURLToPath(new URL('data.json', import.meta.url));
  if (!old?.tables?.length && existsSync(spare)) try { src = JSON.parse(readFileSync(spare, 'utf8')); } catch { src = old; }
  return tseaOf(src) === seasonNow && Array.isArray(src.tables) ? src.tables.filter(t => t && typeof t.c === 'string' && Array.isArray(t.rows) && !NOKEEP.includes(t.c)) : [];
}
let tables, tablesChanged = '', tablesMissed = '';
try {
  tables = await readTables(uuids);
  const listed = new Set(tables.map(t => t.c)), kept = lastTables().filter(t => !listed.has(t.c));
  if (kept.length) { tables = tables.concat(kept); console.log(`The Tables page no longer lists ${[...new Set(kept.map(t => t.c))].join(', ')}: last tables kept for the rest of the school season.`); }
} catch (e) {
  if (e instanceof Changed) tablesChanged = e.message; else tablesMissed = e.message.startsWith('Tables page') ? e.message : 'Tables page: ' + why(e);
  console.warn((tablesChanged || tablesMissed) + '. Last tables kept.'); tables = tseaOf(old) === seasonNow ? old?.tables || [] : []; // (not last season's)
}
const data = { links, tables, fixtures: dedupe(fixtures), results: dedupe(results) };
if (data.fixtures.length + data.results.length < 50) siteChanged(new Changed('Too few games read: munstergaapps.ie may have changed. Last copy kept.'));

// at: when a game last changed. checked: when munstergaapps.ie was last read (the app shows this).
const now = new Date().toISOString();
const same = old && JSON.stringify({ links: old.links, tables: old.tables, fixtures: old.fixtures, results: old.results }) === JSON.stringify(data);
const tfail = tablesChanged ? (old?.tfail || 0) + 1 : tablesMissed ? old?.tfail || 0 : 0; // a page that didn't answer says nothing of its layout
const tmiss = tablesMissed ? (old?.tmiss || 0) + 1 : 0;
// A school competition the job can't place (no age and grade in its name that the job knows, and not in STEMS) is left
// out of the app. Until 2 Jan 2027 only the log said so. Now the run fails, after saving, the first time a name is
// seen (GitHub then emails the owner), and the names are kept in the copy (`unknown`), so each is reported once.
const named = Array.isArray(old?.unknown) ? old.unknown.filter(n => typeof n === 'string') : [];
const fresh = [...unknown].filter(n => !named.includes(n)), names = [...new Set([...named, ...unknown])].slice(-60);
const tsea = tablesChanged || tablesMissed ? tseaOf(old) : seasonNow; // tables kept because the page failed are still of the season they were read in
writeFileSync(file, JSON.stringify({ at: same && old.at || now, checked: now, ...(tfail ? { tfail } : {}), ...(tmiss ? { tmiss } : {}), ...(tsea === null ? {} : { tsea }), ...(names.length ? { unknown: names } : {}), ...data }));
let failed = false;
if (fresh.length) {
  console.error(`New on munstergaapps.ie, and not known to the app: ${fresh.map(n => JSON.stringify(n)).join(', ')}. Its games are left out until it is added to STEMS in schools/update.mjs (and COMPS in schools/index.html). All the other games were saved.`);
  failed = true;
}
if (tablesChanged) {
  const msg = `${tablesChanged}: munstergaapps.ie may have changed (${tfail} check${tfail > 1 ? 's' : ''} in a row). Games saved, last tables kept.`;
  if (tfail % 24 === 1 || byHand) { console.error(msg); failed = true; }
  else console.log('::warning::' + msg + ' An email goes about once a day while this lasts.');
} else if (tablesMissed) {
  const msg = `${tablesMissed}: the Tables page of munstergaapps.ie hasn't answered for ${tmiss} check${tmiss > 1 ? 's' : ''} in a row. Games saved, last tables kept.`;
  if (tmiss % 24 === 0 || byHand) { console.error(msg); failed = true; }
  else console.log('::warning::' + msg + ' An email goes after about a day of this, then about once a day.');
}
if (failed) process.exit(1);
if (same) { console.log('No change to the games. Time of check saved.'); process.exit(0); }
console.log(`Saved ${data.fixtures.length} fixtures, ${data.results.length} results and ${tables.length} group tables to ${file}.`);
