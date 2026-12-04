# Nova's Sky Watch: design

A bonus study page, with a narrated lesson video, for my kid's 4th-grade
science test on *Patterns in the Natural World* on Tuesday, December 15,
2026. Approved 2026-12-04.

## Why

The teacher's unit study guide (three pages) covers two patterns she has
to collect, analyze and predict: the seasons (temperature, daylight, how
high the Sun gets) and the Moon's appearance (the eight phases, in order).
She engages far more when things are fun, so fun is a requirement on par
with correctness.

## Goals

- Cover everything on the study guide, and nothing the test won't ask:
  - **Why seasons happen:** Earth is tilted on its axis; as it orbits the
    Sun, different parts get different amounts of sunlight.
  - **Seasonal patterns:** spring warmer and days longer; summer hottest,
    longest days, Sun highest; fall cooler and days shorter; winter
    coldest, shortest days, Sun lowest.
  - **Predicting:** the next season from a temperature trend; when days
    get longer or shorter; the next season from a data table or graph.
  - **The Moon:** it makes no light of its own and reflects sunlight; the
    same side always faces Earth; as it orbits we see different parts of
    its lit side; that repeating sequence is the lunar cycle.
  - **The eight phases in order**, labeled accurately: new, waxing
    crescent, first quarter, waxing gibbous, full, waning gibbous, last
    (third) quarter, waning crescent. Waxing = growing, waning =
    shrinking.
  - **Moon patterns:** the cycle repeats about every 29–30 days; the right
    side grows and the left side shrinks (Northern Hemisphere view); full
    always follows waxing gibbous; new always follows waning crescent.
- Make it a game: mascots, things to drag and tap, celebrations, stars.

## Non-goals

- Anything off the guide: eclipses, tides, the Southern Hemisphere view,
  equinox/solstice vocabulary beyond "around June 21 / December 21".
- A detective case file. This is a bonus page on `bonus-quiz.js`, like
  Mochi's Energy Lab.

## Anti-goals

- Teaching the distance misconception by accident. Seasons are never
  explained by Earth being closer to or farther from the Sun; that idea
  appears only as Gus's mistake, corrected on the spot.
- Phases explained as Earth's shadow. Same treatment.
- A moon drawing that contradicts the guide: waxing is lit on the right,
  waning on the left, everywhere (page, quiz, video).

## Approach

Follow the existing bonus-page pattern exactly (chosen in conversation;
nothing else fits the site): `games/science/sky-watch.html`, content in
`assets/js/sky-watch-content.js`, its own sheet `assets/css/sky-watch.css`
importing `bonus.css`, a card in `GAMES_DATA`, and the page added to
`test/bonus-pages.test.js`. The video is made with `tools/video/` as
`tools/video/videos/sky-watch/`.

## Cast

- **Nova**, an owl astronomer with a telescope (narrator, page mascot).
- **Gus**, a groundhog who predicts seasons for a living and gets them
  wrong. His mix-ups are the classic wrong answers: seasons come from
  distance to the Sun, the Moon makes its own light, Earth's shadow makes
  the phases, waxing means shrinking, mixing up left and right.

## Page

- Hero: Nova, plus a moon you can tap through its phases.
- **Watch the lesson** (about 5 minutes) with chapter jump links.
- **Year Wheel:** a month slider. Earth tilts at its spot on the orbit; a
  thermometer, a day/night bar (hours of daylight) and the Sun's height
  over a little house all change together. Season name and trend arrows.
- **Season sorter:** clue cards to sort into spring/summer/fall/winter.
- **What comes next?** Data tables and a bar graph of a made-up backyard
  weather journal; predict the next season from the trend.
- **Moon Lab:** top-down Sun–Earth–Moon (Sun on the right, as on the
  guide's diagram). "Next night" moves the Moon; beside it, what the Moon
  looks like from Earth and its phase name. A quiz-yourself mode hides the
  name.
- **Phase parade:** tap the eight phases in order (the existing
  `data-orderer` widget, with drawn moons).
- **Words to know:** flip cards.
- **Quiz:** about 18 hand-written questions over five tags (why seasons,
  season patterns, predicting, the Moon's light, moon phases), including
  labeling drawn phases, reading a table and a graph, ordering, and one
  written answer.

## Data

The weather journal is invented but realistic for central Texas (about
30°N): average highs from the low 60s °F in winter to the upper 90s in
summer; daylight from about 10¼ hours in December to about 14 hours in
June. Summer months hold both the hottest temperatures and the longest
days, so no table contradicts the guide.

## Left to the builder

Exact copy, colors, animation details, voice choice, question wording.
