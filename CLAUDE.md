# Notes for Claude

Standing rules and how these apps fit together. Read this before changing anything,
and update it in the same change when a rule or the setup changes.

This file is public (the repository and the website are public): nothing private,
no passwords, no personal details.

## What this is

Three official Munster GAA web apps on GitHub Pages, each a single HTML file with
no build step. All work offline (service worker) and install to a phone's home screen.
Each app opens its saved copy if the whole page hasn't arrived in 4 seconds (a packed ground) or drops partway (until
30 Dec 2026 half a page was used as it came: blank, or buttons that did nothing), or if GitHub
answers with an error page (a fault there, or a deploy under way). Only the app's own page gets this: any other
file or page on the site opened in the browser is left to the network. The bare address (munstergaa.github.io/) opens
the saved Score Tracker at once, and that moves itself to /index.html: the 4 seconds are waited once, not twice.

- **Score Tracker**: `index.html`, at https://munstergaa.github.io/index.html
- **Fixtures app**: `fixtures/index.html`, at https://munstergaa.github.io/fixtures/
- **Schools app** (post-primary schools): `schools/index.html`, at https://munstergaa.github.io/schools/

## Working with the owner

- The owner (Munster GAA communications) is not a developer: explain in plain
  language, no jargon.
- Visual or feature changes: send screenshots first, and go live only when the
  owner says so.
- Bug fixes and code-review fixes may go live straight away. Say what changed.
- Never call the apps "unofficial". Use the Munster GAA name and crest.
- Never ask for, or handle, staff passwords. The owner keeps them.
- No pull requests unless asked.

## Going live

1. Change `VERSION` in `sw.js` (v42 → v43 …), `fixtures/sw.js` (fx-v82 → fx-v83 …) and/or
   `schools/sw.js` (sc-v26 → sc-v27 …) for whichever app changed, so phones pick up the new files.
   The Score Tracker's `sw.js` covers the whole site: it leaves `/fixtures/` and `/schools/`
   (and their `fx-`/`sc-` stores) to their own service workers.
2. Commit on the working branch, fast-forward `main` to it, push `main`.
   GitHub Pages publishes from `main` within a minute or two.
   The owner sometimes has more than one conversation at work (30 Dec 2026: two published the same evening). Fetch
   `main` first. If it has moved, never overwrite it: merge it into the working branch, give any app both changed the
   next `VERSION` after the higher of the two, test again, then publish.
3. Check the live site: fetch `/sw.js`, `/fixtures/sw.js` and `/schools/sw.js` and confirm the new `VERSION`.

How phones get a new version of the Fixtures and Schools apps (since 30 Dec 2026; the owner found Fixtures "slow to
update"): GitHub lets a phone keep each page for 10 minutes (`max-age=600`), and an app left open in the background
never asked again, so a new version showed up to 10 minutes late, or only after the app was closed fully. Now the
changed `VERSION` is what carries it: the page checks `sw.js` each time it opens or comes back to the screen (at most
once a minute); the new `sw.js` fetches the page afresh as it installs (`cache: 'reload'`) and never hands over a page
older than the one it has stored (by GitHub's `Last-Modified`); and when it takes over, the page opens itself again,
once (`controllerchange`): at once if the app has only just come to the screen and is at the top of the page, or is out
of sight, else when it is next put away; and never while a news story (or the Schools app's list of schools) is open
(since 31 Dec 2026: a story opened in those first seconds was closed again). So nobody is interrupted. So always change
`VERSION`, or phones won't see the change. The Score Tracker doesn't do this (it must never refresh itself during a
match): close it fully and open it again. A first visit to the Fixtures or Schools app on a phone that has the Score
Tracker is still a first visit (the Score Tracker's `sw.js` looks after the whole site until theirs takes over, so the
page checks whose `sw.js` it has, by its address): it used to load twice. Each app keeps its own mark of having
opened itself again (`swr-fx`, `swr-sc`: with one mark for both, going from one app to the other within a minute left
the second on its old version until its next opening; now it opens again when next put away).
As it installs, each app's `sw.js` checks its other files with GitHub too (`cache: 'no-cache'`, all three apps since
31 Dec 2026), not the copy a phone's browser keeps for 10 minutes: a logo replaced under the same file name was stored
as the old one, and the Score Tracker could store the old page under the new version. The Score Tracker's `sw.js`,
like the other two, never stores a page older than the one it has (2 Jan 2027: a Keep score link is an address of its
own, so the phone's browser could hand back its 10-minute-old copy of the page, and that was stored for no signal).

## Fixtures app (`fixtures/index.html`)

- `BASE`: the published 2027 fixture list: the leagues, the senior championships, and Under 20
  and Minor (added 22 December 2026 from munster.gaa.ie/fixtures/under-20/ and /minor/, venues
  still to be fixed). Later rounds use placeholders: `{w:'id'}` winner of a game,
  `{grp:'Group A'}` group winners, `{pos:1}` place in a table, `{grp:'Phase 1',pos:2}` place in a group.
  `groupOf()` puts "Round 2" in the round robin and "Phase 1 Round 2" in Phase 1.
- `COMPS`: each competition's name (as munster.gaa.ie spells it), groups, notes, and `short`, the
  owner's abbreviation on its button: SHL (Munster Hurling League), SFL (McGrath Cup), MSHC, MSFC,
  U20H, U20F, MH, MF. Choices: All/Hurling/Football, then a competition; the full name of the
  chosen one shows underneath, and Tables then lists its knockout games too.
- "Next 7 days" (gold button after All, `week`): every game in the app, club games included, from
  today to 6 days ahead; on Results it reads "Last 7 days". Hidden on Tables and News. Works with My county
  and Hurling/Football; a quiet week names the next game.
- Each time it opens it reads the munster.gaa.ie events feed
  (`/wp-json/tribe/events/v1/events`), and `build()` merges new dates, times, venues
  and results into `BASE`. munster.gaa.ie takes about 2 seconds to answer each page of it (50 games at most: asking
  for 100 still gives 50), so `fetchFeed()` asks for the pages together, as many as the saved copy filled, then any
  more the first page reports; a page past the end (404) is no fault. Until 30 Dec 2026 they were read one after the
  other: over 4 seconds of "Checking…" for 2 pages, and a full season is 4 or 5. Other games in the feed (club games etc.) are added as extras.
  Feed titles name no round except Quarter-Final, Semi-Final, B Final and Final, so a game whose
  teams weren't known when the list was made goes to the nearest-dated game it could be
  (names like "Round Robin 1st placed team" or "Clare or Waterford" count as not known yet).
  Events whose title names the round go first, so a moved or repeated game can't take the final ahead of the
  final's own event; then events that still name an undecided side ("Round Robin first placed team v …"), so a Phase 1
  game listed twice can't take a Phase 2 game ahead of that game's own event; an event listed twice (the same id) counts once. A senior final titled "Munster Senior Hurling
  Final" (2024's wording) counts as the championship's.
  A title that names only the round ("– Semi-Final") goes to that round's nearest unmatched game.
  For a game with an undecided side, each feed team must fit its own side (two Group A teams can't be
  "Group A winners v Group B winners": in 2024 a refixed group game took over the league final that way).
  A called-off game is titled "Match Off – …" (`OFF`): it shows "Match off" (OFF, no Tickets or Directions,
  not in Next match; sharing says so). Called-off events are placed last, so a refixed game posted as a new event
  takes the game, and the old "Match Off" event is then dropped; called off twice, the later one counts (an event naming no teams goes by its round, or else its title; one naming only its round is dropped once a new event has that round's game). A called-off
  event never fills a game with both sides undecided unless its title names the round (a round-robin final, "1st v
  2nd", fits any two teams). It does fill a game with one side decided (a semi-final listed as "Kerry v Clare or
  Waterford", called off once Clare are through), so that game shows "Match off" and not as still on, unless a new event
  already has those two teams. One game of a group has both sides undecided: Phase 2 Round 2 of the Under 20 and Minor
  football ("Phase 1 winners v Phase 1 runners-up", two teams that have already met in Phase 1). Called off, it is taken
  by its own "Match Off" event, which is dated after the two teams' last game still on (`latest`, `own`): until
  2 Jan 2027 their Phase 1 game counted as its refixture, and the game showed as still on, with Tickets. A called-off
  game takes no score from a scorer's full-time record either (abandoned after Full time was pressed, it showed that
  score as its result and counted in the table). An empty reply from the feed keeps the saved copy.
  An event with no title is skipped, and a saved feed the app can't read is dropped, so it always opens. Saved live
  scores and saved news that aren't what they should be are dropped too, a saved story gets the same link and photo
  checks as a new one, and a saved tab, Hurling/Football or county choice that isn't one of the real ones is ignored
  (31 Dec 2026: a damaged save left a blank app, or one with no games).
  A Details link must be on munster.gaa.ie. When the signal comes back after a failed read (the app opened with
  none), the feed and live scores are read again.
- News tab (after Tables, live since 29 Dec 2026): the latest 20 stories from munster.gaa.ie/news/ (WordPress
  `/wp-json/wp/v2/posts`; `_embed` would be 375 KB). munster.gaa.ie takes about 1.5 seconds to answer each request, so
  the news is read in the background once the fixtures have loaded (and when the app comes back to the screen), at most
  every 10 minutes (News has no refresh button); saved (`news`), so it shows at once, with no signal too. After a
  failed read it tries again a minute later while News is showing, at once when the signal returns, and when News is
  tapped (the page says "No signal" only when the phone is offline, else "can't be reached just now"). The stories
  show first, then their photos. Photos: `/media?include=…&_fields=id,source_url,media_details` (the site ignores
  narrower `_fields` for sizes, and once sent only full-size originals, 7.5 MB for 20); rows use `medium` (300 wide),
  the top story and an opened story `medium_large` (768). Photos of saved stories aren't asked for again.
  News hides the My county bar (and its Updated time and refresh button), the Next match box and the
  All/Hurling/Football choice, so more stories fit (the owner, 29 Dec 2026); every story shows. Titles and summaries are read as plain
  text; only links and photos on munster.gaa.ie are kept. The newest story is large, the rest are rows.
  A story opens inside the app (the owner's wish). The full texts of the listed stories are read in one request
  (`/posts?include=…&_fields=id,modified,content`, about 120 KB the first time, then only new or changed ones, by
  `modified`) and saved (`newsBody`, only for stories in the saved lists, newest first, at most about 1 MB in all and
  none over 150,000 letters, so the news never fills the space the Score Tracker's matches share), so a story opens
  at once. A story too long to save, or one there was no room for, is noted with no text (`big`) and read when it is
  opened: until 2 Jan 2027 it wasn't noted, and was read again every time the app opened. The top story's headline
  shows in full; the rows' are cut at 3 lines.
  `cleanStory()` keeps only words, headings, lists, tables, quotes, links and munster.gaa.ie photos (no scripts,
  embedded pages or forms; a YouTube video becomes a link). Back (the phone's or the app's) closes it; Share sends
  the munster.gaa.ie link. With Live showing there are five tabs: a small phone set to bigger text gets smaller tab
  words (`fitActs()`).
- `MANUAL`: results typed in by hand, for games munster.gaa.ie never posts a result for, or hasn't yet: by fixture id, or for a
  club game by the website's event number (`ev94762`, Canovee 0-14 Ardagh 1-10, from the owner on 2 Jan 2027). The
  website's own result always comes first once it is there.
- Advert card (live 31 Dec 2026, the owner's wish; the Fixtures app only): one space for an advert in the list of
  games, after the first day's games (after the last game when there is only one day's), on Fixtures, Results and
  Next 7 days; not on Live, Tables or News, nor when there are no games to list. Until an advert is sold it shows the
  crest, a small "Advertisement" label, "ADVERTISE HERE" in capitals and "Contact info.munster@gaa.ie" (`adCard()`,
  `AD_MAIL`, `.ad`: all the owner's choices), and tapping it starts an email to that address (which may break over two
  lines on a small phone set to very big text, rather than run past the card). A sold advert would be
  the sponsor's image and link in the same card, keeping the "Advertisement" label: no ad network (it would need a
  cookie banner and put another company's code where the staff login is kept). GitHub Pages allows some promotion but
  not a site that is mainly commercial: read its rules again before adding more than this. Its crest is
  `fixtures/crest-gold.png`, cut from the full-size logo in munster.gaa.ie's header (`munster-word-markv2.png`), for
  dark backgrounds, and kept for no signal (in `fixtures/sw.js`). The older `crest.png` (the white header, the News
  stand-in) is a small, soft copy: the owner found it "muddled" on this card.
- An event with no teams (a final not yet made, Scór) shows its name once: when its title, less a leading year, is
  the competition's name, the small line above is left out (`once` in `card()`; the owner, 30 Dec 2026), and Share
  says the name once too (`shareText()`). An event with no teams shows its start time on the right of its card, as a
  game's shows between the teams (`.teams.one`; until 31 Dec 2026 only the Next match box gave it).
- The page is drawn again every half minute while it is on screen, and each time it comes back to the screen
  (31 Dec 2026). Until then that needed new data or a live game: back from the background with no signal, the app
  kept yesterday's screen ("Tomorrow" on the day of the game, played games still under Fixtures), and a live score
  gone quiet stayed LIVE past its 60 minutes on a phone left on screen. `setHTML()` touches nothing unless its words
  have changed, so the reader's place is kept.
- Home screen tip (live 30 Dec 2026): a white strip at the foot of the screen says how to add the app, until its X
  is tapped or the app is added (`mgf.tip`). Android phones that offer their own "add" box get an ADD button
  (`beforeinstallprompt`); iPhones are told how (Apple allows no button); other browsers, "from your browser's
  menu". Where Share is depends on the iPhone's Safari (`saf`, from "Version/27" and so on; the iOS number in the same line
  stays at 18): iOS 26 (autumn 2025) keeps it under a ••• button; iOS 27 (autumn 2026) has no ••• and keeps it under the
  three lines beside the web address (seen on a real iPhone, 31 Dec 2026: until then the tip told it to tap •••). Any
  other iPhone or iPad browser reads "tap Share (or ••• first)": Chrome, Firefox, Edge, DuckDuckGo, Opera, the Google
  app and Yandex have "Safari" in their name line too, and are told apart by their own word in it. ADD, then Cancel in
  the phone's own box, keeps the tip (only X, or adding the app, closes it). All say to scroll down to "Add to Home Screen". Check
  the steps again when a new iPhone version comes out each September. Not shown in the added app, on a
  computer, or inside Facebook's, Instagram's or X's own browser, which can't add it. A message (toast) shows above
  it, and the foot of the page keeps clear of it (`--tiph`, its height as measured). The Schools app has the same tip
  with the same code (`mgs.tip`): keep the two in step. The Score Tracker has none: it is for staff, behind the five
  crest taps, and the owner doesn't want it there (30 Dec 2026).
- Tickets and Directions (upcoming games only). `TICKETS`: Munster competitions and Munster club games go to
  https://munster.gaa.ie/fixtures/munster-gaa-tickets/, All-Ireland games to https://www.gaa.ie/tickets (the
  owner's links); ladies football and camogie get none (not sold by the GAA). munster.gaa.ie gives only a
  ground's name, so `mapsUrl()` opens Google Maps directions by name: `GROUNDS` turns sponsored names into
  the everyday name and town (Zimmer Biomet Páirc Chíosóg → Cusack Park, Ennis; but Cusack Park Mullingar stays Mullingar), a bare club or village
  name gets "GAA", and "venue TBC" gets no link. The ground's name and pin in gold are the link, with no
  "Directions" word (the owner's choice).
- The card buttons (Share, Tickets, Details) use 12px words. A phone set to bigger text can still push a
  word past its button's edge (the owner's phone did): `fitActs()` then drops the icons so the words fit.
- `SPONSORS`: sponsors' logos (the owner's files, in `fixtures/sponsors/`), found by the competition's name as
  munster.gaa.ie writes it: Co-Op Superstores (hurling league), AIB (GAA club championships, not camogie or ladies
  football, which have their own), Fulfil (Under 20 hurling), Dalata Hotel Group (Under 20 football), Electric Ireland
  (minor hurling and football). Shown on every game, on the competition's title and in the Next match box (the owner's
  choice, 30 Dec 2026). The McGrath Cup and the Munster senior championships have none yet: the owner will send them.
  Out-of-date badges (O'Neills Under 20 hurling, EirGrid Under 20 football) were set aside. The logos are kept for no
  signal (in `fixtures/sw.js`): add a new one to its list too. A logo that can't load is taken away, not shown broken.
- `TV` and `CHANNELS`: broadcaster logos by fixture id (logos in `fixtures/tv/`). A channel's `url`
  makes its logo a link: StreamSport opens https://munstergaa.streamsport.ie/ (the owner's link).
- Referees (a GitHub job since 2 Jan 2027, the owner's wish). Each game's Details page on munster.gaa.ie names the
  referee once appointed ("Referee: …" in a `tribe-events-venue` span beside the venue), but no part of the feed
  carries it (not the description, `custom_fields` or `/wp/v2/tribe_events`), and the web pages send no permission for
  another site's app to read them: so a phone can't pick it up. The job `.github/workflows/referees.yml` runs
  `fixtures/refs.mjs` every hour (7am–10pm UTC) and once at night. It reads the feed for the games from yesterday to
  28 days ahead, then at most 6 Details pages (`PER_RUN`): first those of games whose "last changed" time in the feed
  has moved since the page was last read (adding a referee moves it: so it was for all 15 named on 2 Jan 2027), then
  those last read over 12 hours ago (`AGAIN`), the longest ago first. They are read one at a time, 4 seconds apart,
  and the run stops at the first page that doesn't answer; what wasn't read comes first on the next run. The reason:
  munster.gaa.ie stops answering a machine that asks for too much at once. The job's first two runs on GitHub (2 Jan
  2027, every page at once) got 17 pages, then 14, and then no connection at all for a while ("fetch failed"); all 19
  answer from here, so a test here doesn't show it. Don't raise `PER_RUN`, and don't read the pages together.
  It force-pushes `refs.json` as a one-commit `referees-data` branch, as the Schools job does, with its own
  `keepalive` part: `refs`, the referee by the website's event number; `days`, that game's day (a played game keeps
  its referee for 400 days, so it still shows on the result); `seen`, each page's "last changed" time when read, and
  `at`, when it was read; `checked`; and `trouble`, a fault under way.
  The app reads it from raw.githubusercontent.com with the fixtures (`loadRefs()`, saved as `mgf.refs`) and puts the
  website's referee on whichever game that event is (`evId`, `refOf()`): a club game, or one of `BASE`'s, where it
  comes before the referee typed in `BASE`, so a change on the website shows (an apostrophe is shown curly, as `BASE`
  has them). With no list (no signal, GitHub down, a list that isn't one) the saved one is used; a game not in it keeps
  `BASE`'s referee, or for a club game the one in `REFS`, typed by hand by event number (`ev94760`): the stand-by, and
  the way to put a referee on before the website has it. On 2 Jan 2027 all 12 league referees in `BASE` matched the
  website.
  Faults. munster.gaa.ie not answering (no connection, a timeout, 5xx, 429, 403; or the feed answers and no page
  does): the run ends quietly and keeps the last copy; after 12 hours of it the run fails (GitHub emails the owner),
  then about once a day, by the clock (`trouble.since`, `trouble.mailed`). The feed no longer the feed (404, a web
  page, no list): fails at once, then about once a day. A referee gone from a page is taken as withdrawn only when the
  job can still read a referee somewhere: on that run, or on one more page that had one, read to be sure. If not, or
  when two or more go at once and none can be read, the pages' layout has changed: every referee is kept and the run
  fails, then about once a day. "Referee:" with no name the job can read after it fails the same way, and that game
  keeps the referee it had; "TBC" is no referee. A page that doesn't answer, or has gone (404), is read again on the
  next run, and the log names it with the reason. A run started by hand always fails on a fault, and otherwise reads
  as an hourly one does. The job gives up after 5 minutes, checked before every page.
  To run it here: `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node fixtures/refs.mjs out.json`.
  To test it, run a copy with `SITE` pointed at a stand-in on this machine. Not taken up: asking the website's keeper
  to put the referee in the feed (the app would then need no job). A game's date, time and venue still come from the
  website's feed: a game put back a day showed rightly by itself once the website was changed.
- Tables: 2 points for a win, 1 for a draw. When exactly two teams are level on points,
  the winner of the game between them goes ahead; otherwise score difference, then
  total scored. The owner has not yet confirmed this is Munster's rule: check with them
  before the group stages end (reminders are set for January and May 2027). The page says the rule once, under the
  last table (`.note.tie`), not under each (the owner, 30 Dec 2026): with one competition chosen, that is above its
  Knockout games (`TIE`).
- Dates and times are Irish time (`dublinYmd`, `dublinMs`), so fans abroad see the
  right day.
- Staff mode: tapping the crest five times shows the Keep score buttons and the Score
  Tracker link on that phone only. Keep score opens the tracker with
  `?home&away&match&note&fx&day&day2`, and `tv` (the game's channels in `TV`) and `sp` (its sponsor's file name, from
  `SPONSORS`), which tick "Live on" and "Sponsor" for the tracker's photo.
- A game counts as played 3 hours after its throw-in time (unless a live score says it's still on): it leaves
  Fixtures and Next match, and with no result yet it shows "Result to follow" in Results (no TV line).
- Live scores are fetched as soon as the app opens (not after the whole feed has loaded), so an old saved
  score doesn't show as LIVE at the ground. A game the scorer has finished stays on the Live tab as "Full Time"
  for up to 3 hours (it shows in Results too). Back on the screen with the Live tab showing, the tab waits for the
  scores to be read again (`liveHold`, 10 seconds at most) before it gives way to Fixtures: after an hour away the saved
  scores had gone stale, the tab changed itself, and the fresh scores then came in behind it.

## Schools app (`schools/index.html`)

- Games come from munstergaapps.ie (the Munster PPS site, a Club & County WordPress site).
  It doesn't allow other websites to read it, so phones can't load it directly.
  `schools/update.mjs` reads its fixtures and results feeds
  (`/fixtures-results/?ajax=1&feed_type=fixtures|results&page=N`) and the Tables tab of
  `/fixtures-results/`, and writes `data.json`. Only games whose link has `/school/` are kept
  (the feeds also carry inter-county and club games).
- The GitHub job `.github/workflows/schools.yml` runs it every 30 minutes (7am–10pm UTC) and in
  full at night and when started by hand (Actions tab, "Run workflow"), and force-pushes the copy as a one-commit `schools-data` branch, so `main` never
  gets bot commits. The app reads it from raw.githubusercontent.com (which allows other sites),
  and falls back to `schools/data.json`, a spare copy shipped with the app (put a fresh one in whenever the Schools app
  goes live: run the job here as below and copy the file it writes; on 30 Dec 2026 it was a week old).
  A failed run emails the owner. GitHub's machines sometimes can't reach munstergaapps.ie for a few minutes
  while it answers everyone else (runs on 22, 25 and 26 Dec 2026 failed that way): the job retries each page for
  about two minutes, then ends quietly with a warning, keeping the last copy and counting the miss (`missed` in
  `data.json`). The third miss in a row fails the run and emails the owner, then every 12th (about twice a day)
  while it lasts. A miss (`Unreachable`) is no connection, a timeout, 5xx, 429 or 403 (a firewall), or a page
  that comes back empty while the next one has games. Anything else that isn't the feed (404, a web page in
  place of the data, `ok:false`) is a change on the site (`Changed`) and fails at once, as do "no games
  found" and too few games; then about once a day (every 24th run, `changed` in `data.json`) while it lasts, not on
  every run. A run started by hand always fails. If the Tables page has changed (no tables, or tables none of which
  can be read, or it has gone: 404) the games are saved, the last tables kept, and the run fails the first time, then
  about once a day (every 24th run, `tfail` in `data.json`) while it lasts. If the Tables page doesn't answer (5xx,
  403, a timeout) the last tables are kept and the run fails at the 24th such run in a row (`tmiss`), then every 24th.
  munstergaapps.ie answers a page past the end with an empty list: so a fixtures list with less than half the games
  to come that the last copy has (when that has 10 or more) counts as a miss, unless the same shorter list is read on
  3 runs in a row (`shrunk`) or on a run started by hand: games really taken off the site (later-round games deleted
  after a draw) are then saved; and a full read with less than half
  the last copy's results keeps the older ones from it, as a daytime run does. A daytime run reads the newest results
  pages only and keeps everything from the day it stopped at, and older, from the last copy (until 30 Dec 2026 it kept
  from the oldest school game it had read: on the first match day after a break that was the day itself, and its results
  were dropped until the night). The save step runs even after a
  failed run (so the miss count is kept), and checks the copy is whole first. The job gives up after 7 minutes, checked
  before every page (until 31 Dec 2026 only after a failed page: a site that crawled but still answered was never
  stopped, and GitHub ended the run with nothing saved and no miss counted).
  Since 2 Jan 2027 (a code check: a change on munstergaapps.ie that left its school games unreadable, a new link or a
  renamed competition, emptied the app's fixtures after 3 runs and dropped 3 weeks of results, and no run failed):
  games listed with not one school game readable among them is a change on the site (`Changed`: nothing saved, the
  run fails) when the last copy has games to come; a daytime read with no school result keeps every older result; and a
  competition of this season the job can't place (`compKey()`) has its games left out, as before, but no longer in
  silence: its name is kept in `data.json` (`unknown`, 60 names at most) and the run fails once, after saving the
  rest, with "New on munstergaapps.ie, and not known to the app" (GitHub emails the owner): add it to `STEMS` in the
  job and `COMPS` in the app. A last copy over three weeks old is read in full by
  itself (a daytime read would leave a hole in the results). A fault with the Tables page no longer ends the run before
  the other checks: everything is saved, then the run fails. When the Tables page fails, last season's tables are not
  kept into a new season.
  GitHub turns off scheduled jobs in a public repository after 60 days with no activity, so the job's
  `keepalive` part switches it on again each night (and when started by hand) through GitHub's API, with no commits
  (added 29 Dec 2026, the owner's wish). If the app's "Updated" date still goes stale, check the Actions tab and
  switch the job back on.
- To run it here: `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node schools/update.mjs schools/data.json`
  (add `--full` to re-read every result). munstergaapps.ie is allowed in this environment.
- Competitions are keyed code + age + grade, e.g. `H19A` (Dr. Harty Cup), `F17A` (Frewen Cup),
  `F19Dev`. `COMPS` in the app holds their names (as munster.gaa.ie spells them where it does);
  `FIX` merges schools spelled more than one way on munstergaapps.ie. The owner corrects both.
  `Tarbert` is spelled T-A-R-B-E-R-T (the owner).
- Choices: Fixtures/Results/Tables, then All/Hurling/Football, age, and grade (once code and age
  are picked). "My school" shows one school's games, including later rounds it could reach
  (placeholders such as "A/B?" mean one of those schools). On Results, the season tapped (this one or last) is kept
  for the rest of that season only (`season2`): kept longer, last season's results opened by themselves in September.
- munstergaapps.ie lists all the games of one competition and round on a day in one block, a row
  each: `parse()` reads every row (until 23 Dec 2026 it read only the first, so games were missing).
  Two later-round games that both read "Winner of Quarter Final v Winner of Quarter Final" on one
  day are kept apart (numbered), in the job and in the app.
- A page with dates but no games stops the job (the site's layout has changed), keeping the last copy.
- One day's games can lie across the end of a page, and munstergaapps.ie lists a day's games in no fixed order,
  differently on one page and the next: one game came on both pages and another on neither, so a game on the site was
  missing from the app (seen 31 Dec 2026: a result on neither page 16 nor 17 for a time; 217 of the 248 fixtures were
  at 12:30, so every page ended among such games). So each day that lies across a page end is read again whole, in one
  request (`wholeDays()`): a page of another size (the site gives up to 100 games a page; asking for more still gives
  100) that begins before the day and ends after it. The reply itself shows whether it did; if not (the list moved
  meanwhile) the next size is tried, 3 at most, then the day stays as the pages gave it. About 5 more requests for the
  fixtures, and one for each page of results read. If the site ever stops giving pages of other sizes, no more are asked
  for on that run. Keeping a day's games from the last copy instead was turned down: later-round games taken off
  the site would have stayed in the app. To test the job, run a copy with `SITE` pointed at a stand-in on this machine.
- A school season runs September to August (`seasonOf`). The app shows tables only in their own season (`tsea`; for an
  older copy, the season it was read in): a copy kept over 1 September showed last season's tables under the new one.
- A game whose day has passed but is still a fixture in the copy the phone has (no signal since, or not read since) is
  listed in Results as "Result to follow", as in the Fixtures app (`isLate()`, 2 Jan 2027): it used to be in neither
  list.
- The My school list is a `<dialog>`, which iPhones before iOS 15.4 don't have: there it is opened and closed by hand
  (`dlgOpen()`, `dlgShut()`, and the `dialog` styles say where it sits). It used to lie open under the footer, and My
  school did nothing. Old iPhones also lack `inset` (before 14.5): give `top/right/bottom/left` as well.
- Home screen tip (live 30 Dec 2026): the same strip and code as the Fixtures app's (see there), saved as `mgs.tip`.
- News tab (after Tables, live since 29 Dec 2026): the latest 20 stories from munstergaapps.ie/news/. Its WordPress news feed
  (`/wp-json/wp/v2/posts`, `/media`) does let this app read it, unlike its games, so the phone reads it directly, the
  same way and with the same code as the Fixtures app's News (see there): small photos, read in the background once
  the games have loaded, saved, and a story opens inside the app (only words, headings, lists, tables, quotes, links
  and photos from munstergaapps.ie or munster.gaa.ie are kept). All its stories are filed under "News", so no sport
  is shown. News hides the My school bar, the Next box and the choices. The stand-in crest for a story with no
  photo is `../fixtures/crest.png`. A fix to one app's News code likely belongs in the other too.
- Tables come from its Tables tab (this season only). Its own order ignores the PPS tie-break, so
  the app re-orders level schools by the Munster PPS rules (head-to-head points, difference, scores,
  goals for, fewest goals against; then overall difference, then scores), using the head-to-head
  games only when all of them are known. Schools are ranked by the games among all those level;
  only schools still level after that are compared again among themselves. A table line is read as a name and seven
  numbers whatever comes (a short line added to a full one gave "not a number", and the Tables tab then stood still).
  Under the tables, a competition's other games are headed "Knockout", or "Games" when some are group games (a
  competition with groups but no table on munstergaapps.ie).
- munstergaapps.ie keeps its tables by the calendar year, not the school season: on 1 Jan 2027 its Tables tab went
  empty, with the knockout games the tables decide still to play, and the job saved "no tables" over the 28 it had (the
  app's Tables tab was empty all that day). So once the site stops listing a competition, the job keeps its last tables
  for the rest of the school season, September to August (`tsea` in `data.json`: the season its tables are of). A
  competition the site does list is taken from the site, all its groups. The last tables known are the last copy's or,
  when that has none, the spare copy's (`schools/data.json`): that is how the 28 came back. A kept table no longer
  changes (a group result entered late won't count), and a table the site took off because it was wrong stays too: name
  its competition in `NOKEEP` in `schools/update.mjs` to drop it.
- `fixed()` gives a school's one spelling from `FIX`: only names listed there (a school named like a part of the
  language itself, "constructor", is just a name). No `.at()` in the page: iPhones before iOS 15.4 don't have it, and
  showed no games at all (31 Dec 2026).
- A game in `data.json` with no date (or a date that isn't text), competition or teams is left out, a score must be two whole numbers, and a
  Details link must be a path on munstergaapps.ie; a saved copy the app can't read is dropped (and a new one that
  can't be read isn't saved), so the app always opens. A saved tab, sport, age, grade or school that isn't what it
  should be is ignored, and so is saved news that isn't a list (2 Jan 2027).
- With no signal the service worker marks its stored copy of `data.json` (`x-offline`), so the app
  shows "No signal" over the saved games. When the signal comes back, it reads them again.
- A new day draws the page again (`newDay()`: looked at when the app comes back to the screen and once a minute while
  it is there), so "Tomorrow" becomes "Today". Until 31 Dec 2026 that waited for new games to be read: with no signal,
  or inside 5 minutes of the last read, it kept yesterday's screen.
- A result with no score entered (0-0 v 0-0) shows "No score entered", often a walkover.
- "Updated" shows when munstergaapps.ie was last checked (`checked` in `data.json`, saved on every
  run), like the Fixtures app; `at` is when a game last changed. GitHub runs the job about hourly
  when it's busy, not every 30 minutes.

## Score Tracker (`index.html`)

- Up to four matches per phone: the one on screen is saved under `gaa-scoreboard-v1`,
  the others under `gaa-scoreboard-others` (localStorage). A strip at the top switches.
  Two copies of the app can be open on one phone (the installed app and a tab opened by Keep
  score): each reads the other's saves back (`resync()`), so neither writes over the other's matches.
- Go live: the login is read from storage each time (`freshAuth()`), so a copy of the app opened before
  signing in doesn't think it's signed out and turn the live score off. A match opened with Keep score keeps its
  teams (`fxt`): going live after typing other teams over them (a double-header, after New match) asks first.
  Keep score for another game asks before replacing a match that has players typed, is live, or was opened for
  another game. A take-down (switching live off, New match, Close or Replace) that fails for want of signal is
  kept (`mgl.del`, with the time it was asked for) and tried again every minute and when the signal returns, for up
  to 3 hours. A take-down first reads the record (`liveGet()`) and leaves it if another phone has sent it (by `w`, the
  phone that sent it; on a retry, by time for a record from an older copy of the app): a second phone that took the
  game over keeps its score, and its result. Until 31 Dec 2026 only a retry looked, so Live off, New match or Close on
  the first phone took the second phone's score down. A record that can't be read is not touched: it is tried again.
  The full-time score sent when Live goes off does the same. At full time the score stays up as the result: taking
  Live off then sends it once more as it stands (`endLive`), and if that fails (no signal at the final whistle) it is
  kept (`mgl.fin`) and tried again the same way. Each send is built before the login refresh, so New match pressed
  meanwhile can't send the emptied match. If the phone can't save the login (storage full), the one in memory is kept.
  If Live is switched back on while a take-down or a kept full-time score is on its way (a slow signal), the score as it
  is now is sent again afterwards. An old game never goes back on the Live tab: a match still "in play" over 3 hours
  after its last whistle (Full time never pressed; `liveOld`, counted from Go live if that was later) goes off Live by
  itself and nothing is sent, and a full-time score that has already arrived (`sent`, kept with the match) isn't sent
  again once 3 hours have passed (each send counts as new for 3 hours in the Fixtures app): not when the app is opened
  next day, nor by New match, Close or Replace. Within the 3 hours nothing has changed. Go live always sends.
  If it can't save a match (storage full), it drops the news the Fixtures and Schools apps keep and tries again, and
  says "This phone is out of space" if it still can't, in a red notice at the top that stays until a save works
  (`#full`; the pop-up message alone showed for 2.5 seconds and could be behind a dialog); while it can't, it doesn't read the older saved copy back over the match on screen. With the clock paused, "Paused" shows under the half.
- Keep score gives Munster counties their own colours (`COUNTY_COL`); a team from outside Munster keeps the colour
  that was there, unless that leaves both teams the same (Tipperary v Galway were both blue): it then takes the other
  starting colour.
- A score entered at half-time (catching up) counts in the 1st half. Team colours that aren't colours (a
  damaged save, or a crafted link like ?home=constructor) are put back to the defaults.
- Extra time: pressing Full Time with the scores level opens "Level at Full Time", with the length of each half of
  extra time (5, 10, 15 or 20 minutes, 10 to start; `etLen`; the length box in the bar sets it during extra time). Phases:
  5 end of normal time, 6 its 1st half, 7 its half-time, 8 its 2nd half, then 4 full time with `clock.et`.
  The minute runs on (71', 80+1'); scores in extra time are halves 3 and 4, shown as one "Extra time"
  breakdown. The photo says ET 1st half … and Full Time AET. Phones under 400px wide get short labels
  (ET 1st half, Full Time (AET)). No penalties or free-taking competition after a draw in extra time.
- A clock button ignores a tap within 0.7 seconds of the last one, so a double tap can't skip a
  phase (e.g. Start 2nd half straight to Full Time). Any tap in the 0.35 seconds after a dialog opens or closes is
  ignored, so a double tap can't reach through one (Which player?, a free's result, Remove a score) and add or
  remove a score. Phones count two taps within about 0.3 seconds as a double tap; a deliberate tap is slower. A second
  tap on a Match log ✕ within half a second is ignored too (the next line moves up under the finger). So is a second
  tap on Go live / Live within 0.7 seconds (a double tap went live and straight off again) and on Undo within 0.35
  (it took off two entries). These times are compared either way round (`Math.abs`): when a phone's clock was put
  back 2 minutes (set by hand, or corrected by the network) every button was dead for those 2 minutes; and the match
  clock never reads below 00:00 (31 Dec 2026).
- Clock, goals and points, wides, frees, 65s/45s, penalties, cards, players, match log,
  photo or video with the score added, and sharing to X and WhatsApp. All the share texts (the result, the scorers, the match
  log) give the minute now, redrawn as each minute starts.
- Photo with the score (the owner's layout, 2 Jan 2027; until then a second banner along the bottom held the score):
  a top banner with the match name. Under it, from the left: the crest, both teams and scores, then the half over the
  minute, on a soft dark fade (darkest under the banner, gone a little below the row). The letters are 4 units tall (a
  unit is a hundredth of the photo's width), the owner's choice over 4.6.
  Sharper since the evening of 2 Jan 2027 (the owner, after the first games: the banner was clear but the crest, teams
  and time were "not very clear"; picked from three pictures, over the same with no fade). Until then there was no
  backing, and each letter had a see-through edge inside a wide hazy shadow: soft on a pale sky, and worse once X or
  WhatsApp had squeezed the photo. Now each letter, the crest (`edged()`) and the teams' colour bars have a solid dark
  edge and a small tight shadow; the crest is bigger (`CRH`: nine tenths of the row's height, three quarters before);
  and a wide photo is saved 2048 across, not 1600 (X shows up to 2048; about 0.8 MB, up from 0.55), an upright one
  1600 across as before. The video gets the same drawing. What can't be helped here: X and WhatsApp save every photo
  again, smaller, which softens small letters on a photo more than the banner's.
  On the right of that row, "Live on" and the logos of the channels ticked, on a dark backing that fades away into the
  photo (the owner's pick of three looks; with no backing the RTÉ logo is hard to read on grass). When the two don't
  fit on one row (long club names, several channels on an upright photo) "Live on" drops under the score. The sponsor's
  logo, if ticked, is bottom right. "Live on" is left off at full time (the game is no longer live); the sponsor stays.
- The ticks are folded away into one line, "Logos on the photo or video", above Take photo (the owner, 2 Jan 2027: the
  two rows showing all the time took too much room). The line says what is ticked ("None", or "Co-Op · StreamSport"; with
  something ticked the label shortens to "Logos" so the names fit), opens the two rows when tapped, and starts folded
  each time the app opens (`#logos`, `#logosum`, drawn by `drawTv()`). In a test, open the line before tapping a tick.
- The ticks (they go on the photo or the video): two rows, "Sponsor" and "Live on". "Sponsor" is one at a time (`SPC`,
  saved with the match as `sp`) and "Live on" any number (`TVC`, saved as `tv`). Keep score ticks both from the Fixtures app's lists. Spórt TG4
  and YouTube are separate ticks (the owner's wish): the Fixtures app's "sporttg4", Spórt TG4 on YouTube, ticks both.
  The logos are copies of the Fixtures app's, in `tv/` and `sponsors/` at the top of the site and listed in `sw.js`, so
  the Score Tracker has them with no signal (its `sw.js` leaves `/fixtures/` alone): a new logo goes in both folders and
  both lists. `tv/sporttg4.png` and `tv/youtube.png` are the two halves of the Fixtures app's joined logo, with the
  YouTube word turned white, as YouTube's own logo is on a dark background. The ticks are marked `data-pick`: `data-k`
  is the scoring buttons', and a tick marked that way was taken for a score.
- The crest on the photo is `CREST_DARK`, cut from the munster.gaa.ie logo. The photo belongs to the match it
  was added in: switching match, New match, Close or a Keep score link takes it away (it used to be redrawn with the
  other match's teams and score). A file that can't be opened says so in the pop-up message at the bottom.
- Tapping a team's score lists its goals and points so one can be removed (disallowed scores).
- The half-by-half lines show the names without the county in brackets, cut short if still too long (never the
  score), so long club names don't make the page wider than the phone.
- It won't show inside another website's page (it holds the staff login): it hides itself there.
- Go live (only for a match opened with Keep score): staff sign in once per phone. The
  app warns if the match isn't on today, keeps the screen on, and sends the score on
  every change and every minute while a half is in play. Sign out is hidden while any match on
  the phone is live, since signing out stops them all, and while a take-down or a full-time score is on its way or
  still waiting for signal (it could never be sent after signing out): a take-down counts as waiting (`mgl.del`) from
  the moment it is asked for, not only once it has failed. Fixed 31 Dec 2026, all in the live-score path:
  a send that lands after Live was switched off no longer clears a kept take-down or full-time score (Full time, then
  Live off or New match within a few seconds on a slow signal, lost the result: the game stayed "in play" in the
  Fixtures app); Cancel pressed while a sign-in is on its way leaves the phone signed in but not live (it went live
  all the same, with whichever match was on screen by then); and if the database ever refuses a signed-in login (the
  bar says "Sign out and use the staff login"), Sign out shows and stops the matches, and what that login can't send
  isn't kept waiting (Sign out used to stay hidden for 3 hours). A login refresh that comes back after Sign out is
  not saved (`token()`; it was: "Signed in as undefined", and still able to send).
- Two phones, one game (2 Jan 2027). A phone that had been out of touch (no signal, put away, closed) put its old score
  back over a colleague's who had taken the game over, at its next send, and its Live off then took the game down. Now,
  once a send of its own has arrived since Go live (`mine`, kept with the match), a send after a minute and a half or
  more with no word from the database (`lv.seen`) reads the record first (`liveGet()`): if another phone sent it (`w`),
  Live goes off on this phone, nothing is sent or taken down (`taken()`), and the bar says "Another phone is now
  sending this game. Tap Go live to take it back." Go live always sends. In the ordinary way (a send each minute, all
  arriving) nothing is read: so a second phone gone live by mistake is still overwritten by the scorer's within a
  minute. After half-time (no sends for 15 minutes) the restart reads once, then sends.
- Half-Time and Full Time only (live 2 Jan 2027, the owner's wish: the score in the Fixtures app at the two whistles
  without being live). Go live opens a choice (`#wdlg`): "Live: every score", as before, or "Half-Time and Full Time
  only" (`pickLive()`, `goOn()`; kept with the match as `brk`); the checks (other teams, not today, sign-in) follow the
  choice. In that way of sending, each record is the score as it stood at the last whistle, marked `b`
  (`livePayload()`): none before half-time; the half-time score from the Half-Time tap and all through the 2nd half
  (`ph` 2); the result at Full Time (`ph` 4). In extra time: the score after normal time (`et` 1) through its 1st half,
  its half-time score (`et` 3) through its 2nd, then full time (`et` 5). A score that has arrived isn't sent again
  (`sent`, kept with the match for these too), so the 2nd half's scores, the minute's tick, coming back to the screen
  and the signal returning send nothing; a 1st-half score put in or taken off later sends the half-time score again,
  put right. Undo Half-Time takes this phone's record down, as does a live score of this phone's whose take-down was
  overtaken by switching this on. A phone switched on before half-time is waiting for the whistle (`wait`): its first
  score reads the record first and gives way (`taken()`) to a colleague's phone that is live on the game (a record not
  marked `b`, in play or at half-time, sent in the last 5 minutes). Without that the two Half-Time taps were a toss-up,
  and the live phone could be the one put off at the restart, with no live score in the 2nd half. Go live at or after
  half-time always sends. Everything else is the live path's: the two-phone rule (every send here comes after
  a long silence, so each reads first), no signal (tried again each minute), Live off (before full time the score
  comes down; at full time it stays as the result). The screen is not kept on for such a match (a tap sends, with the
  app on screen). The bar is green and reads "Half-Time & Full Time only", with "Sends the score at Half-Time" or
  "Half-Time score sent 14:34" ("Full Time score sent 15:26"); its button reads "HT & FT", as does the strip of
  matches.
- "Half-Time" and "Full Time" take capitals, the owner's spelling (2 Jan 2027), everywhere a person reads them: in
  that option's words, in the Fixtures app's live words ("Half-Time", "Full Time", "Half-Time score"), and in the Score
  Tracker's older words too (the clock buttons, the phase beside the clock, the share texts, the match log, the Undo
  box, "Level at Full Time", the strip of matches). A whistle logged before the change is put in capitals when the
  match is read back (`shape()`). The photo and video were already in capitals throughout (HALF-TIME). New wording
  keeps to it; the notes in the code needn't.
- A reply is waited for whole, inside the 10 seconds (`tfetch()`): when a reply's body never came, the send stayed
  "busy" for good and no more scores went up, with no error shown. A login reply cut off part-way (no `id_token`) is
  tried again: it was saved as an empty login, and every live match on the phone went off with "Signed out".
- Two copies on one phone: the sends nobody tapped for (each minute, back on the screen, the signal back) wait half a
  second and first read what the other copy saved (`autoSend()`, `resync()`), and a redraw of the other copy's saves
  sends nothing (`quiet`). A copy that has been asleep hears of the other's saves only a moment after it wakes, and its
  own timers run first: it sent its old picture of the match at once (a full-time result went back to "1st half"),
  could save its old list over the other copy's (a second match was lost), and both copies sent every score. Reading
  the saves at the very moment of waking is too early: hence the half second. When the other copy puts another match
  in this one's place (Replace, New match, Close), this copy's photo and video go (`mediaOff()` in `resync()`).
  To test it, a copy must be put to sleep for real (its browser process stopped and started again).
- A saved match that isn't the shape it should be (`shape()`: teams, names, log, clock, players, title, note) is put
  right part by part, so the tracker always opens; junk in the list of other matches is left out (each bit of it was a
  "Team A v Team B").
- Its pop-up boxes are `<dialog>`s, which iPhones before iOS 15.4 don't have: there they are opened and closed by hand
  (`nodlg`). No `??=` in the page: iPhones on iOS 13 don't know it, and showed a blank page.
- Video with the score (live 2 Jan 2027, the owner's wish): Take video and Choose video, under Take photo and Choose
  photo. The clip's first picture shows with the score and logos on it ("This is how it will look"); the gold "Add the
  score and logos" button makes the video; then Share video, Save and Remove, as for the photo. It was tried first on a
  trial page (`preview/video.html`, 2 Jan 2027): the owner's Samsung (Samsung Internet) made the video as an MP4 with
  the clip's own sound, and X and WhatsApp took it. The page was then taken off the site. `sw.js` still leaves
  `/preview/` to the network, for a future trial.
- `overlay()` draws the score and logos for both (`gather()` fetches the fonts and logos first, so the drawing never
  waits): the photo draws them on the photo, the video once on a clear sheet that is laid over each picture. One
  drawing, so a change to the layout changes both. When it was split out of `drawPhoto()` the photo was checked: the
  same file, byte for byte, in five cases.
- How the video is made, all on the phone (nothing is uploaded, and nothing of it is saved with the match): the clip is
  played once from start to finish, out of sight; each picture of it is drawn with the sheet on top; and the browser
  records that (`MediaRecorder`). So it takes as long as the clip lasts; the Score Tracker must stay on the screen (put
  away, it waits and carries on; the score can be kept meanwhile); the new video is HD at most (1280 on its long side)
  and 30 pictures a second at most; and the score on it is as it stood when the button was tapped. If the score, the
  half or a tick changes afterwards the box says so and offers "Make it again" (`sig()`; the minute doesn't count).
  Clips over 3 minutes are turned down. The video belongs to its match, like the photo: switching match, New match,
  Close or a Keep score link takes both away (`mediaOff()`), and stops one being made. It keeps the screen on with a
  request of its own and leaves the live score's alone. When it finishes with its box out of sight the page doesn't
  jump there (a score may be going in): a message at the top says it is ready. A tap on Cancel within 0.7 seconds of
  the gold button is ignored (Cancel appears where that button was). Once a video is made no player for the clip is
  kept, so the phone has less to hold for the rest of the match; one is opened again for "Make it again". A browser
  that can't record says so when a video button is tapped. `#vbox`'s `data-how` says how the last video was made (how
  many pictures, which sound): for tests.
- What had to be put right in the trial, and why the video code is longer than that sounds:
  each picture is handed to the recording by hand (`requestFrame()`; left to itself the browser took its own 30 a
  second, out of step with the clip's, and lost one picture in five); each picture is then timed as it was in the clip
  (the browser times them by when they reach it, which is uneven: a jerky video); the browser's MP4 comes "in pieces"
  (made for streaming) and is rewritten as the ordinary kind, its list at the front (`flat()`), without encoding
  anything again; and the clip's own sound track is put in just as it is (`clipSound()`, for an ordinary MP4 with AAC
  sound, as a phone's camera makes) in place of the sound recorded while the clip played, which came out about 70 ms
  ahead of the picture and, in a browser with no AAC, as a kind X may not take. For any other clip (a .mov from an
  iPhone, a WebM) the recorded sound is used, and the box warns if X and WhatsApp may not take the result.
- Put right on 2 Jan 2027 (a code check; none of it seen by the owner): put away, or stopped, for over 10 seconds, the
  video ended with "The clip stopped playing part-way" on coming back (the 10 seconds now count only while it should
  be playing); a double tap on Carry on was a Cancel; "Make it again" left the old video playing out of sight; each
  Carry on asked for another screen lock and gave none back; put away in the first moment, it didn't wait; a recording
  held while put away was longer than the clip, failed the length check and was handed over "in pieces" with no word
  (the check is now against the new file's own length, `dur` from `flat()`); the match taken away while the phone's
  sound was starting left the video option dead until the app was reopened; a removed photo's picture could come back
  in place of the next one chosen; and a clip made to trick `clipSound()` (0 to a chunk) stood the page still.
- For an iPhone (not yet tried on one): the phone's sound is asked for the moment the gold button is tapped, while the
  tap still counts, and if the phone refuses to play the clip without a tap (`NotAllowedError`) the box says "Tap Carry
  on to start" instead of giving up.
- The video was tested here with clips made up with ffmpeg (wide, upright, turned as a phone turns them, no sound,
  uneven, 30 seconds, sound starting late, a flash and a beep to check sound against picture), and on the owner's
  Samsung through the trial page. Not tested: an iPhone.

## Live scores (Firebase)

- Firebase project `munster-gaa-live`, Realtime Database in europe-west1,
  records at `/live/{fixture id}`. The web API key in the code is public by design.
- Anyone can read; only signed-in staff can write. Staff accounts are made by the
  owner in the Firebase console (sign-up is switched off).
- Record: `h`, `a` team names; `hs`, `as` scores as `[goals, points]`; `ph` phase
  (0 before throw-in, 1 first half, 2 half-time, 3 second half, 4 full time); `min`;
  `el` ms played in the half; `run` clock running; `len` half length; `w` the phone that sent it (`mgl.id`);
  `t` server time. In extra time
  also `et`, its stage (1 the break before it, 2 its 1st half, 3 its half-time, 4 its 2nd half, 5 full time
  after it, sent with `ph` 2, 1, 2, 3, 4), and `x`, the length of each half of it: an older copy of the
  Fixtures app still shows the score, as a normal half. The Fixtures app shows "Extra time · 1st half · 75'",
  and "After extra time" on the result. `b` (1): sent at Half-Time and Full Time only (see the Score Tracker), so
  the score is the one at the last whistle, not a live one.
- The Fixtures app shows LIVE for phases 1 to 4. It drops a record after 60 minutes with
  no update in play, 40 at half-time, or 3 hours after full time. A half-time record marked `b` (`brkOnly()`) is
  not LIVE: the card's middle reads "HT" in gold (tapping it opens the Live tab, as LIVE does), the Live tab shows the
  score with "Half-Time score" in gold and no blinking dot, the Next match box has a gold "Half-Time score" button,
  and Share says "Half-Time score". It stays through the 2nd half, 90 minutes at most (so a game whose Full time was
  never tapped still drops out). In extra time: "ET", with "Score after normal time" or "Extra time · Half-Time
  score". At full time it is the result, as for a live game. A copy of the Fixtures app from before 2 Jan 2027 shows
  such a record as a live half-time, for 40 minutes. The tab is still called Live when it holds only such scores
  (offered to the owner as "Scores"; not taken up). It ignores records sent
  more than 30 minutes before throw-in (practice runs). A full-time record counts as the
  result until munster.gaa.ie posts one. If the scorer swapped the sides, the score is turned round by the team names:
  for a game whose teams the app worked out itself (a final), by the names as worked out.
- The Fixtures app never downloads the whole of `/live` (finished games stay there all season,
  and Firebase's free plan allows 10 GB of downloads a month). `liveIds()` picks the records
  to fetch one by one: every 20 seconds, games from 30 minutes before throw-in to 5 hours
  after (from midnight if there's no time) plus any still live; on opening, every game that
  has started and has no result from munster.gaa.ie yet.
- Claude can't write to Firebase: there's no login, and the host is blocked in cloud
  sessions. To remove a bad record, the owner deletes it in the Firebase console.
- The staff login is kept in the phone's storage for munstergaa.github.io, which every page on that address shares:
  don't switch on GitHub Pages for any other MunsterGAA repository (it would be served on the same address). If a
  staff phone is lost, the owner disables that account in the Firebase console: signing out on the phone only
  clears that phone.

## Testing

- No test suite is kept in the repository. Use Playwright with a local web server, and
  mock munster.gaa.ie, Firebase, raw.githubusercontent.com and munstergaa.goatcounter.com with page routes (Firebase
  and GoatCounter are blocked in cloud sessions; don't ask for access, it isn't needed). The Fixtures app reads its
  list of referees from raw.githubusercontent.com: a test that lets that request fail sees one "Failed to load
  resource" line in the browser's log, which is the test's doing. The Fixtures and Schools
  apps start their service workers only on https: to test those, use a scratch copy with that check removed.
- Live-score checks need the browser clock set to match day, because scores sent
  before throw-in are ignored.
- Quick syntax check: extract the main `<script>` block and run `node --check` on it.
- In a Score Tracker test, wait half a second after a dialog opens before tapping in it (taps in the first 0.35
  seconds are ignored on purpose). A test that fast-forwards the clock by a minute at a time runs a send's 10-second
  limit out before the stand-in can answer: "No signal" then is the test's doing (let one send go at ordinary pace).
  A score tapped in makes two sends (the score, then the player chosen or skipped). Go live opens a choice box
  first (since 2 Jan 2027): tap `#wlive` (every score) or `#wbrk` (Half-Time and Full Time only) half a second later.
- Two conversations did a full code check on the same evening (31 Dec 2026) and fixed some of the same faults in
  different ways: the second to publish kept the first's fix wherever both had one, and added only what was missing.
- `?today=YYYY-MM-DD` sets the date in the Fixtures and Schools apps on a test copy (localhost) only, not on the
  live site.

## Other

- Copyright: © 2026 Munster GAA, all rights reserved. It's in `LICENSE`, the README, a
  comment at the top of each page and the footer of both apps. Keep it in all of them.
- Icons and start-up screens (`icons/`, `icons/startup/` for iPhones) are the crest on
  Munster blue (#08538c). The owner doesn't want white behind the crest anywhere.
- Samsung Internet draws a white box round a maskable icon on its start-up screen, so a line
  after each app's manifest link gives Samsung Internet `manifest-samsung.webmanifest` instead:
  the same settings without the maskable icon. Keep each pair in step when one changes.
- The Fixtures app's header reads "Munster GAA Fixtures" over "Fixtures, Results, Tables & News" (the owner's
  wording, 29 Dec 2026; a shorter "Munster GAA" alone was tried and turned down). The Schools app's reads
  "Munster GAA Schools" over "Fixtures, Results & News" (the owner's wording, 29 Dec 2026, in place of "Post Primary
  Fixtures and Results").
- The header button to the other app reads SCHOOLS → in the Fixtures app (it read P.P.S. until 29 Dec 2026) and
  INTER-COUNTY → in the Schools app: Munster gold with an arrow, so people see it is a way to go somewhere, and in
  capitals (the owner's choice, 29 Dec 2026). It uses the narrow Barlow Condensed so the title still fits beside it
  on one line; phones 340px wide or narrower drop the arrow. Both apps use the smaller header up to 410px wide
  (iPhone 16 Pro and 17 are 402), and the Schools title is a little smaller under 360px, so "Munster GAA Schools"
  stays on one line on every phone.
- The white header (crest, title, button and gold line) stays at the top while the page scrolls in
  the Fixtures and Schools apps (`position:sticky`), except on a phone turned on its side. A small gap under its gold
  line (10px Fixtures, 12px Schools, as between their other sections; the owner, 30 Dec 2026) is set on
  `main.wrap`: on `main` alone, `.wrap`'s padding wins and the My county bar touches the line. The My county menu and
  My school button are a slim dark box, 32px tall (40 and 44 before), with a 32px refresh button beside the Updated
  time: most people never change them (the owner, 30 Dec 2026; a version with no box was offered and not chosen).
  Both end in a small arrow. The Fixtures box reads "My county" (`#cty`, `#ctytxt`; no separate label) or the county
  chosen, with a gold edge as for a chosen school; the phone's own list opens from the menu laid unseen over the box,
  with "All counties" at the top (`showCounty()` keeps the box in step).
- No Calendar button in the Fixtures or Schools apps: the owner removed it (26 Dec 2026), as people don't use it.
  Fixtures cards have Share, Tickets and Details; Schools cards have Share and Details.
- Double-tap zoom is off in both apps (`touch-action: manipulation`), so the five crest taps
  and quick scoring work on iPhones. Pinch zoom still works: keep it that way.
- Text boxes and menus are at least 16px on phones, turned on their side too (the Score Tracker's match name and
  half length were smaller): iPhones zoom in on anything smaller when it's tapped.
- Visitor counts: GoatCounter (`munstergaa`), no cookies. Paths `/score-tracker`, `/fixtures` and `/schools`.
  The counting script is a copy kept on the site (`goatcounter.js`, GoatCounter's own, ISC licence), not
  loaded from gc.zgo.at, so no other website's code runs on the pages where the staff login is stored. One part of
  it is taken out (31 Dec 2026): a web address ending `#toggle-goatcounter` switched counting off on that phone for
  good, in all three apps, so a link sent round could have hidden visitors from the counts.
- Fonts: Barlow and Barlow Condensed, SIL Open Font License.

## Waiting on the owner

- Championship broadcasters.
- The official crest as a large file, the version for a white background, to sharpen the crest in the two apps'
  white headers (asked 31 Dec 2026).
- Sponsors' logos for the McGrath Cup and the Munster senior hurling and football championships, if they get sponsors.
- "One or two more" sponsors' logos for the Score Tracker's photo (the owner, 2 Jan 2027): a tick is added for each.
- An iPhone trying the video option in the Score Tracker (only the owner's Samsung has tried it; asked 2 Jan 2027).
- Confirming the head-to-head tie-break rule.
- Fixtures tab without the Next match box (it repeats the first game in the list), its countdown ("In 3 days",
  "Today") moved to the day's heading: mocked up 30 Dec 2026 (commit 64ea75a has it), the owner is still deciding.
- Schools app: school names spelled two ways (list sent to the owner) and competition names.
