# Notes for Claude

Standing rules and how these apps fit together. Read this before changing anything,
and update it in the same change when a rule or the setup changes.

This file is public (the repository and the website are public): nothing private,
no passwords, no personal details.

## What this is

Three official Munster GAA web apps on GitHub Pages, each a single HTML file with
no build step. All work offline (service worker) and install to a phone's home screen.
Each app opens its saved copy if the network hasn't answered in 4 seconds (a packed ground).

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

1. Change `VERSION` in `sw.js` (v27 → v28 …), `fixtures/sw.js` (fx-v53 → fx-v54 …) and/or
   `schools/sw.js` (sc-v9 → sc-v10 …) for whichever app changed, so phones pick up the new files.
   The Score Tracker's `sw.js` covers the whole site: it leaves `/fixtures/` and `/schools/`
   (and their `fx-`/`sc-` stores) to their own service workers.
2. Commit on the working branch, fast-forward `main` to it, push `main`.
   GitHub Pages publishes from `main` within a minute or two.
3. Check the live site: fetch `/sw.js`, `/fixtures/sw.js` and `/schools/sw.js` and confirm the new `VERSION`.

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
  today to 6 days ahead; on Results it reads "Last 7 days". Hidden on Tables. Works with My county
  and Hurling/Football; a quiet week names the next game.
- Each time it opens it reads the munster.gaa.ie events feed
  (`/wp-json/tribe/events/v1/events`), and `build()` merges new dates, times, venues
  and results into `BASE`. Other games in the feed (club games etc.) are added as extras.
  Feed titles name no round except Quarter-Final, Semi-Final, B Final and Final, so a game whose
  teams weren't known when the list was made goes to the nearest-dated game it could be
  (names like "Round Robin 1st placed team" or "Clare or Waterford" count as not known yet).
  A title that names only the round ("– Semi-Final") goes to that round's nearest unmatched game.
  An event with no title is skipped, and a saved feed the app can't read is dropped, so it always opens.
- `MANUAL`: results typed in by hand, for games munster.gaa.ie never posts a result for.
- Tickets and Directions (upcoming games only). `TICKETS`: Munster competitions and Munster club games go to
  https://munster.gaa.ie/fixtures/munster-gaa-tickets/, All-Ireland games to https://www.gaa.ie/tickets (the
  owner's links); ladies football and camogie get none (not sold by the GAA). munster.gaa.ie gives only a
  ground's name, so `mapsUrl()` opens Google Maps directions by name: `GROUNDS` turns sponsored names into
  the everyday name and town (Zimmer Biomet Páirc Chíosóg → Cusack Park, Ennis), a bare club or village
  name gets "GAA", and "venue TBC" gets no link. The ground's name and pin in gold are the link, with no
  "Directions" word (the owner's choice).
- The card buttons (Share, Tickets, Details) use 12px words. A phone set to bigger text can still push a
  word past its button's edge (the owner's phone did): `fitActs()` then drops the icons so the words fit.
- `TV` and `CHANNELS`: broadcaster logos by fixture id (logos in `fixtures/tv/`). A channel's `url`
  makes its logo a link: StreamSport opens https://munstergaa.streamsport.ie/ (the owner's link).
- Tables: 2 points for a win, 1 for a draw. When exactly two teams are level on points,
  the winner of the game between them goes ahead; otherwise score difference, then
  total scored. The owner has not yet confirmed this is Munster's rule: check with them
  before the group stages end (reminders are set for January and May 2027).
- Dates and times are Irish time (`dublinYmd`, `dublinMs`), so fans abroad see the
  right day.
- Staff mode: tapping the crest five times shows the Keep score buttons and the Score
  Tracker link on that phone only. Keep score opens the tracker with
  `?home&away&match&note&fx&day&day2`.
- A past game with no result shows "Result to follow" in Results.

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
  and falls back to `schools/data.json`, a spare copy shipped with the app.
  A failed run emails the owner. GitHub's machines sometimes can't reach munstergaapps.ie for a few minutes
  while it answers everyone else (runs on 22, 25 and 26 Dec 2026 failed that way): the job retries each page for
  about two minutes, then ends quietly with a warning, keeping the last copy and counting the miss (`missed` in
  `data.json`). Only the third miss in a row fails the run and emails the owner. A change on the site (no
  games found) fails at once, and so does any run started by hand.
  GitHub turns off scheduled jobs in a public repository after 60 days with no activity: if the
  app's "Updated" date goes stale, check the Actions tab and switch the job back on.
- To run it here: `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node schools/update.mjs schools/data.json`
  (add `--full` to re-read every result). munstergaapps.ie is allowed in this environment.
- Competitions are keyed code + age + grade, e.g. `H19A` (Dr. Harty Cup), `F17A` (Frewen Cup),
  `F19Dev`. `COMPS` in the app holds their names (as munster.gaa.ie spells them where it does);
  `FIX` merges schools spelled more than one way on munstergaapps.ie. The owner corrects both.
  `Tarbert` is spelled T-A-R-B-E-R-T (the owner).
- Choices: Fixtures/Results/Tables, then All/Hurling/Football, age, and grade (once code and age
  are picked). "My school" shows one school's games, including later rounds it could reach
  (placeholders such as "A/B?" mean one of those schools).
- munstergaapps.ie lists all the games of one competition and round on a day in one block, a row
  each: `parse()` reads every row (until 23 Dec 2026 it read only the first, so games were missing).
  Two later-round games that both read "Winner of Quarter Final v Winner of Quarter Final" on one
  day are kept apart (numbered), in the job and in the app.
- A page with dates but no games stops the job (the site's layout has changed), keeping the last copy.
- Tables come from its Tables tab (this season only). Its own order ignores the PPS tie-break, so
  the app re-orders level schools by the Munster PPS rules (head-to-head points, difference, scores,
  goals for, fewest goals against; then overall difference, then scores), using the head-to-head
  games only when all of them are known. Schools are ranked by the games among all those level;
  only schools still level after that are compared again among themselves.
- With no signal the service worker marks its stored copy of `data.json` (`x-offline`), so the app
  shows "No signal" over the saved games.
- A result with no score entered (0-0 v 0-0) shows "No score entered", often a walkover.
- "Updated" shows when munstergaapps.ie was last checked (`checked` in `data.json`, saved on every
  run), like the Fixtures app; `at` is when a game last changed. GitHub runs the job about hourly
  when it's busy, not every 30 minutes.

## Score Tracker (`index.html`)

- Up to four matches per phone: the one on screen is saved under `gaa-scoreboard-v1`,
  the others under `gaa-scoreboard-others` (localStorage). A strip at the top switches.
  Two copies of the app can be open on one phone (the installed app and a tab opened by Keep
  score): each reads the other's saves back (`resync()`), so neither writes over the other's matches.
- A clock button ignores a tap within 0.7 seconds of the last one, so a double tap can't skip a
  phase (e.g. Start 2nd half straight to Full time).
- Clock, goals and points, wides, frees, 65s/45s, penalties, cards, players, match log,
  photo with the score added, and sharing to X and WhatsApp.
- Photo with the score: a top banner with the match name, and a bottom banner with the crest,
  both teams and scores on one line, and the half and minute on the right (`PSTYLE='line'`,
  the owner's choice). The crest is `CREST_DARK`, cut from the munster.gaa.ie logo.
- Tapping a team's score lists its goals and points so one can be removed (disallowed scores).
- Go live (only for a match opened with Keep score): staff sign in once per phone. The
  app warns if the match isn't on today, keeps the screen on, and sends the score on
  every change and every minute while a half is in play. Sign out is hidden while any match on
  the phone is live, since signing out stops them all.

## Live scores (Firebase)

- Firebase project `munster-gaa-live`, Realtime Database in europe-west1,
  records at `/live/{fixture id}`. The web API key in the code is public by design.
- Anyone can read; only signed-in staff can write. Staff accounts are made by the
  owner in the Firebase console (sign-up is switched off).
- Record: `h`, `a` team names; `hs`, `as` scores as `[goals, points]`; `ph` phase
  (0 before throw-in, 1 first half, 2 half-time, 3 second half, 4 full time); `min`;
  `el` ms played in the half; `run` clock running; `len` half length; `t` server time.
- The Fixtures app shows LIVE for phases 1 to 4. It drops a record after 60 minutes with
  no update in play, 40 at half-time, or 3 hours after full time. It ignores records sent
  more than 30 minutes before throw-in (practice runs). A full-time record counts as the
  result until munster.gaa.ie posts one.
- The Fixtures app never downloads the whole of `/live` (finished games stay there all season,
  and Firebase's free plan allows 10 GB of downloads a month). `liveIds()` picks the records
  to fetch one by one: every 20 seconds, games from 30 minutes before throw-in to 5 hours
  after (from midnight if there's no time) plus any still live; on opening, every game that
  has started and has no result from munster.gaa.ie yet.
- Claude can't write to Firebase: there's no login, and the host is blocked in cloud
  sessions. To remove a bad record, the owner deletes it in the Firebase console.

## Testing

- No test suite is kept in the repository. Use Playwright with a local web server, and
  mock munster.gaa.ie, Firebase, raw.githubusercontent.com and gc.zgo.at with page routes (Firebase and GoatCounter
  are blocked in cloud sessions; don't ask for access, it isn't needed).
- Live-score checks need the browser clock set to match day, because scores sent
  before throw-in are ignored.
- Quick syntax check: extract the main `<script>` block and run `node --check` on it.

## Other

- Copyright: © 2026 Munster GAA, all rights reserved. It's in `LICENSE`, the README, a
  comment at the top of each page and the footer of both apps. Keep it in all of them.
- Icons and start-up screens (`icons/`, `icons/startup/` for iPhones) are the crest on
  Munster blue (#08538c). The owner doesn't want white behind the crest anywhere.
- Samsung Internet draws a white box round a maskable icon on its start-up screen, so a line
  after each app's manifest link gives Samsung Internet `manifest-samsung.webmanifest` instead:
  the same settings without the maskable icon. Keep each pair in step when one changes.
- The white header (crest, title, button and gold line) stays at the top while the page scrolls in
  the Fixtures and Schools apps (`position:sticky`), except on a phone turned on its side.
- No Calendar button in the Fixtures or Schools apps: the owner removed it (26 Dec 2026), as people don't use it.
  Fixtures cards have Share, Tickets and Details; Schools cards have Share and Details.
- Double-tap zoom is off in both apps (`touch-action: manipulation`), so the five crest taps
  and quick scoring work on iPhones. Pinch zoom still works: keep it that way.
- Text boxes and menus are at least 16px on phones (the Score Tracker's match name and half length
  were smaller): iPhones zoom in on anything smaller when it's tapped.
- Visitor counts: GoatCounter (`munstergaa`), no cookies. Paths `/score-tracker`, `/fixtures` and `/schools`.
- Fonts: Barlow and Barlow Condensed, SIL Open Font License.

## Waiting on the owner

- Championship broadcasters.
- Confirming the head-to-head tie-break rule.
- Schools app: school names spelled two ways (list sent to the owner) and competition names.
