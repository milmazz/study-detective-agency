# The Study Detective Agency

**Live at [studydetectiveagency.com](https://studydetectiveagency.com/)**

A small, static website of browser-based study games for 4th grade, themed
as detective "case files." Built to give my kid another way to
practice — no backend, no accounts, no framework, just HTML/CSS/JS bundled
by [Vite](https://vite.dev).

Live divisions:
- **Numbers Division** (math) — place value, expanded form, comparing,
  ordering, rounding, multi-step addition/subtraction word problems solved
  with an equation and a strip (bar model) diagram, and a test-prep set on
  adding and subtracting: typed answers, choosing the equation that models
  a story, matching a strip diagram to it, and estimating by rounding; plus
  three bonus rounds of fraction practice (Berry, Mango, and Peep), and a
  bonus page, *Dottie's Decimal Bakery*, on tenths and hundredths, mixed
  numbers, money, place value and the ×10 pattern, and number lines; and its
  sequel, *Dottie's Decimal Bake Sale*, on adding and subtracting decimals,
  counting money and making change, two-step money problems, comparing and
  ordering, and decimal models. *Biscuit's Bake Sale Stand* is a study game
  on the same skills: run the stall with Biscuit the puppy, where every
  customer brings one decimal job, and spend the tips in the shop (eight
  outfits and eight decorations). About one day in three a mystery customer
  leaves a gift box with something the shop never sells.
- **Words Division** (ELA) — author's purpose, central message, figurative
  language, text formatting clues; plus a second file on *Kitoto the Mighty*
  covering retelling, story elements, theme, author's craft, context clues,
  prefixes and suffixes, and punctuating quotations; plus a bonus page,
  *Honey's Spelling Hive*, spelling bee practice on the 4th-6th grade words
  of the 2026-27 classroom list: Honey the bee reads each word aloud, the kid
  asks for the definition or a sentence and types the spelling, and *Bee Day*
  runs the list in the bee's own order.
- **History Division** (social studies) — the four physical regions of Texas,
  the work and traditions the land shapes, and how Texans adapt to and modify
  their environment; plus a bonus page, *Pepita's Texas Trail*, on the
  exploration and settlement of Texas.
- **Science Division** — a bonus page, *Mochi's Energy Lab*, on energy
  transfer, conductors and insulators, and circuits; and *Nova's Sky Watch*,
  on patterns in the natural world: why Earth has seasons, each season's
  temperature and daylight, predicting the next season from data, moonlight,
  and the phases of the Moon. *Nova's Night Flight* is a study game on the
  same facts: fly Nova through the night sky, and each time her moonlight
  runs out she lands, teaches one fact and asks one question.

Bonus pages aren't case files: each pairs a hands-on Learn section with a
fixed, hand-written quiz, runs on `assets/js/bonus-quiz.js` instead of the
`DetectiveGame` engine, and keeps its own theme. Their content lives in
`assets/js/*-content.js`, and `test/bonus-pages.test.js` checks their answer
keys and wiring. Mochi's Energy Lab, Pepita's Texas Trail, Dottie's Decimal
Bakery, Dottie's Decimal Bake Sale and Nova's Sky Watch also open with a
**Watch the lesson** video: a narrated cartoon of the teacher's study guide,
made with the pipeline in `tools/video/` (see [Lesson videos](#lesson-videos)).

Nova's Night Flight is a game, not a quiz page: it runs on its own engine,
`assets/js/night-flight.js`, with its facts and questions in
`night-flight-content.js` and every speed, cost and score in
`night-flight-tuning.js`. Its voices and sound effects are small MP3s in
`assets/audio/night-flight/`, made ahead of time by `tools/game-audio/`
(see its README); the page never calls a voice service, and plays fine
with the sound off.

Biscuit's Bake Sale Stand is built the same way: its engine is
`assets/js/bake-sale-stand.js`; the seven jobs, the answer reading and the
day planner are in `bake-sale-stand-problems.js`; tips, the shop and the
save in `bake-sale-stand-progress.js`; the drawings in
`bake-sale-stand-art.js`; and every tip, price, wait and the gift-day odds in
`bake-sale-stand-tuning.js`. A day is eight customers; a job missed comes
back later that day and early the next. Progress is saved in
`localStorage` under one key, `bake-sale-stand-v1`.

New games are announced in an **RSS feed** at
[`/feed.xml`](https://studydetectiveagency.com/feed.xml), linked from the
homepage footer. The build generates it from the homepage catalog, so adding
a game is all it takes to announce it (see [RSS feed](#rss-feed)).

## Running it locally

This repo pins Node 24 via [mise](https://mise.jdx.dev) in `mise.toml`;
with mise installed, `cd` into the repo and it picks up the right version
automatically.

```bash
npm ci
npm run dev
```

Then open the URL Vite prints. The site is deployed on Cloudflare with
clean URLs (`/games/math/foo`, no `.html`); the `cleanUrls()` plugin in
`vite.config.mjs` mimics that resolution locally, in both `npm run dev`
and `npm run preview` (which serves the built `dist/`).

## Testing

```bash
npm install   # once, for the DOM tests
node --test
```

The suites:

- **`test/game-engine.test.js`** — the pure helpers `DetectiveGame` exposes
  (`randInt`/`choice`/`shuffle`/`fmt`) for question generators to reuse.
- **`test/generators.test.js`** — property tests over every question
  generator in every game, tens of thousands of draws each. This is where
  the educational content lives, and it's the part that can be wrong
  without *looking* wrong: an ambiguous question, two identical options, or
  an answer marked correct while being arithmetically false all render
  perfectly. Assertions run against the generated questions themselves, so
  they catch faults that show up in a fraction of a percent.
- **`test/dom.test.js`** — the rendering and wiring half, driven through a
  real DOM: focus movement between screens, answer reveal, the
  process-of-elimination toggle, keyboard operation, and the degraded paths
  (unknown question type, a generator that throws, a page missing
  `#badgeNum`).
- **`test/question-modules.test.js`** — the wiring rather than the
  content: that each page loads exactly one question module, that the
  module sits under `assets/js/` where the tests can import it, that the
  page runs everything through one inline `type="module"` script whose
  imports Vite bundles, that `start()` is called with the config that
  script imports, and that importing a module has no side effects.
- **`test/bonus-pages.test.js`** — the bonus pages' fixed quizzes: answer
  keys, question types, and how each page wires up the bonus engine.
- **`test/sky-watch.test.js`** — the Sky Watch's sky math: the eight Moon
  phases in order, waxing lit on the right and waning on the left, and a
  year of months whose temperature and daylight follow the seasons.
- **`test/night-flight.test.js`** — the Night Flight's facts and questions:
  every generated question's answer key, which fact comes next (new facts
  first, a missed fact back later), that the Moon lines never mention the
  seasons, and that every spoken line has its audio and word timings.
- **`test/bake-sale-stand.test.js`** — the Bake Sale Stand's jobs: every
  generator run hundreds of times and its answer re-worked in whole cents,
  each answer once among the choices, exactly two right in a "pick two",
  no number copied from the study guide or the quiz; the day planner's mix
  and comebacks; tips, the shop's register tape, gift days (about one in
  three, never two in a row), every item drawn, and reading a broken save.
- **`test/spelling-hive.test.js`** — the Spelling Hive's word list and
  helpers: every definition and sentence can be shown without giving the
  spelling away, alternate spellings count, and the answer box tells
  keyboards not to autocorrect.
- **`test/rss-feed.test.js`** — the RSS feed: one item per catalog game,
  newest first, real dates, links to pages that exist, well-formed XML
  even with `&` or `<` in a title, and the homepage's links to it.

Both dependencies (`vite`, `jsdom`) are dev-only — **no library code
ships**; the deployed site is this repo's own HTML/CSS/JS, bundled. The
tests run against the sources directly, no build needed first, and
`test/dom.test.js` skips itself when jsdom is missing, so `node --test`
still works on a fresh clone with no install; you just get the other
suites (and the feed's XML-parsing checks skip too). CI installs it so the DOM half always runs, then builds, so a
change that breaks `vite build` fails before merge.

Layout and visual appearance still aren't covered — check those by hand in
a browser via `npm run dev`.

## Deployment

Hosted on Cloudflare (Workers with static assets), deployed automatically
on push to `main`. What gets deployed is **`dist/`, the output of
`npm run build`** — `wrangler.jsonc` points at it, and its `build.command`
makes wrangler run that build itself before `deploy`/`versions upload`, so
the deploy cannot see a stale or missing `dist/` no matter what invokes it.
The only prerequisite is installed dependencies, which Workers Builds'
automatic `npm clean-install` step already covers.

- `wrangler.jsonc` — deploy config (asset directory, clean-URL handling,
  and which paths run the Worker)
- `worker/index.js` — a small Worker that only the lesson videos
  (`/assets/*.mp4`) go through. Static Assets ignores `Range` requests, and
  Safari on iPhone and iPad won't play a `<video>` unless the server answers
  them with `206 Partial Content`, so the Worker slices the file itself.
  Everything else is served straight from Static Assets without running it.
  `test/range-worker.test.js` covers it and the routing.
- `public/` — files the build copies into `dist/` verbatim: `_headers`
  (Cache-Control rules Cloudflare applies per path) and the og:image,
  which needs a stable URL because social scrapers cache by URL
- `/feed.xml` — not in `public/`: the build writes it from the homepage
  catalog (see "RSS feed"), and `_headers` caches it for an hour

Everything under `/assets/` is cached for a year as `immutable`, which is
safe because Vite content-hashes every filename it emits there
(`game-engine-D41xyz.js`): changed bytes mean a changed URL, by
construction. The hashed URL lives in the HTML, which expires in 300s, so
visitors pick up an asset change within five minutes of a deploy. This
replaces the hand-bumped `?v=N` token every asset URL used to carry, the
CI script that policed it, and the fonts' filename-versioning exemption —
the preload `href` and the `url()` in `base.css` now match because the
bundler rewrites both from the same source file.

## Project structure

```
index.html                       Homepage — the game catalog (GAMES_DATA/
                                  SUBJECTS) and its own layout CSS live
                                  inline (fewer render-blocking requests);
                                  base.css stays linked since it's shared
vite.config.mjs                  Build config: every page is a Rollup input
                                  (discovered by scanning games/), plus the
                                  cleanUrls() dev/preview plugin and the
                                  rssFeed() plugin that writes feed.xml
public/                          Copied into dist/ verbatim by the build:
                                  _headers and the stable-URL og:image
  app/                           The home-screen app's manifest and icons
service-worker/                  The home-screen app's offline worker, built
                                  to /sw.js (see "Home-screen app")
scripts/
  subset-fonts.sh                Regenerates assets/fonts/ (run by hand, not
                                  a build step — see assets/fonts/LICENSE.md)
  rss-feed.mjs                   Builds /feed.xml from the homepage catalog;
                                  called by vite.config.mjs, not run by hand
  home-screen-app.mjs            Builds /sw.js and adds the app's tags to
                                  every page; called by vite.config.mjs
tools/video/                     The lesson-video pipeline (run by hand, not
                                  part of the build — see "Lesson videos")
tools/game-audio/                The Night Flight's voices and sound effects
                                  (run by hand, not part of the build)
tools/app-icon/                  The app icon's SVG and how to render the PNGs
test-support/
  load-game.js                   Imports a game page's own modules for tests,
                                  and bundles each page to a classic script
                                  for jsdom (which does not run module
                                  scripts). Outside test/ because `node --test`
                                  globs everything under it, and a helper is
                                  not a test
test/
  game-engine.test.js            Pure helpers
  generators.test.js             Property tests over every question generator
  dom.test.js                    Rendering + wiring, via jsdom (see "Testing")
  question-modules.test.js       How each page wires up its modules
  bonus-pages.test.js            The bonus pages' quizzes and wiring
  spelling-hive.test.js          The Spelling Hive's words and helpers
  sky-watch.test.js              The Sky Watch's Moon phases and year data
  night-flight.test.js           The Night Flight's questions and fact order
  bake-sale-stand.test.js        The Bake Sale Stand's jobs, planner and shop
  rss-feed.test.js               The RSS feed built from the catalog
assets/
  css/                           Each game page links ONE sheet — its subject
                                  sheet — and that sheet @imports the rest of
                                  its chain (subject -> game.css -> base.css),
                                  which is what fixes the cascade order in the
                                  bundled output
    base.css                     Shared tokens (colors, reset) + per-subject
                                  theme, and the @font-face blocks
    game.css                     Shared game shell (masthead, cards, summary,
                                  and the subject-neutral question types)
                                  used by every game page; imports base.css
    numeration.css               Math-only question styles (digit boxes,
                                  Number A/B cards, order tiles, </>/=)
    ela.css                      ELA-only question styles (reading passages,
                                  the retelling list, prefix/suffix display)
    word-problems.css            Word-problem styles shared by both word-
                                  problem pages (prompt lead, context table,
                                  equation line) plus the strip/bar-model
                                  diagrams the Missing Evidence Files draws
    ledger.css                   Ledger Files question styles (typed answer,
                                  chip groups, and the miniature strip
                                  diagrams that sit inside option buttons)
    social-studies.css           Social-studies-only question styles (the
                                  field-note box a question is asked about)
  fonts/                         Self-hosted woff2 + their licenses; see
                                  fonts/LICENSE.md
  video/                         The bonus pages' lesson videos (MP4 + poster),
                                  written by tools/video/make.sh install
  audio/night-flight/            The Night Flight's voice lines and sound
                                  effects, written by tools/game-audio/
  js/
    game-engine.js                Shared game engine (home/play/trail screens,
                                  click-wiring, and the three subject-neutral
                                  question types)
    question-kit.js               Helpers every pool-driven game needs: drawing
                                  items without replacement, and assembling an
                                  MCQ from a fixed pool or from authored options
    numeration-types.js           The math game's place-value question types
                                  and their digit renderers, registered via
                                  DetectiveGame.registerType
    numeration-questions.js       Numbers Division: generators + MODES
    word-problems-questions.js    Missing Evidence Files: multi-step word
                                  problems on the engine's built-in
                                  mcq-simple type, so no matching *-types.js
    ledger-types.js               The Ledger Files' two question types: an
                                  answer the kid types, and a statement
                                  completed from two groups of chips
    ledger-questions.js           Ledger Files: generators + MODES
    words-questions.js            Words Division: passages, pools, generators
                                  + MODES
    kitoto-questions.js           The Kitoto Files: the Module 1 Lessons 11-15
                                  skills, drilled on the folktale itself
    texas-questions.js            The Lone Star Files: Texas regions, and
                                  adapting vs modifying the environment. All
                                  six export the config start() takes; the
                                  page calls start()
games/
  math/numeration-detective-agency.html
  math/missing-evidence-files.html
  math/ledger-files.html
  ela/words-division.html
  ela/kitoto-files.html
  social-studies/lone-star-files.html
```

## Adding a new game

1. Drop the new game's HTML file into `games/<subject>/`.
2. Link ONE stylesheet — your subject's sheet (ELA has `ela.css` for
   reading passages, math has `numeration.css` for its place-value widgets,
   `word-problems.css` for word-problem furniture and strip diagrams, and
   `ledger.css` for typed answers and chip groups). Each subject sheet
   `@import`s `game.css`, which imports `base.css`, so that single link
   carries the whole chain in the right cascade order; a new subject sheet
   starts with `@import './game.css';`. Set
   `data-theme="math" | "ela" | "social-studies"` on the `<html>` tag to
   pick up that subject's accent color. The page also needs a
   `<div id="app">` for the engine to render into, and an element with
   `id="badgeNum"` for the closed-case counter. Copying an existing game
   page gets all of this right.
3. Put the game's content — its question generators and a `MODES` array
   (`{id, caseNo, title, icon, blurb, gen}` per case) — in its own module
   under `assets/js/`, not inline in the page. Two reasons: Vite bundles it
   into a content-hashed file served `immutable` for a year, where the
   page's HTML expires in 300s, and the content is the overwhelming
   majority of a game's bytes; and a module can be imported by the tests
   directly. These are plain ES modules: import what you use
   (`import DetectiveGame from './game-engine.js'`) and end with
   `export default MY_QUESTIONS;`.

   The module *exports* the config rather than starting the game, so that
   importing it has no side effects. The page then calls:

   ```js
   DetectiveGame.start({
     modes: MODES,
     homeIntro: '...',
     trailAllFilesWord: '...',
     questionsPerCase: 8,      // optional, defaults to 8
     onCaseStart: fn           // optional, fires when a case or the trail starts
   });
   ```

   `DetectiveGame` also exposes `randInt`, `choice`, `shuffle`, and `fmt`
   for generators to reuse.

   Each generator returns a question object whose `type` names a registered
   renderer. Three ship with the engine because they aren't tied to a
   subject: `mcq-simple`, `multiselect` and `true-false`. Anything else is
   registered by the page that needs it —

   ```js
   DetectiveGame.registerType('my-type', {
     build: function(q, ui){ return ui.options(q.options); },
     wire:  function(q, onAnswered, ui){ /* ... */ }
   });
   ```

   — before `start()` runs. `assets/js/numeration-types.js` is the worked
   example: it registers the four place-value widgets the math game uses, so
   an ELA or history game never loads renderers built for numbers.
   `assets/js/ledger-types.js` is the smaller one: the typed answer and the
   chip groups the Ledger Files needs, and nothing else loads them.

   If your cases draw from fixed item pools rather than generating fresh
   content each time, `import QUESTION_KIT from './question-kit.js'` in
   your module and build your pools with `QUESTION_KIT.drawers({...})`.
   That deals items without replacement; hand its `resetAll` to `onCaseStart`
   and keep `questionsPerCase` at or below your smallest pool, and a case
   cannot repeat an item at all. All three of the ELA and social studies games
   do this. `question-kit.js` also has `buildOptionsFromPool` (an MCQ over a
   fixed answer vocabulary) and `buildAuthoredOptions` (one correct label plus
   the distractors you wrote for it).

   One thing worth knowing before you shape a question: the no-repeat
   assertion in `test/generators.test.js` compares **prompts**. A case whose
   prompt never changes and varies only its options counts as repeating
   itself — rightly, since that is what a reader sees — so put the thing being
   asked about in the prompt.
4. Wire the page with one inline `type="module"` script: import the
   engine, any type module the game registers (a side-effect import), and
   the question config, then start the game. That single block is what
   Vite bundles into the page's hashed entry chunk — a `<script src>` tag
   or a classic inline script would ship un-bundled and break in
   production, and `test/question-modules.test.js` fails the page that
   tries.

   ```html
   <script type="module">
   import DetectiveGame from '../../assets/js/game-engine.js';
   import '../../assets/js/my-types.js';        // only if the game registers types
   import MY_QUESTIONS from '../../assets/js/my-questions.js';
   DetectiveGame.start(MY_QUESTIONS);
   </script>
   ```

5. Add one entry to the `GAMES_DATA` array inside `index.html`'s own
   `<script>` (near the top, above `render()`) — the homepage rebuilds
   itself from that array automatically. Its `dateAdded` also puts the game
   at the top of the RSS feed on the next deploy, which is what tells
   subscribers about it.

## RSS feed

`/feed.xml` is an RSS 2.0 feed with one item per game, newest first. Each
item has the game's title, page link, blurb, subject and `dateAdded`. It's
built from `GAMES_DATA` and `SUBJECTS` in `index.html` by
`scripts/rss-feed.mjs`. The `rssFeed()` plugin in `vite.config.mjs` writes it
into `dist/` at build time and serves it in `npm run dev`. There's no second
list to keep in sync, and the same catalog always builds a byte-identical
feed (its `lastBuildDate` is the newest game's date, not the build time).

The homepage links to it twice: a `<link rel="alternate">` in `<head>`, so
feed readers find it from the site address, and a visible link in the
footer. The feed can also drive email: newsletter services such as
Buttondown or Mailchimp can send subscribers an email whenever the feed gets
a new item.

## Lesson videos

The "Watch the lesson" videos are made with the pipeline in
[`tools/video/`](tools/video/README.md). Each video is a script, a voice per
character (ElevenLabs text-to-speech), and an SVG animation keyed to the
words as they're spoken. One command narrates, renders and encodes it:

```bash
tools/video/make.sh tools/video/videos/mochi-energy-lab           # -> build/mochi-energy-lab.mp4
tools/video/make.sh tools/video/videos/mochi-energy-lab install   # -> assets/video/
```

The narration is cached in the repo, so re-rendering an existing video,
for example after an animation tweak, needs no API key and costs nothing.
A new video needs a script, its voices, and its scenes;
[tools/video/README.md](tools/video/README.md) walks through setup and those
steps. The pipeline has its own dependencies (Playwright, numpy, ffmpeg),
kept out of the site's `package.json` so `npm ci` and CI stay browser-free.

## Home-screen app

On an iPad (or iPhone), the site installs as an app: open it in Safari,
tap **Share → Add to Home Screen**, and leave **Open as Web App** on. It
gets its own icon (*Detective HQ*), opens full-screen, and plays offline.

- **What's offline.** The first time the app opens, it saves every page,
  script, font, picture and sound (about 3 MB). Each lesson video is saved
  the first time it plays (they're 16-19 MB each, 86 MB in all), so a video
  she has never watched still needs the internet once.
- **Updates.** Deploys reach the app on their own. Each page the app opens
  checks `/sw.js`; when a deploy changed anything, the app saves the new
  version in the background and the next page she opens comes from it. The
  page on screen never reloads, so a game in progress is never cut off.
- **Saved progress is separate.** On iOS a home-screen app keeps its own
  storage, apart from Safari's: progress made in Safari (stars, the Bake
  Sale Stand's tips and shop) doesn't carry into the app, and the app's
  doesn't carry back.
- **The website is unchanged.** The worker is registered only when the
  page runs as the installed app (`display-mode: standalone`), so a visitor
  in a browser tab saves nothing and downloads nothing extra.

How it's built:

- `public/app/` holds the web app manifest and the icons (drawn in
  [`tools/app-icon/`](tools/app-icon/README.md)). They keep stable URLs,
  because the manifest names the icons and every page names the manifest.
- `homeScreenApp()` in `scripts/home-screen-app.mjs` adds the manifest link,
  the `apple-touch-icon` and the registration script to every page at build
  time, so a new game needs nothing for the app. It also builds
  `service-worker/index.js` into `/sw.js` with the build's file list written
  in: the pages under their clean URLs, the hashed assets, and the videos.
- `service-worker/offline.js` is the logic: one cache per version
  (`sda-files-<version>`; hashed assets carry over from the previous one,
  pages are fetched fresh) and one for videos (`sda-videos`). Offline,
  `/foo.html`, `/foo/` and `/foo` all find the saved `/foo`, the way
  Cloudflare's redirects would; an unknown page redirects home. Saved videos
  answer `Range` requests with `parseRange` from `worker/index.js`, for the
  same reason the Worker does: Safari won't play a video without them.
- `public/_headers` keeps `/sw.js` uncached, so the update check reaches the
  server.

`test/home-screen-app.test.js` runs the worker's logic against a fake cache
and network. To try the real thing locally, `npm run build && npx vite
preview`, then register it from the console, since a browser tab isn't the
installed app: `navigator.serviceWorker.register('/sw.js')`.

## License

MIT — see [LICENSE](LICENSE). This is a hobby project shared as-is, with no
warranty and no guarantee it's bug-free; use it at your own risk.
