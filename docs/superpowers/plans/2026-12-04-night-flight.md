# Nova's Night Flight Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A side-scrolling owl-flight study game where each landing teaches one guide fact and asks one question, eight legs per Moon cycle.

**Architecture:** One inline SVG scene driven by a requestAnimationFrame loop in `night-flight.js`; pure content (facts, question pools, generators, fact picker) in `night-flight-content.js` so the tests import it; one tuning module; pre-generated ElevenLabs audio emitted as small MP3s plus a generated JS module of texts, word timings and asset URLs.

**Tech Stack:** Plain ES modules, SVG, Web Audio, Vite build, `node --test` (+ jsdom), Python 3 + ffmpeg for audio generation.

**Spec:** `docs/superpowers/specs/2026-12-04-night-flight-design.md`

## Global Constraints

- Facts only from the teacher's guide; Moon makes no light and reflects sunlight; right side grows, left shrinks; cycle about 29–30 days; no tie between lunar cycle and seasons. Every Moon drawn with `moonSVG`.
- No new runtime dependencies. Sky Watch behavior unchanged (only a link added).
- Every module under `assets/js/` imports with no side effects (test-support/load-game.js imports them all with no DOM).
- localStorage key `night-flight-v1`.
- Works muted; visible mute toggle; no sound before first tap/key; every spoken line shown as text.
- prefers-reduced-motion respected; pause on hidden tab; stops keyboard + screen-reader friendly; "Land now" always available.
- API key never written to the repo, client code, or any printed output; audio scripts run via `fish -c`.
- Don't commit, push, open a PR or deploy unless asked (user instruction; commit steps omitted).

## Review Focus

1. A tap/hold that starts on a HUD button (mute, Land now, pause) must not also flap Nova — expect the button action only.
2. Reload in the middle of a stop must resume at that leg's start, not lose the run or double-count the stop.
3. Audio requested while muted or before the first gesture must stay silent and never throw (AudioContext suspended / fetch failure).
4. Phone portrait (375×667): HUD, Moon name and Land now all visible without overlap; stop dialog scrolls if taller than the screen.
5. A generated question must never offer the right answer twice or offer two right answers (e.g. "what comes after" when New↔Full mirrors).

Tests for 5 live in Task 1; 1–4 are checked by hand in Task 6 (layout and gestures are outside the suite, per README).

---

### Task 1: Tuning, content, generators and fact picker

**Files:**
- Create: `assets/js/night-flight-tuning.js`, `assets/js/night-flight-content.js`
- Test: `test/night-flight.test.js`

**Interfaces:**
- Consumes: `sky-math.js` (`PHASES, PHASE_DAY, MONTHS, SEASONS, moonSVG, describeMoon`), `sky-watch-art.js` drawings, `SKY_WATCH.questions` from `sky-watch-content.js`, `VOICE` from `night-flight-voice.js` (Task 2; until then a stub file exporting `VOICE = {}` and `SFX = {}`).
- Produces:
  - `TUNING` (default export of tuning): `legs: 8, legSeconds: 60, bumpCost: 8, starValue: 1, goldStarValue: 5, bonusValue: 10, lift, gravity, maxRise, maxSink, scrollSpeed, starEvery, cloudEvery, cloudRamp, reducedMotionSpeed: 0.65`.
  - `FACTS: Fact[]`, `Fact = { id, topic: 'seasons'|'moon', title, gus: lineId, nova: lineId, pic(): svgString, picLabel, pool: (string|Generator)[] }` — 20 facts per the spec table, in the table's order.
  - `TEACH_ORDER: string[]` — fact ids alternating seasons/moon.
  - `GEN` — `{ namePhase, nextPhase, prevPhase, waxWane, sideLit, seasonNext, seasonNow, daysNext }`, each `(rng) => Question`, plus fixed-phase variants used by specific facts.
  - `Question = { qid, type: 'mc'|'multi'|'sort', q, fig?, scene?, opts?, answer?, answers?, labels?, items?, hint, explain }` (same shape as Sky Watch's).
  - `questionFor(fact, rng, lastQid) -> Question` (never returns `lastQid` when the pool has another).
  - `pickFact(progress, runLog) -> factId`; `progress = { missed: string[], lastSeen: {[id]: number}, tick: number }`, `runLog = [{ id, ok }]` (ok = right on first try).
  - `recordStop(progress, id, ok) -> progress` (returns new object; adds/removes `missed`, bumps `tick`, sets `lastSeen[id]`).
  - `newProgress()`.

- [ ] **Step 1: Write failing tests** in `test/night-flight.test.js`:
  - `generated questions: the key is right` — 2,000 draws of each GEN: `mc` has `opts` unique, `answer` in range, exactly one option equal to the true value computed independently from `PHASES`/`MONTHS` (next of i is `(i+1)%8`, before is `(i+7)%8`; waxing iff `PHASES[i].waxing === true`, never asked for i∈{0,4}; side lit: right for 1–3, left for 5–7, whole for 4, none for 0; season tables strictly monotonic, never include Jan (0) or Jul (6), next season = season after the months' season).
  - `every fact has a question pool that resolves` — each reused id exists in `SKY_WATCH.questions`, is type mc/multi/sort, and not s4/s7/m5/w1; each fact's pool non-empty; every `fig`/`scene` moon comes from `moonSVG` (contains `class="moon"`).
  - `facts cover the guide and keep the science straight` — 20 facts; moon facts' text (gus/nova lines from VOICE once present) contains no season word; no nova line says the Moon makes/gives off its own light.
  - `pickFact: new facts first, in teaching order` — fresh progress, 8 stops all ok → ids equal `TEACH_ORDER.slice(0, 8)`.
  - `pickFact: a missed fact returns two or more stops later, once` — miss stop 1; it appears again at stop ≥3 within the run, and not at stop 2; never a third time.
  - `pickFact: misses from last run come first next run`; `pickFact: falls back to longest-ago seen` after all 20 seen; `no fact repeats in a run except a missed return`.
  - `questionFor never repeats the last question of a fact with a pool > 1`.
- [ ] **Step 2: Run** `node --test test/night-flight.test.js` → FAIL (module missing).
- [ ] **Step 3: Implement** tuning and content per the Interfaces. Picker rules in order: (1) `runLog` entry with `ok:false`, index ≤ `runLog.length - 2`, id appearing once in runLog; (2) `progress.missed` not in runLog, oldest-missed first; (3) `TEACH_ORDER` id with no `lastSeen` not in runLog; (4) id not in runLog with smallest `lastSeen`. Distractors for phase questions: the mirror phase `(8-i)%8` when different, then neighbours.
- [ ] **Step 4: Run** `node --test test/night-flight.test.js` → PASS.

### Task 2: Audio generation

**Files:**
- Create: `tools/game-audio/night-flight/lines.py` (LINES `(id, speaker, text)`, SFX `(id, prompt, seconds)`), `tools/game-audio/night-flight/gen.py`, `tools/game-audio/night-flight/timing/*.json` (committed word timings), `assets/audio/night-flight/*.mp3`, `assets/js/night-flight-voice.js` (generated), `tools/game-audio/README.md`
- Test: `test/night-flight.test.js` (add)

**Interfaces:**
- Consumes: `tts()` and `words_from_alignment()` from `tools/video/pipeline/gen_audio.py`; `VOICES` from `tools/video/videos/sky-watch/lines.py`.
- Produces: `night-flight-voice.js` exporting `VOICE = { [id]: { who: 'nova'|'gus', text, words: [[word, start, end]], url } }` and `SFX = { star, gold, bump, land, refill, takeoff, cheer: url }`; URLs written as literal `new URL('../audio/night-flight/<id>.mp3', import.meta.url).href` so Vite hashes them.
  - Line ids: fact lines `g_<fact>` / `n_<fact>`; barks `n_takeoff1..3`, `n_land1..2`, `n_right1..4`, `n_bonus1..2`, `n_tryagain1..3`, `n_explain1..2`, `n_celebrate`, `g_celebrate`, `n_welcome`.
- [ ] **Step 1: Add failing test** `every spoken line has its file, text and timings`: each VOICE entry's file exists under `assets/audio/night-flight/`, `words.map(w=>w[0]).join(' ')` equals `text` with whitespace normalised, timings non-decreasing; every fact's `gus`/`nova` id is in VOICE; every SFX file exists; total size of `assets/audio/night-flight/` < 2.5 MB.
- [ ] **Step 2: Implement gen.py**: for each line, skip if output mp3 and timing json exist; else `tts()` into a temp dir, ffmpeg `-ac 1 -ar 22050 -b:a 32k` with `loudnorm=I=-16`, write timing json from `words_from_alignment`. SFX via `POST /v1/sound-generation` `{text, duration_seconds, prompt_influence: 0.5}`, then trim leading silence + same encode. Finally write `night-flight-voice.js` (display text = text with `[tags]` stripped).
- [ ] **Step 3: Run** `fish -c 'python3 tools/game-audio/night-flight/gen.py'` → files written; key never echoed.
- [ ] **Step 4: Run** `node --test test/night-flight.test.js` → PASS.

### Task 3: Art

**Files:** Create `assets/js/night-flight-art.js`

**Interfaces:** Produces `flyingOwlSVG(mood, flap)` (`<g>` markup, same palette vars as `owlSVG`), `cloudSVG()`, `starSVG(gold)`, `perchSVG()`, `skylineSVG(w, h)` (hills + trees silhouette), all returning strings, no side effects. Covered by the existing "importing has no side effects" checks plus a test that each returns a string containing no `undefined`/`NaN`.

- [ ] Step 1: add that test; Step 2: implement; Step 3: `node --test test/night-flight.test.js` → PASS.

### Task 4: Page, styles and engine

**Files:**
- Create: `games/science/night-flight.html`, `assets/css/night-flight.css`, `assets/js/night-flight.js`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: `NightFlight.start()` (default export `{ start }`), called from the page's one inline module script. Saved state `{ v: 1, best, runs, muted, progress, run: null | { leg, score, firsts, log } }`.

Behavior to build (from the spec): start screen (best score, how to play, Start/Continue); flight loop with hold-to-rise (Space/↑/pointer on the stage; pointerdown on HUD buttons stops propagation), stars, clouds (bump = moonlight −`bumpCost`, Nova wobble, no crash), moonlight bar, Moon with phase name, 8-phase tracker, score, Land now, Pause (P/Esc), mute; visibilitychange pauses; landing glide to perch; stop dialog (`role="dialog" aria-modal="true"`, focus to heading) with fact card (picture, Gus then Nova bubbles, word highlight from `VOICE.words` while playing, Listen again) then question (mc/multi/sort renderer reusing `bonus.css` `.opt/.pick/.srow/.sbtn` classes), hint on first miss, explanation on second, first-try bonus; refill animation, Moon advances (fade under reduced motion), take off; after leg 8 the Moon returns to New → celebration (confetti unless reduced motion, both characters' lines, score, first-try count, best, Fly again / Back to Sky Watch). Audio via one lazily created AudioContext after first gesture; buffers fetched on demand and cached; all calls no-op when muted or on error. Reduced motion: speed × `reducedMotionSpeed`, no parallax/shake/confetti. World viewBox height 450, width = 450 × clamp(aspect, 1, 1.9).

- [ ] Step 1: build page + CSS + engine.
- [ ] Step 2: `npm run dev` preview: console clean, a leg plays, a stop opens.

### Task 5: Wiring

**Files:**
- Modify: `index.html` (GAMES_DATA entry `night-flight`, science, 🦉, dateAdded `2026-12-04`, cta `Take off →`), `games/science/sky-watch.html` (a link box after the "Start the quiz" button: `../science/night-flight`), `test/bonus-pages.test.js` (BONUS entry `nightFlight` with `engine: 'assets/js/night-flight.js'`, content `assets/js/night-flight-content.js`), `README.md` (Science Division blurb, test list, structure).
- [ ] Step 1: edit; Step 2: `node --test` → all pass; `npm run build` → succeeds, `dist/assets/` has hashed mp3s.

### Task 6: Play-through verification

- [ ] Full run in the browser preview: 8 stops, one deliberate wrong answer (hint then explanation), a cloud bump, muted play, reduced motion (`resize_window`/emulation or forced media), phone viewport 375×812, Review Focus items 1–4, `read_console_messages` clean; screenshot to the user.
