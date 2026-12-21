# Notes for Claude

Standing rules and how these apps fit together. Read this before changing anything,
and update it in the same change when a rule or the setup changes.

This file is public (the repository and the website are public): nothing private,
no passwords, no personal details.

## What this is

Two official Munster GAA web apps on GitHub Pages, each a single HTML file with
no build step. Both work offline (service worker) and install to a phone's home screen.

- **Score Tracker**: `index.html`, at https://munstergaa.github.io/index.html
- **Fixtures app**: `fixtures/index.html`, at https://munstergaa.github.io/fixtures/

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

1. Change `VERSION` in `sw.js` (v22 → v23 …) and/or `fixtures/sw.js` (fx-v33 → fx-v34 …)
   for whichever app changed, so phones pick up the new files.
2. Commit on the working branch, fast-forward `main` to it, push `main`.
   GitHub Pages publishes from `main` within a minute or two.
3. Check the live site: fetch `/sw.js` and `/fixtures/sw.js` and confirm the new `VERSION`.

## Fixtures app (`fixtures/index.html`)

- `BASE`: the published 2027 fixture list. Later rounds use placeholders:
  `{w:'id'}` winner of a game, `{grp:'Group A'}` group winners, `{pos:1}` place in a table.
- Each time it opens it reads the munster.gaa.ie events feed
  (`/wp-json/tribe/events/v1/events`), and `build()` merges new dates, times, venues
  and results into `BASE`. Other games in the feed (club games etc.) are added as extras.
- `MANUAL`: results typed in by hand, for games munster.gaa.ie never posts a result for.
- `TV` and `CHANNELS`: broadcaster logos by fixture id (logos in `fixtures/tv/`).
- Tables: 2 points for a win, 1 for a draw. When exactly two teams are level on points,
  the winner of the game between them goes ahead; otherwise score difference, then
  total scored. The owner has not yet confirmed this is Munster's rule: check with them
  before the group stages end (reminders are set for January and May 2027).
- Dates and times are Irish time (`dublinYmd`, `dublinMs`), so fans abroad see the
  right day. Calendar files use UTC.
- Staff mode: tapping the crest five times shows the Keep score buttons and the Score
  Tracker link on that phone only. Keep score opens the tracker with
  `?home&away&match&note&fx&day&day2`.
- A past game with no result shows "Result to follow" in Results.

## Score Tracker (`index.html`)

- Up to four matches per phone: the one on screen is saved under `gaa-scoreboard-v1`,
  the others under `gaa-scoreboard-others` (localStorage). A strip at the top switches.
- Clock, goals and points, wides, frees, 65s/45s, penalties, cards, players, match log,
  photo with the score added, and sharing to X and WhatsApp.
- Photo with the score: a top banner with the match name, and a bottom banner with the crest,
  both teams and scores on one line, and the half and minute on the right (`PSTYLE='line'`,
  the owner's choice). The crest is `CREST_DARK`, cut from the munster.gaa.ie logo.
- Tapping a team's score lists its goals and points so one can be removed (disallowed scores).
- Go live (only for a match opened with Keep score): staff sign in once per phone. The
  app warns if the match isn't on today, keeps the screen on, and sends the score on
  every change and every minute while a half is in play.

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
  mock munster.gaa.ie, Firebase and gc.zgo.at with page routes (Firebase and GoatCounter
  are blocked in cloud sessions; don't ask for access, it isn't needed).
- Live-score checks need the browser clock set to match day, because scores sent
  before throw-in are ignored.
- Quick syntax check: extract the main `<script>` block and run `node --check` on it.

## Other

- Copyright: © 2026 Munster GAA, all rights reserved. It's in `LICENSE`, the README, a
  comment at the top of each page and the footer of both apps. Keep it in all of them.
- Icons and start-up screens (`icons/`, `icons/startup/` for iPhones) are the crest on
  Munster blue (#08538c). The owner doesn't want white behind the crest anywhere.
- Double-tap zoom is off in both apps (`touch-action: manipulation`), so the five crest taps
  and quick scoring work on iPhones. Pinch zoom still works: keep it that way.
- Visitor counts: GoatCounter (`munstergaa`), no cookies.
- Fonts: Barlow and Barlow Condensed, SIL Open Font License.

## Waiting on the owner

- Under-20 and Minor fixtures and tables, when published.
- Championship broadcasters.
- Confirming the head-to-head tie-break rule.
