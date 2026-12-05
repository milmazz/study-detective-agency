# Nova's Night Flight: design

A study game for my kid's 4th-grade science test on *Patterns in the Natural
World* (seasons and Moon phases), Tuesday, December 15, 2026. It's a trial of a
new format: the game is what draws her in, and the questions are the toll.
Nova's Sky Watch stays her main study page for the test; Night Flight is extra
practice. Draft 2026-12-04, waiting for approval.

## Why

She loves games where you play for fun and now and then answer a question to
recharge. Fun matters as much as correct science: the mascots react, wins get
celebrated, progress is visible, and wrong answers get gentle help, never a
penalty.

## Goals

- A side-scrolling flight. The player steers Nova through the night sky, collects
  stars and dodges clouds. One button: hold to rise, let go to glide. It works
  with the keyboard (Space or ↑), the mouse and touch.
- **Moonlight** is Nova's energy. It drains over time, so a leg lasts about a
  minute however well she flies. Bumping a cloud costs a little moonlight.
  Nova never crashes and the game never ends early.
- When the moonlight runs out, Nova lands on a perch. Each stop has two parts,
  and neither has a timer:
  1. **A fact card:** one fact from the guide, with a picture. Gus says the
     classic mix-up, then Nova teaches the fact.
  2. **One question** about that fact.
- A right answer refills the moonlight and moves the Moon in the sky to its
  next phase. A right answer on the first try also earns a bonus. After a
  wrong answer she sees the hint and tries again; after a second wrong answer
  she sees the explanation. Either way, she takes off again.
- **One run is eight legs**, one for each Moon phase in order, starting with
  the New Moon. It ends with a celebration when the Moon is back to New, after
  about 15 minutes. A tracker of the eight phases fills up as she goes, and the
  current phase's name shows next to the Moon.
- About 20 fact cards cover the whole guide, seasons included.
- New facts come first. A fact she missed comes back at a later stop, and gets
  priority in her next run. Progress and her best score are saved in
  localStorage under their own key, `night-flight-v1`.
- Nova and Gus speak with the same ElevenLabs voices as in the lesson video.
  Each fact card's words light up as they're read. Stars, cloud bumps,
  landings, refills and the celebration have sound effects.

## Non-goals

- A seasons flight, or accounts.
- Any change to how Sky Watch works. Its only change is a link to this game.
- New runtime dependencies.

## Anti-goals (failure even if it works)

- Being punished for a mistake: no game over, no lost progress, no timer
  during a stop.
- Bad science: the Moon making its own light, phases caused by Earth's shadow,
  seasons caused by distance from the Sun (that one appears only as Gus's
  mix-up, corrected right away), the left and right sides mixed up, or the
  Moon's cycle tied to the seasons. The backdrop shows the Moon, but no card or
  question links the lunar cycle to a season. Every Moon is drawn with
  `moonSVG`.
- Flying getting in the way of learning: a **Land now** button is always there.
- Anything taken from an existing game: names, characters, art or levels.

## Constraints

- Facts come only from the teacher's guide. The Moon makes no light of its own
  and reflects sunlight. The right side grows and the left side shrinks. One
  cycle takes about 29–30 days.
- It works fully muted, with a visible mute button, no sound before her first
  tap or key press, and every spoken line also shown as text.
- It respects `prefers-reduced-motion` and pauses when the tab is hidden. The
  stops work with the keyboard and a screen reader. It's playable on a phone.
- The API key never goes into the repo, the page's code or any output. Audio is
  generated ahead of time, and the small files are saved in the repo.

## Approaches

- **A. Its own small game engine, drawn as one inline SVG (chosen).** The
  scene is one `<svg>`. Each frame moves a few dozen groups (Nova, stars,
  clouds, perch, Moon). That reuses `owlSVG`, `gusSVG` and `moonSVG` as they
  are, so the CSS colors and dark mode still work, and it stays sharp at any
  size. The stops are real HTML dialogs. This matches the precedent of the
  Spelling Hive, which also runs its own engine.
- **B. A canvas game.** It's faster with hundreds of sprites, but this game
  has about 30. The SVG characters would have to be turned into images, which
  loses the CSS colors, and the HUD would need a separate accessible copy.
  More work for no gain.
- **C. Run the stops on `bonus-quiz.js`.** That engine is built around a page
  with a numbered quiz, and it saves under Sky Watch's key. Changing it puts
  Sky Watch at risk. Instead, the stop gets its own small renderer that reuses
  `bonus.css`'s option styles, so it looks the same.

## How it's built

Files follow the bonus-page pattern:

- `games/science/night-flight.html`, which has one inline module script.
- `assets/css/night-flight.css`, which `@import`s `bonus.css` and reuses the
  Sky Watch colors. The sky is always night, in light and dark mode alike.
- `assets/js/night-flight-tuning.js`: **every tuning number in one place**:
  leg length (moonlight drain), bump cost, the values of stars and the bonus,
  rise and glide speeds, how often clouds and stars appear, and the
  reduced-motion speed factor.
- `assets/js/night-flight-content.js`: the fact cards, the question pools, the
  question generators and the logic that picks each stop's fact. It's pure,
  with no side effects, so the tests can import it.
- `assets/js/night-flight.js`: the game loop, input, HUD, stops, celebration,
  audio and saving.
- `assets/js/night-flight-art.js`: the new drawings (perch tree, cloud, star,
  Nova flying), in the style of `sky-watch-art.js`.
- `assets/audio/night-flight/`: the voice lines and sound effects.
- `assets/js/night-flight-voice.js`: each line's text and word timings,
  written by the audio script.
- `tools/game-audio/night-flight/`: the script that generates the audio. It's
  run by hand and isn't part of the build.

It's wired the same way as Sky Watch: Vite already finds every page under
`games/`; there's a `GAMES_DATA` card on the homepage (which also puts it in
the RSS feed); an entry in `test/bonus-pages.test.js` with its own engine, as
the Spelling Hive has; a new `test/night-flight.test.js`; and a link on the Sky
Watch page.

### Fact cards (about 20)

| # | Fact (Nova) | Gus's mix-up | Questions from |
|---|---|---|---|
| 1 | Earth is tilted on its axis | Earth stands up straight | s2 |
| 2 | Orbiting Sun + tilt: different parts get different sunlight | Summer = closer to the Sun | s1, s3 |
| 3 | Spring: warmer, days longer | Spring days get shorter | s5, new table |
| 4 | Summer: hottest, longest days | Summer has the longest nights | new |
| 5 | Summer: Sun appears highest | The Sun is the same height all year | new |
| 6 | Fall: cooler, days shorter | Fall gets warmer | new table |
| 7 | Winter: coldest, shortest days | Winter has the longest days | new |
| 8 | Winter: Sun appears lowest | Winter Sun is right over my burrow | s6 |
| 9 | Predict from a temperature trend | Numbers going up = colder | s8, s10, new table/graph |
| 10 | When days get longer or shorter | Days get longer in fall | s9, s11, new graph |
| 11 | The Moon makes no light; it reflects sunlight | It's nature's night-light | m1 |
| 12 | The same side always faces Earth | We see all sides of the Moon | m2 |
| 13 | As it orbits, we see different parts of its lit side | Earth's shadow makes phases | m3 |
| 14 | The cycle repeats about every 29–30 days | It takes a whole year | m8 |
| 15 | Waxing = growing, the right side grows | Waxing means shrinking | m9, new |
| 16 | Waning = shrinking, lit on the left | A waning moon is lit on the right | new |
| 17 | Crescent, quarter, gibbous: how much is lit | Gibbous is a skinny sliver | m4, new |
| 18 | First quarter: right half; last quarter: left half | Mixes up the two quarters | new |
| 19 | Full always follows waxing gibbous | Next comes a new moon | m6, new |
| 20 | New always follows waning crescent | Next comes a full moon | m7, new |

"sN/mN" are existing Sky Watch questions, reused by id. The stops use only the
quick types: multiple choice, pick-two, and short sorts. The order and written
questions (s4, s7, m5, w1) are left out. "New" means questions generated from
`sky-math.js`: name the phase shown, what comes next or before, waxing or
waning, which side is lit, and which season comes next or which season it is
now from a small table or graph of `MONTHS`. Following Sky Watch's predictor
rule, the tables leave out July and January. A few facts (4, 5, 7) need two or
three short new hand-written questions, because neither source covers them.

### Choosing each stop's fact

At each stop, take the first rule that gives a fact:

1. A fact missed earlier in this run, at least two stops later.
2. A fact missed in an earlier run.
3. A fact she hasn't seen yet, in a fixed teaching order that alternates
   seasons and Moon.
4. The fact she saw longest ago.

No fact repeats in a run, except a missed fact coming back. A fact that keeps
being missed stays on the missed list until she gets it right. Within a fact,
the question changes from the last time she saw that fact.

### Audio

- The generation script reuses `tools/video/pipeline/gen_audio.py`'s
  `tts()` and `words_from_alignment()`, and the Nova and Gus voice ids from
  `tools/video/videos/sky-watch/lines.py`.
- About 60 lines: two per fact card (Gus, then Nova), plus short lines for
  takeoff, landing, right answers, gentle try-agains, the first-try bonus and
  the celebration.
- The text-to-speech call that includes timestamps already returns the timing
  of every character. That gives the word highlighting without separate
  forced-alignment calls.
- About six sound effects come from ElevenLabs sound generation: star, cloud
  bump, landing, refill, takeoff and celebration.
- Files are saved as mono MP3 at about 32 kbps, with even loudness, about
  1.5 MB in total. A file loads only when it's needed, after the first tap.
- Playback uses Web Audio (fetch and decode). That needs none of the range
  requests that iPad `<video>` needed, and it lets sound effects overlap.
- Mute is saved, and muting stops any line in the middle.

### Feel

- The Sky Watch cheers and gentle "not quite" lines are reused.
- Nova's face reacts: happy on a right answer, thinking on a wrong one.
- A first-try right answer gets a confetti burst and a "+bonus" pop.
- With reduced motion, the scroll is slower, and there's no parallax, screen
  shake or confetti burst. The Moon changes phase with a fade.
- There's a pause button (P or Esc). The game also pauses when the tab is
  hidden.
- During a stop, focus moves into the dialog and the text is announced.
  "Moonlight low", landing and phase changes are announced through a polite
  live region.

## Calls I made (please check)

1. **After the explanation, the Moon still moves on and the moonlight still
   refills.** So a run is always exactly eight legs, and a wrong answer only
   costs the bonus. The missed fact comes back later.
2. **If she reloads during a run, it picks up at the start of that leg.** Her
   score and phase are kept.
3. **New hand-written questions for facts 4, 5 and 7**, because neither the
   Sky Watch questions nor the generators cover them.
4. **Sound effects from ElevenLabs** rather than generated in code. The player
   hears them often, so you may want to listen to them once while you review.

## Done means

- The page is wired like Sky Watch and linked from it.
- The tests cover the generated questions' answer keys and the fact picker,
  and the full `node --test` suite passes.
- A whole run played in the browser preview, including a wrong answer, a cloud
  bump, muted play, reduced motion and a phone-sized screen, with a clean
  console and a screenshot.

## Left to the builder

The exact wording, colors, the shape of the flight path, spawn patterns,
animations, and the wording of each spoken line (it has to stay within the
guide).
