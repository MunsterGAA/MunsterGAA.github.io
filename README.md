# Munster GAA Score Tracker

Live at **https://munstergaa.github.io**

Keep the score of a GAA match on your phone: match clock, goals and points,
wides, frees, cards, players, a breakdown by half, and sharing to X and
WhatsApp, including a photo or a video with the score added.

Open the link in Chrome (Android) or Safari (iPhone) and add it to your
home screen. It works with no signal after the first visit, and each
phone keeps its own matches.

## Updating
Replace the files and change `VERSION` in `sw.js` (v1 → v2 …) so phones
pick up the new version.

Fonts: Barlow and Barlow Condensed, SIL Open Font License.
Visitor counter: `goatcounter.js` is a copy of GoatCounter's own script (ISC licence), kept on this site.

## Fixtures app

Live at **https://munstergaa.github.io/fixtures/**

2027 Munster fixtures, results and tables: the leagues, the senior
championships, Under 20 and Minor, with a button for each competition.
It starts from the list published on munster.gaa.ie (December 2026) and then reads the site's
events feed each time it opens, so new times, venues and results appear
without any updates here. Pick your county to see your next match and
highlight your games. "Keep score" opens the Score Tracker with the teams
filled in.

The published list is in `fixtures/index.html` (`BASE`). After changing
files, change `VERSION` in `fixtures/sw.js` (fx-v1 → fx-v2 …).

Referees: munster.gaa.ie names each game's referee on its own page, not in
the feed. A GitHub job (`.github/workflows/referees.yml`) reads those pages
every hour with `fixtures/refs.mjs` and keeps the referees on the
`referees-data` branch, where the app reads them.

## Schools app

Live at **https://munstergaa.github.io/schools/**

Munster GAA Post Primary Schools fixtures, results and group tables, from
munstergaapps.ie. Pick hurling or football, an age and a grade, or pick
your school to see its games. A GitHub job (`.github/workflows/schools.yml`)
copies the games every 30 minutes with `schools/update.mjs` and keeps the
copy on the `schools-data` branch. After changing the app, change `VERSION`
in `schools/sw.js` (sc-v1 → sc-v2 …).

## Copyright

© 2026 Munster GAA. All rights reserved. The apps, their code and design, and the
Munster GAA name and crest may not be copied or reused without written permission
from Munster GAA. See `LICENSE`.
