// © 2026 Munster GAA. All rights reserved.
// Reads the referee of each coming game from its Details page on munster.gaa.ie into one small file
// (refs.json) for the Fixtures app. The website names the referee on the game's page ("Referee: …" beside the
// venue) but leaves it out of the feed the app reads, and a phone may not read the pages themselves. So a GitHub
// job runs this every hour (see .github/workflows/referees.yml).
//
//   node fixtures/refs.mjs [file]
//
// Each run reads the website's feed for the games from yesterday to 28 days ahead, then at most 8 Details pages:
// first those of games whose "last changed" time in the feed has moved since the page was last read (adding a
// referee moves it), then those last read over 12 hours ago, the longest ago first.
// munster.gaa.ie stops answering a machine that asks for too much at once: GitHub's got about 15 pages in a
// minute, then no connection for a while (2 Jan 2027). Hence 8 pages a run, 2 seconds apart, and a run that
// stops at the first page that doesn't answer; the pages not read come first on the next run.
// A referee once read is kept for the season, so it still shows on the result.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const SITE = 'https://munster.gaa.ie';
const AHEAD = 28, KEEP = 400; // days ahead that are read; days a played game's referee is kept
const PER_RUN = 8, AGAIN = 12;  // Details pages read on one run at most; hours after which a page is read again
const UA = 'MunsterGAA-Fixtures-app (+https://munstergaa.github.io/fixtures/)';
const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--')) || 'refs.json';
const byHand = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch';
const now = new Date(), stamp = now.toISOString().slice(0, 19) + 'Z', began = Date.now();
const LIMIT = 5 * 60e3; // the job gives up after 5 minutes, checked before every page
const dublin = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); // "2027-01-02", the day in Ireland
const plus = (ymd, n) => new Date(Date.parse(ymd + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const today = dublin(now), from = plus(today, -1), to = plus(today, AHEAD);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hoursSince = t => { const ms = Date.parse(t); return Number.isFinite(ms) ? (now - ms) / 36e5 : Infinity; };

// ---------- the last copy ----------
const map = (o, ok) => { const out = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) if (/^\d{1,9}$/.test(k) && ok(o[k])) out[k] = o[k]; return out; };
const isName = s => typeof s === 'string' && s.length > 1 && s.length <= 70, isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);
let old = null;
try { if (existsSync(file)) old = JSON.parse(readFileSync(file, 'utf8')); } catch { console.log('::warning::The last copy could not be read: starting again from the website.'); }
const had = old && typeof old === 'object' && !Array.isArray(old);
const last = { refs: map(had && old.refs, isName), days: map(had && old.days, isDay), seen: map(had && old.seen, s => typeof s === 'string' && s.length < 40),
  at: map(had && old.at, s => typeof s === 'string' && s.length < 30), trouble: had && old.trouble && typeof old.trouble === 'object' ? old.trouble : null };

// ---------- reading the website ----------
class Unreachable extends Error {} // munster.gaa.ie didn't answer: a fault there, or on the way
class Changed extends Error {}     // it answered, but not with what the job knows how to read
async function get(url, json, tries = 3) {
  let err;
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(2500 * i);
    try {
      const r = await fetch(url, { headers: { Accept: json ? 'application/json' : 'text/html', 'User-Agent': UA }, signal: AbortSignal.timeout(30e3) });
      if (r.status >= 500 || r.status === 429 || r.status === 403) { err = new Unreachable('HTTP ' + r.status); continue; }
      if (!r.ok) throw new Changed('HTTP ' + r.status);
      if (!r.url.startsWith(SITE + '/')) throw new Changed('sent on to another website');
      return await r.text();
    } catch (e) { if (e instanceof Changed) throw e; err = new Unreachable(e.message || String(e)); }
  }
  throw err;
}
async function readFeed() {
  const seenIds = new Set(), out = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const t = await get(`${SITE}/wp-json/tribe/events/v1/events?start_date=${from}&end_date=${to}%2023:59:59&per_page=50&page=${page}`, true);
    let j; try { j = JSON.parse(t); } catch { throw new Changed('the feed of games is not data any more'); }
    if (!j || typeof j !== 'object' || !Array.isArray(j.events)) throw new Changed('the feed of games has no list of games');
    pages = Math.min(Math.max(1, +j.total_pages || 1), 10);
    for (const e of j.events) {
      if (!e || typeof e !== 'object' || !Number.isInteger(e.id) || e.id < 1 || seenIds.has(e.id)) continue;
      if (typeof e.url !== 'string' || !e.url.startsWith(SITE + '/') || typeof e.start_date !== 'string' || !isDay(e.start_date.slice(0, 10))) continue;
      seenIds.add(e.id);
      out.push({ id: String(e.id), url: e.url, day: e.start_date.slice(0, 10), mod: typeof e.modified === 'string' ? e.modified.slice(0, 39) : '' });
    }
  }
  return out;
}
const chr = n => { try { return String.fromCodePoint(n); } catch { return ''; } };
const ent = s => s.replace(/&#(\d+);/g, (_, n) => chr(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => chr(parseInt(n, 16)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&rsquo;|&lsquo;/g, '’').replace(/&nbsp;/g, ' ');
// What a Details page says: {ref:'Name (County)'}, {none:true} (no referee named), {odd:…} (a referee is named
// in a way the job can't read) or {notgame:true} (not a game's page as the job knows it).
function referee(html) {
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, ' ');
  if (!/tribe-event-date-start/.test(body)) return { notgame: true };
  const m = /Referee\s*:([^<]*)</i.exec(body);
  if (!m) return { none: true };
  const name = ent(m[1]).replace(/[\u0000-\u001f\u007f-\u009f`]/g, '').replace(/\s+/g, ' ').trim();
  if (/^(tbc|tba|t\.b\.c\.?|to be confirmed|to be announced|n\/a|-+)$/i.test(name)) return { none: true };
  if (!/^\p{L}[\p{L}\p{M} .,'’()\/&-]{1,68}$/u.test(name)) return { odd: name.slice(0, 40) || 'no name after "Referee:"' };
  return { ref: name };
}
async function readPage(g) {
  try { return referee(await get(g.url, false, 2)); }
  catch (e) { return { fail: e.message, gone: e instanceof Changed }; } // no answer; or the page has gone (the game taken off the website since the feed was read)
}

// ---------- saving, and when a run fails (GitHub then emails the owner) ----------
function save(s) {
  const refs = {}, days = {}, gone = plus(today, -KEEP);
  for (const id of Object.keys(s.refs).sort((a, b) => a - b)) if (!(s.days[id] < gone)) { refs[id] = s.refs[id]; if (s.days[id]) days[id] = s.days[id]; }
  const out = { checked: s.checked, refs, days, seen: s.seen, at: s.at };
  if (s.trouble) out.trouble = s.trouble;
  writeFileSync(file, JSON.stringify(out) + '\n');
}
// kind 'miss': the website didn't answer. An email after 12 hours of it, then about once a day.
// kind 'feed' or 'pages': the website has changed. An email at once, then about once a day.
function trouble(kind, msg, state) {
  const t = last.trouble && last.trouble.kind === kind ? { ...last.trouble } : { kind, since: stamp, mailed: '' };
  const due = (kind !== 'miss' || hoursSince(t.since) >= 12) && hoursSince(t.mailed) >= 23;
  if (due || byHand) t.mailed = stamp;
  save({ ...state, trouble: t });
  if (due || byHand) { console.log('::error::' + msg); process.exitCode = 1; }
  else console.log('::warning::' + msg + (kind === 'miss' ? ' Last copy kept. An email goes after 12 hours of this, then about once a day.' : ' An email goes about once a day while this lasts.'));
}

// ---------- the run ----------
const keep = { checked: had && typeof old.checked === 'string' ? old.checked : '', refs: last.refs, days: last.days, seen: last.seen, at: last.at };
let games;
try { games = await readFeed(); }
catch (e) {
  if (e instanceof Changed) trouble('feed', `munster.gaa.ie's feed of games has changed (${e.message}): the referees can't be read until the job is put right.`, keep);
  else trouble('miss', `munster.gaa.ie didn't answer (${e.message}).`, keep);
  process.exit();
}
// the pages to read: first those the website has changed since they were read (or never read), then those last
// read over 12 hours ago, the longest ago first; 8 at most on one run
const moved = g => !g.mod || last.seen[g.id] !== g.mod, age = g => hoursSince(last.at[g.id]);
const want = [...games.filter(moved), ...games.filter(g => !moved(g) && age(g) > AGAIN).sort((a, b) => (age(b) === age(a) ? 0 : age(b) > age(a) ? 1 : -1))];
const todo = want.slice(0, PER_RUN);
const res = new Map(); let cut = '';
for (const g of todo) {
  if (Date.now() - began > LIMIT) { cut = 'Out of time'; break; }
  if (res.size) await sleep(2000); // one page at a time, 2 seconds apart: no load on the website
  const r = await readPage(g); res.set(g.id, r);
  if (r.fail) console.log(`Game ${g.id}: its Details page ${r.gone ? 'has gone' : "didn't answer"} (${r.fail}).`);
  if (r.fail && !r.gone) { cut = 'The website stopped answering, so the run stopped there'; break; } // it has had enough, or is down: no more is asked of it
}
const got = [...res.values()], answered = got.filter(r => !r.fail);
const state = { checked: stamp, refs: { ...last.refs }, days: { ...last.days }, seen: {}, at: {} };
for (const g of games) {
  if (last.seen[g.id] !== undefined) state.seen[g.id] = last.seen[g.id];
  if (last.at[g.id] !== undefined) state.at[g.id] = last.at[g.id];
  if (state.refs[g.id]) state.days[g.id] = g.day;
}

if (todo.length && !answered.length) { // the feed answered, but not one page did
  trouble('miss', `munster.gaa.ie's pages didn't answer (${got[0] ? got[0].fail : 'out of time'}).`, { ...state, checked: keep.checked });
  process.exit();
}
// Referees gone from pages that had them: withdrawn, or has the page's layout changed? A page that still gives a
// referee shows the job can still read them. If none read on this run did, one more page that had a referee is read.
const lost = todo.filter(g => last.refs[g.id] && res.get(g.id)?.none);
let proof = got.some(r => r.ref), layout = '';
if (answered.length && answered.every(r => r.notgame)) layout = `none of the ${answered.length} Details pages read is a game's page as the job knows it`;
else if (lost.length && !proof) {
  const canary = games.find(g => last.refs[g.id] && !res.has(g.id));
  const r = canary ? await readPage(canary) : null;
  if (r && r.ref) proof = true;
  else if (r && !r.fail || lost.length >= 2) layout = `the referee has gone from ${lost.length} page${lost.length > 1 ? 's' : ''} at once, and no page read gives one`;
}
const odd = todo.filter(g => res.get(g.id)?.odd), added = [], dropped = [];
for (const g of todo) {
  const r = res.get(g.id);
  // not read, or not readable: the last referee is kept, and the page is read again on the next run, ahead of the others
  if (!r || r.fail || r.odd) { delete state.seen[g.id]; if (!r || r.fail) delete state.at[g.id]; continue; }
  // the layout has changed: kept too, and looked at again in 12 hours (or when the website changes the page)
  if (r.notgame || r.none && layout) { state.at[g.id] = stamp; continue; }
  if (r.ref) { if (state.refs[g.id] !== r.ref) added.push(`${r.ref} (game ${g.id}, ${g.day})`); state.refs[g.id] = r.ref; state.days[g.id] = g.day; }
  else if (state.refs[g.id]) { dropped.push(`${state.refs[g.id]} (game ${g.id})`); delete state.refs[g.id]; delete state.days[g.id]; }
  state.seen[g.id] = g.mod; state.at[g.id] = stamp;
}
const readOK = got.filter(r => !r.fail).length, later = want.length - todo.length;
console.log(`${games.length} games from ${from} to ${to}; ${readOK} Details page${readOK === 1 ? '' : 's'} read${later ? ` (${later} more wait for the next run: ${PER_RUN} a run at most)` : ''}; ${games.filter(g => state.refs[g.id]).length} of these games have a referee.`);
if (added.length) console.log('New or changed: ' + added.join('; '));
if (dropped.length) console.log('No longer named: ' + dropped.join('; '));
const failed = got.filter(r => r.fail).length, left = todo.length - res.size;
if (cut) console.log(`::warning::${cut}${left ? `: ${left} page${left === 1 ? '' : 's'} not reached` : ''}. What wasn't read is read first on the next run.`);
if (failed && !cut) console.log(`::warning::${failed} Details page${failed > 1 ? 's' : ''} didn't answer: read again on the next run.`);

if (layout) trouble('pages', `munster.gaa.ie's Details pages have changed (${layout}): the referees already read are kept, but new ones can't be read until the job is put right.`, state);
else if (odd.length) trouble('pages', `munster.gaa.ie names a referee in a way the job can't read (game ${odd[0].id}: "${res.get(odd[0].id).odd}"): that game keeps the referee it had.`, state);
else {
  // an earlier fault is over once the website is seen to be right again: the feed by answering, the pages by giving a referee
  const t = last.trouble, over = !t || t.kind !== 'pages' || proof;
  save(over ? state : { ...state, trouble: t });
}
