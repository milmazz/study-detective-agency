/*
  Content for games/science/sky-watch.html (bonus page, night-sky theme).
  Source: the Patterns in the Natural World unit study guide: seasons
  (temperature, daylight, the Sun's height, predicting the next season from a
  table or graph) and the Moon (reflected light, the same side facing Earth,
  the eight phases in order, waxing and waning, the 29-30 day cycle).
  Questions are hand-written and fixed (no generators); answer keys are
  checked by test/bonus-pages.test.js, and the sky math they draw from by
  test/sky-watch.test.js.
*/
import { PHASES, PHASE_DAY, CYCLE, MONTHS, SEASONS, phaseIndex, litFraction, moonSVG, describeMoon, hoursText } from './sky-math.js';
import { owlSVG, gusSVG, orbitSVG, thermoSVG, daylightSVG, sunHeightSVG, moonLabSVG, journalGraph, tiltFig } from './sky-watch-art.js';

export { owlSVG };

/* A row of moon drawings with a text alternative for the whole figure. */
const moonRow = (days, label) => `<div role="img" aria-label="${label}" class="moonrow">${days.map((d) => moonSVG(d, { size: 74 })).join('')}</div>`;
const moonIcon = (i) => `<span class="micon">${moonSVG(PHASE_DAY[i], { size: 30 })}</span>`;

/* A small data table for a question's scene (a real table, so it reads as one). */
function journalTable(months, cols, mystery){
  const head = { temp: 'Average high', daylight: 'Hours of daylight', sun: 'Noon Sun height' };
  const cell = { temp: (m) => `${m.temp}°F`, daylight: (m) => `${m.daylight} hours`, sun: (m) => `${m.sun}°` };
  return `<table class="dtable"><caption>Nova’s weather journal</caption><thead><tr><th scope="col">Month</th>${cols.map((c) => `<th scope="col">${head[c]}</th>`).join('')}</tr></thead>
    <tbody>${months.map((i, k) => `<tr><th scope="row">${mystery ? `Month ${k + 1}` : MONTHS[i].name}</th>${cols.map((c) => `<td>${cell[c](MONTHS[i])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

const SKY_WATCH = {
  key: 'sky-watch-v1',
  mascot: owlSVG,
  confetti: ['#3F55D9', '#FFC531', '#FF8FB1', '#4FCB9F', '#8FD3FF'],
  confettiEmoji: '⭐',
  cheers: ['Hoo-ray!', 'Owl-standing!', 'Out of this world!', 'You’re a star!', 'Over the moon!', 'Hoot hoot, nailed it!'],
  oops: ['Hmm, not quite.', 'Close, but not yet.', 'Nova thinks you can fix this.', 'Almost!'],
  report: {
    start: 'Ready when you are. Nova has the telescope set up.',
    great: 'You’re a sky-watching superstar! You really know your patterns.',
    good: 'Great work! Review the topics marked below and you’ll be shining.',
    keep: 'Good start! Go back to the Learn page for the topics below, then try again.',
  },
  tags: {
    why: { name: 'Why seasons happen', link: 'why' },
    seasons: { name: 'Season patterns', link: 'wheel' },
    predict: { name: 'Predicting from data', link: 'predict' },
    light: { name: 'The Moon’s light', link: 'moonlab' },
    phases: { name: 'Moon phases', link: 'parade' },
  },
  sorters: {
    clues: {
      labels: ['🌷 Spring', '☀️ Summer', '🍂 Fall', '❄️ Winter'],
      items: [
        { e: '🥵', t: 'The hottest temperatures of the year', a: 1, why: 'Summer has the hottest temperatures.' },
        { e: '🌙', t: 'The shortest days and the longest nights', a: 3, why: 'Winter has the shortest daylight hours.' },
        { e: '🌡️', t: 'Temperatures are getting warmer each week', a: 0, why: 'In spring, temperatures get warmer.' },
        { e: '🌆', t: 'Days are getting shorter each week', a: 2, why: 'In fall, days get shorter.' },
        { e: '☀️', t: 'The noon Sun is the highest in the sky', a: 1, why: 'The Sun appears highest in the sky in summer.' },
        { e: '🧣', t: 'The coldest temperatures of the year', a: 3, why: 'Winter has the coldest temperatures.' },
        { e: '🌅', t: 'Days are getting longer each week', a: 0, why: 'In spring, days get longer.' },
        { e: '🧥', t: 'Temperatures are getting cooler each week', a: 2, why: 'In fall, temperatures get cooler.' },
        { e: '🌄', t: 'The noon Sun is the lowest in the sky', a: 3, why: 'The Sun appears lowest in the sky in winter.' },
      ],
    },
  },
  orderers: {
    phases: {
      items: PHASES.map((p, i) => `${moonIcon(i)}${p.name}`),
      hint: 'Start with the dark New Moon. The lit part grows on the right until it’s full, then shrinks.',
      done: 'That’s the whole lunar cycle! After the waning crescent comes a new moon, and it starts all over again.',
    },
  },
  questions: [
    /* ---------- why seasons happen ---------- */
    { id: 's1', tag: 'why', type: 'mc',
      q: 'Why does Earth have seasons?',
      opts: ['Earth gets closer to the Sun in summer and farther away in winter.', 'Earth is tilted on its axis, so as it orbits the Sun, different parts of Earth get different amounts of sunlight.', 'The Sun gets hotter in summer and cooler in winter.', 'The Moon blocks some of the sunlight in winter.'],
      answer: 1, hint: 'Remember Gus’s mix-up. It’s not about distance. What about Earth is leaning?',
      explain: '<ol><li>Earth is <b>tilted on its axis</b>.</li><li>As Earth <b>orbits</b> the Sun, the tilt makes different parts of Earth get <b>more or less sunlight</b>.</li><li>More sunlight means warmer weather and longer days. That’s summer!</li></ol><p>It’s <b>not</b> because Earth gets closer to the Sun.</p>' },
    { id: 's2', tag: 'why', type: 'multi',
      q: 'Which TWO facts explain why we have seasons?',
      opts: ['Earth is tilted on its axis.', 'Earth orbits (travels around) the Sun.', 'The Moon reflects sunlight.', 'Earth stops spinning in the winter.', 'The Sun moves closer to Earth in summer.'],
      answers: [0, 1], hint: 'You need the tilt and the trip around the Sun.',
      explain: '<p>Seasons happen because Earth is <b>tilted</b> and it <b>orbits the Sun</b>. As it travels, the tilt makes different parts of Earth lean toward or away from the Sun, so they get different amounts of sunlight.</p>' },
    { id: 's3', tag: 'why', type: 'mc',
      q: 'In this picture, the top half of Earth, where Texas is, is tilted <b>toward</b> the Sun. What season is it in Texas?',
      fig: tiltFig(true),
      opts: ['Winter', 'Spring', 'Summer', 'Fall'],
      answer: 2, hint: 'Leaning toward the Sun means more sunlight. Which season gets the most?',
      explain: '<ol><li>When our half of Earth tilts <b>toward</b> the Sun, we get the <b>most sunlight</b>.</li><li>The Sun climbs high, days are long, and it’s hot.</li><li>That’s <b>summer</b>. When we tilt away, it’s winter.</li></ol>' },

    /* ---------- season patterns ---------- */
    { id: 's4', tag: 'seasons', type: 'sort',
      q: 'Which season does each clue describe?',
      labels: ['Spring', 'Summer', 'Fall', 'Winter'],
      items: [
        { t: 'Hottest temperatures and the longest days', a: 1 },
        { t: 'Coldest temperatures and the shortest days', a: 3 },
        { t: 'Temperatures getting warmer, days getting longer', a: 0 },
        { t: 'Temperatures getting cooler, days getting shorter', a: 2 },
        { t: 'The Sun appears highest in the sky', a: 1 },
        { t: 'The Sun appears lowest in the sky', a: 3 },
      ],
      hint: 'Summer and winter are the extremes. Spring and fall are on their way somewhere.',
      explain: '<ul><li><b>Summer:</b> hottest, longest days, Sun highest.</li><li><b>Winter:</b> coldest, shortest days, Sun lowest.</li><li><b>Spring:</b> getting warmer and longer.</li><li><b>Fall:</b> getting cooler and shorter.</li></ul>' },
    { id: 's5', tag: 'seasons', type: 'multi',
      q: 'Which TWO things happen in spring?',
      opts: ['Temperatures get warmer.', 'Days get longer.', 'Days get shorter.', 'It has the coldest temperatures of the year.', 'The Sun gets lower in the sky each week.'],
      answers: [0, 1], hint: 'Spring is on its way to summer.',
      explain: '<p>Spring is the season between winter and summer, so things are heading toward summer: <b>temperatures get warmer</b> and <b>days get longer</b>.</p>' },
    { id: 's6', tag: 'seasons', type: 'mc',
      q: 'Gus says, “In winter the Sun is way up high, right over my burrow!” What should Nova tell him?',
      scene: `<div class="sceneduo">${gusSVG('idle')}<p>“In winter the Sun is way up high!”</p></div>`,
      opts: ['You’re right, the Sun is highest in winter.', 'Not quite. In winter the Sun appears lowest in the sky. It’s highest in summer.', 'The Sun is the same height all year.', 'The Sun doesn’t come up at all in winter.'],
      answer: 1, hint: 'Think about the little house on the Year Wheel. When was its shadow longest?',
      explain: '<p>In <b>winter</b> the Sun stays <b>low</b> in the sky, even at noon, so shadows are long. In <b>summer</b> it climbs <b>highest</b>.</p>' },
    { id: 's7', tag: 'seasons', type: 'order',
      q: 'Start in winter. Put the year’s temperature pattern in order.',
      items: ['❄️ Coldest temperatures (winter)', '🌷 Getting warmer (spring)', '☀️ Hottest temperatures (summer)', '🍂 Getting cooler (fall)'],
      hint: 'After the coldest part, it warms up, then it’s hottest, then it cools down.',
      explain: '<p>The pattern repeats every year: <b>winter</b> (coldest) → <b>spring</b> (warmer) → <b>summer</b> (hottest) → <b>fall</b> (cooler) → winter again.</p>' },

    /* ---------- predicting from data ---------- */
    { id: 's8', tag: 'predict', type: 'mc',
      q: 'Nova wrote down the temperature for three months in a row. Which season is coming next?',
      scene: journalTable([8, 9, 10], ['temp'], true),
      opts: ['Spring', 'Summer', 'Winter', 'Fall'],
      answer: 2, hint: 'Are the temperatures going up or down? Which season comes after the cooling-off season?',
      explain: '<ol><li>The temperatures go <b>down</b>: 91°, 82°, 71°.</li><li>Getting cooler is the pattern of <b>fall</b>.</li><li>After fall comes <b>winter</b>.</li></ol><p>(They were September, October and November.)</p>' },
    { id: 's9', tag: 'predict', type: 'mc',
      q: 'Look at the graph. What will the hours of daylight most likely do next month?',
      fig: journalGraph([0, 1, 2, 3, 4], 'daylight'),
      opts: ['Get shorter than in May', 'Get longer than in May', 'Go back to what they were in January', 'Drop to zero'],
      answer: 1, hint: 'Follow the bars from left to right. Which way are they going?',
      explain: '<ol><li>Each bar is taller than the one before: the days are getting <b>longer</b>.</li><li>Days get longer in spring, and the longest days come in summer.</li><li>So June will have <b>more</b> daylight than May. (It has about 14 hours!)</li></ol>' },
    { id: 's10', tag: 'predict', type: 'mc',
      q: 'Temperatures are going up and days are getting longer. Which season is coming next?',
      scene: journalTable([2, 3, 4], ['temp', 'daylight'], true),
      opts: ['Fall', 'Winter', 'Spring', 'Summer'],
      answer: 3, hint: 'Warmer and longer is the spring pattern. What comes after spring?',
      explain: '<ol><li>Warmer temperatures and longer days are the pattern of <b>spring</b>.</li><li>After spring comes <b>summer</b>, with the hottest temperatures and longest days.</li></ol><p>(They were March, April and May.)</p>' },
    { id: 's11', tag: 'predict', type: 'sort',
      q: 'Will the days be getting longer or shorter?',
      labels: ['Longer', 'Shorter'],
      items: [
        { t: 'From February to May', a: 0 },
        { t: 'From August to November', a: 1 },
        { t: 'During spring', a: 0 },
        { t: 'During fall', a: 1 },
        { t: 'Heading from winter toward summer', a: 0 },
      ],
      hint: 'Days get longer on the way to summer and shorter on the way to winter.',
      explain: '<ul><li><b>Longer:</b> on the way from winter to summer (spring, February to May).</li><li><b>Shorter:</b> on the way from summer to winter (fall, August to November).</li></ul>' },

    /* ---------- the Moon's light ---------- */
    { id: 'm1', tag: 'light', type: 'mc',
      q: 'Where does moonlight come from?',
      opts: ['The Moon makes its own light, like a lamp.', 'The Moon reflects light from the Sun.', 'The Moon reflects light from cities on Earth.', 'The Moon glows because it is very hot.'],
      answer: 1, hint: 'Is the Moon a flashlight, or a ball the flashlight shines on?',
      explain: '<p>The Moon does <b>not</b> make its own light. We see it because it <b>reflects sunlight</b>, the way a ball shines when a flashlight points at it.</p>' },
    { id: 'm2', tag: 'light', type: 'mc',
      q: 'Why do we always see the same craters and shapes on the Moon?',
      opts: ['The Moon never moves.', 'The same side of the Moon always faces Earth.', 'The other side is always covered by clouds.', 'The Moon is flat, so it only has one side.'],
      answer: 1, hint: 'Remember the pink dot in the Moon Lab.',
      explain: '<p>The Moon moves around Earth, but the <b>same side always faces Earth</b>. That’s why its “face” always looks the same, even when its shape changes.</p>' },
    { id: 'm3', tag: 'light', type: 'mc',
      q: 'Why does the Moon seem to change shape during the month?',
      opts: ['Earth’s shadow covers a different part of it each night.', 'Clouds cover part of the Moon.', 'As the Moon orbits Earth, we see different amounts of its lit side.', 'The Moon actually grows and shrinks.'],
      answer: 2, hint: 'Half the Moon is always sunny. What changes is how much of that half we can see.',
      explain: '<ol><li>The Sun always lights <b>half</b> of the Moon.</li><li>As the Moon <b>orbits</b> Earth, we see a different amount of that lit half each night.</li><li>That’s why the shape seems to change. The Moon itself never changes size, and it’s <b>not</b> Earth’s shadow.</li></ol>' },

    /* ---------- moon phases ---------- */
    { id: 'm4', tag: 'phases', type: 'sort',
      q: 'Name each moon.',
      howto: 'Pick the right name for every moon.',
      items: [
        { t: moonSVG(PHASE_DAY[1], { size: 60 }), aria: `Moon A: ${describeMoon(PHASE_DAY[1])}`, labels: ['Waxing crescent', 'Waning crescent', 'First quarter'], a: 0 },
        { t: moonSVG(PHASE_DAY[2], { size: 60 }), aria: `Moon B: ${describeMoon(PHASE_DAY[2])}`, labels: ['Last quarter', 'First quarter', 'Full moon'], a: 1 },
        { t: moonSVG(PHASE_DAY[5], { size: 60 }), aria: `Moon C: ${describeMoon(PHASE_DAY[5])}`, labels: ['Waxing gibbous', 'Waning crescent', 'Waning gibbous'], a: 2 },
        { t: moonSVG(PHASE_DAY[6], { size: 60 }), aria: `Moon D: ${describeMoon(PHASE_DAY[6])}`, labels: ['First quarter', 'Last quarter', 'New moon'], a: 1 },
        { t: moonSVG(PHASE_DAY[7], { size: 60 }), aria: `Moon E: ${describeMoon(PHASE_DAY[7])}`, labels: ['Waning crescent', 'Waxing crescent', 'Waning gibbous'], a: 0 },
      ],
      hint: 'Lit on the right = waxing. Lit on the left = waning. A sliver is a crescent, half is a quarter, more than half is gibbous.',
      explain: '<ul><li><b>A:</b> a sliver lit on the right: <b>waxing crescent</b>.</li><li><b>B:</b> the right half lit: <b>first quarter</b>.</li><li><b>C:</b> mostly lit, dark on the right, shrinking: <b>waning gibbous</b>.</li><li><b>D:</b> the left half lit: <b>last quarter</b>.</li><li><b>E:</b> a sliver lit on the left: <b>waning crescent</b>.</li></ul>' },
    { id: 'm5', tag: 'phases', type: 'order',
      q: 'The Moon was new last night. Put the phases that come next in order.',
      items: PHASES.slice(1).map((p, i) => `${moonIcon(i + 1)}${p.name}`),
      hint: 'Waxing (growing) phases come first, then full, then waning (shrinking).',
      explain: '<ol><li>Waxing crescent</li><li>First quarter</li><li>Waxing gibbous</li><li>Full moon</li><li>Waning gibbous</li><li>Last (third) quarter</li><li>Waning crescent</li></ol><p>Then it’s a new moon again!</p>' },
    { id: 'm6', tag: 'phases', type: 'mc',
      q: 'Nova sees this moon tonight. Which phase will she see next?',
      fig: moonRow([PHASE_DAY[3]], 'A moon that is mostly lit, with a dark sliver on the left. It is a waxing gibbous.'),
      opts: ['Full moon', 'New moon', 'First quarter', 'Waning crescent'],
      answer: 0, hint: 'It’s mostly lit and still growing. What comes after mostly lit?',
      explain: '<p>This is a <b>waxing gibbous</b>: mostly lit and still growing. A <b>full moon always follows a waxing gibbous</b>.</p>' },
    { id: 'm7', tag: 'phases', type: 'mc',
      q: 'Which phase always comes right before a new moon?',
      opts: ['Waxing crescent', 'Full moon', 'Waning crescent', 'First quarter'],
      answer: 2, hint: 'The lit part shrinks smaller and smaller until it disappears.',
      explain: '<p>The lit part shrinks to a thin sliver on the left, the <b>waning crescent</b>, and then disappears into a <b>new moon</b>.</p>' },
    { id: 'm8', tag: 'phases', type: 'mc',
      q: 'About how long does it take the Moon to go through all its phases and start again?',
      opts: ['About 1 day', 'About 7 days', 'About 29–30 days', 'About 365 days'],
      answer: 2, hint: 'It’s close to one month. The word “month” even comes from “moon.”',
      explain: '<p>The lunar cycle takes about <b>29½ days</b>, about one month. 365 days is how long Earth takes to go around the Sun.</p>' },
    { id: 'm9', tag: 'phases', type: 'sort',
      q: 'Waxing or waning?',
      labels: ['Waxing', 'Waning'],
      items: [
        { t: 'The lit part is growing.', a: 0 },
        { t: 'The lit part is shrinking.', a: 1 },
        { t: 'The right side is lit.', a: 0 },
        { t: 'The left side is lit.', a: 1 },
        { t: `${moonSVG(PHASE_DAY[3], { size: 44 })} <span class="vh">A moon mostly lit, dark sliver on the left</span>`, aria: 'A moon mostly lit, with a dark sliver on the left', a: 0 },
        { t: `${moonSVG(PHASE_DAY[7], { size: 44 })} <span class="vh">A thin sliver lit on the left</span>`, aria: 'A thin sliver lit on the left', a: 1 },
      ],
      hint: 'Waxing = growing, lit on the right. Waning = shrinking, lit on the left.',
      explain: '<ul><li><b>Waxing</b> means growing. The right side is lit, and more is lit each night.</li><li><b>Waning</b> means shrinking. The left side is lit, and less is lit each night.</li></ul>' },

    /* ---------- write ---------- */
    { id: 'w1', tag: 'why', type: 'write',
      q: 'Explain why we have seasons. Use the words <i>tilted</i>, <i>axis</i>, <i>orbits</i>, and <i>sunlight</i>.',
      checklist: ['say that Earth is tilted on its axis?', 'say that Earth orbits the Sun?', 'explain that different parts of Earth get different amounts of sunlight?'],
      explain: '<p class="panel tint" style="margin:0">Earth is <b>tilted</b> on its <b>axis</b>. As Earth <b>orbits</b> the Sun, different parts of Earth get different amounts of <b>sunlight</b>. When our part tilts toward the Sun, we get more sunlight, longer days, and warmer weather, so it’s summer. When it tilts away, it’s winter.</p>' },
  ],
};

/*
  "What comes next?": mystery months from Nova's journal. kind says what a
  round asks: 'next' (which season comes next?), 'now' (which season are these
  months in?) or 'days' (longer or shorter days next month?). Every round's
  numbers all go one way, so the rule in the remember box under the game
  answers it; test/sky-watch.test.js holds them to that. The hottest and
  coldest months don't fit the rule (July is still warming up, January's
  days are already growing), so they stay out of this game.
*/
const SEASON_OPTS = SEASONS.map((s) => `${s.emoji} ${s.name}`);
const ASK = {
  next: { ask: 'Which season is coming next?', opts: SEASON_OPTS,
    hint: 'Are the numbers going up or down? Which season has that pattern, and what comes after it?' },
  now: { ask: 'Which season are these mystery months in?', opts: SEASON_OPTS,
    hint: 'Are the numbers going up or down? Which season has that pattern?' },
  days: { ask: 'Next month, will the days be longer or shorter?', opts: ['🌅 Longer', '🌆 Shorter'],
    hint: 'Follow the bars from left to right. Are they getting taller or shorter?' },
};
const round = (r) => ({ ...ASK[r.kind], ...r });
export const PREDICT_ROUNDS = [
  round({ kind: 'next', months: [2, 3, 4], show: 'table', cols: ['temp', 'daylight'], a: 1,
    why: 'Warmer and longer every month is spring. After spring comes <b>summer</b>.' }),
  round({ kind: 'next', months: [8, 9, 10], show: 'temp', a: 3,
    why: 'Cooler every month is fall. After fall comes <b>winter</b>.' }),
  round({ kind: 'now', months: [2, 3, 4], show: 'table', cols: ['sun'], a: 0,
    why: 'The noon Sun climbs higher every month. That’s the pattern of <b>spring</b>.' }),
  round({ kind: 'now', months: [8, 9, 10], show: 'table', cols: ['daylight', 'sun'], a: 2,
    why: 'Shorter days and a lower Sun every month. That’s the pattern of <b>fall</b>.' }),
  round({ kind: 'days', months: [0, 1, 2, 3], show: 'daylight', a: 0,
    why: 'The bars keep getting taller, so the days will keep getting <b>longer</b>, all the way to summer.' }),
  round({ kind: 'days', months: [7, 8, 9, 10], show: 'daylight', a: 1,
    why: 'The bars keep getting shorter, so the days will keep getting <b>shorter</b>, all the way to winter.' }),
];

/* ---------- the Learn section's own interactives; bonus-quiz.js calls this from start() ---------- */
function setupLearn({ confetti }){
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let AC = null;
  function tone(freq, dur, type){
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(.1, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + dur);
      o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + dur); } catch (e) {}
  }
  const chime = () => { tone(880, .25); setTimeout(() => tone(1320, .3), 90); };

  $('#heroOwl').innerHTML = owlSVG('idle');
  $$('[data-owl]').forEach((el) => { el.innerHTML = owlSVG(el.dataset.owl); });
  $$('[data-gus]').forEach((el) => { el.innerHTML = gusSVG(el.dataset.gus); });
  $$('[data-tilt]').forEach((el) => { el.innerHTML = tiltFig(el.dataset.tilt === 'toward'); });
  $('#phaseCards').innerHTML = PHASES.map((p, i) => `<div class="pcard ${p.waxing === true ? 'wax' : p.waxing === false ? 'wane' : 'turn'}">
    <span class="pnum">${i + 1}</span>${moonSVG(PHASE_DAY[i], { size: 64 })}<h3>${p.name}</h3><p>${p.look}</p></div>`).join('');

  /* hero: tap the Moon to step through the phases */
  const hm = $('#heroMoon'), hn = $('#heroMoonName');
  let hi = 4;
  const drawHero = () => { hm.innerHTML = moonSVG(PHASE_DAY[hi]); hn.textContent = PHASES[hi].name; };
  hm.addEventListener('click', () => { hi = (hi + 1) % 8; drawHero(); $('#heroOwl').innerHTML = owlSVG(hi === 4 ? 'happy' : 'idle'); });
  drawHero();

  /* Year Wheel */
  const slider = $('#month'), view = $('#wheelView');
  let playing = null;
  // spoken: the slider says the month itself (aria-valuetext), so the live
  // region leaves it out when the slider is what moved.
  function drawYear(m, fromSlider = false){
    const M = MONTHS[m], S = SEASONS.find((s) => s.id === M.season);
    $('#orbit').innerHTML = orbitSVG(m);
    $('#thermo').innerHTML = thermoSVG(M.temp);
    $('#daybar').innerHTML = daylightSVG(M.daylight);
    $('#sunh').innerHTML = sunHeightSVG(M.sun);
    $('#wMonth').textContent = M.name;
    $('#wSeason').textContent = `${S.emoji} ${S.name}`;
    view.dataset.season = M.season;
    $('#wTemp').textContent = `${M.temp}°F`;
    $('#wTempT').textContent = S.temp;
    $('#wDay').textContent = hoursText(M.daylight);
    $('#wDayT').textContent = S.day;
    $('#wSun').textContent = `${M.sun}° high`;
    $('#wSunT').textContent = S.sun;
    $('#wSay').textContent = `${fromSlider ? '' : `${M.name} is in ${S.name.toLowerCase()}. `}Average high ${M.temp} degrees. ${S.temp}. ${hoursText(M.daylight)} of daylight. ${S.day}. The noon Sun is ${M.sun} degrees high. ${S.sun}.`;
    slider.value = m;
    slider.setAttribute('aria-valuetext', `${M.name}, ${S.name}`);
    $$('.seasonjump button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.s === M.season));
  }
  function stop(){ if (playing) { clearInterval(playing); playing = null; $('#playYear').textContent = '▶ Play a whole year'; $('#playYear').setAttribute('aria-pressed', 'false'); } }
  slider.addEventListener('input', () => { stop(); drawYear(+slider.value, true); });
  $$('.seasonjump button').forEach((b) => b.addEventListener('click', () => { stop(); drawYear(+b.dataset.m); }));
  $('#playYear').addEventListener('click', () => {
    if (playing) { stop(); return; }
    let m = +slider.value, steps = 0;
    $('#playYear').textContent = '⏸ Pause'; $('#playYear').setAttribute('aria-pressed', 'true');
    playing = setInterval(() => {
      m = (m + 1) % 12; drawYear(m); tone(300 + MONTHS[m].temp * 4, .12, 'triangle');
      if (++steps === 12) stop(); // a whole year, back where it started
    }, reduce ? 1600 : 900);
  });
  drawYear(5);

  /* What comes next? (PREDICT_ROUNDS) */
  const ROUNDS = PREDICT_ROUNDS;
  const pr = $('#predictor');
  let ri = 0, score = 0;
  function drawRound(){
    if (ri >= ROUNDS.length) {
      pr.innerHTML = `<p class="sorter-done">You predicted ${score} of ${ROUNDS.length} on the first try. ${score === ROUNDS.length ? 'Nova says you’re a weather wizard! 🔮' : 'Nice work. Play again to beat your score.'}</p><button type="button" class="btn small-btn">Play again</button>`;
      $('button', pr).addEventListener('click', () => { ri = 0; score = 0; drawRound(); });
      if (score === ROUNDS.length) confetti(pr);
      return;
    }
    const R = ROUNDS[ri];
    const data = R.show === 'table' ? journalTable(R.months, R.cols, true) : journalGraph(R.months, R.show, { mystery: true });
    pr.innerHTML = `<p class="sorter-count">Mystery ${ri + 1} of ${ROUNDS.length}</p><div class="pdata">${data}</div>
      <p class="pask">${R.ask}</p><div class="sorter-btns">${R.opts.map((o, j) => `<button type="button" class="btn sbig" data-j="${j}">${o}</button>`).join('')}</div>
      <p class="sorter-fb" aria-live="polite"></p>`;
    let tried = false;
    $$('.sbig', pr).forEach((b) => b.addEventListener('click', () => {
      const f = $('.sorter-fb', pr);
      if (+b.dataset.j === R.a) {
        if (!tried) score++;
        chime();
        f.className = 'sorter-fb good';
        f.innerHTML = `<strong>Yes!</strong> ${R.why} <span class="reveal">The mystery months were ${R.months.map((i) => MONTHS[i].name).join(', ')}.</span>`;
        $$('.sbig', pr).forEach((x) => x.disabled = true);
        const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'btn primary small-btn';
        nb.textContent = ri < ROUNDS.length - 1 ? 'Next mystery' : 'See my score';
        nb.addEventListener('click', () => { ri++; drawRound(); });
        f.after(nb); nb.focus();
      } else {
        tried = true; b.disabled = true;
        f.className = 'sorter-fb oops';
        f.innerHTML = `<strong>Not that one.</strong> ${R.hint}`;
      }
    }));
  }
  drawRound();

  /* Moon Lab */
  let day = 0;
  function drawLab(){
    const i = phaseIndex(day), P = PHASES[i], k = litFraction(day);
    $('#lab').innerHTML = moonLabSVG(day);
    $('#seen').innerHTML = moonSVG(day, { label: P.name });
    $('#labDay').textContent = `Day ${day} of about 29½`;
    $('#labName').textContent = P.name;
    $('#labLook').textContent = P.look;
    $('#labGrow').textContent = P.waxing === true ? '🌱 Waxing: growing' : P.waxing === false ? '🍂 Waning: shrinking' : i === 0 ? '🌑 Starting over' : '🌕 All lit up';
    // In words that fit the phase's name: night 7 is a first quarter at 46%.
    const pct = Math.round(k * 100);
    const amount = pct === 0 ? 'None' : pct === 100 ? 'All' : i === 0 ? 'Almost none' : i === 4 ? 'Almost all'
      : /Quarter/.test(P.name) ? 'About half' : /Crescent/.test(P.name) ? 'Less than half' : 'More than half';
    $('#labPct').textContent = `${amount} of the face we see is lit (${pct}%)`;
    $$('.phasejump button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.p === i));
  }
  $('#nightNext').addEventListener('click', () => { day = (day + 1) % 30; drawLab(); if (phaseIndex(day) === 4 && phaseIndex(day - 1) !== 4) chime(); });
  $('#nightBack').addEventListener('click', () => { day = (day + 29) % 30; drawLab(); });
  $('.phasejump').innerHTML = PHASES.map((p, i) => `<button type="button" data-p="${i}" aria-pressed="false" title="${p.name}"><span class="vh">${p.name}</span>${moonSVG(PHASE_DAY[i], { size: 34 })}</button>`).join('');
  $$('.phasejump button').forEach((b) => b.addEventListener('click', () => { day = Math.round(PHASE_DAY[+b.dataset.p]); drawLab(); }));
  drawLab();

  /* Name that Moon! */
  const nm = $('#nameMoon');
  let streak = 0, best = 0, last = -1;
  function drawName(){
    let i; do { i = Math.floor(Math.random() * 8); } while (i === last); last = i;
    const mirror = (8 - i) % 8;
    const pool = new Set([i]);
    if (mirror !== i) pool.add(mirror);
    for (const j of shuffle([(i + 1) % 8, (i + 7) % 8, (i + 4) % 8, (i + 2) % 8])) if (pool.size < 4) pool.add(j);
    const opts = shuffle([...pool]);
    const d = PHASE_DAY[i] + (Math.random() - .5) * .6;
    nm.innerHTML = `<div class="nmmoon">${moonSVG(d, { label: `Which phase is this moon? ${describeMoon(d)}.` })}</div>
      <div class="sorter-btns">${opts.map((j) => `<button type="button" class="btn sbig" data-j="${j}">${PHASES[j].name}</button>`).join('')}</div>
      <p class="sorter-fb" aria-live="polite"></p><p class="streak">Streak: <b>${streak}</b> ${streak >= 3 ? '🔥' : ''} · Best: <b>${best}</b></p>`;
    let tried = false;
    $$('.sbig', nm).forEach((b) => b.addEventListener('click', () => {
      const j = +b.dataset.j, f = $('.sorter-fb', nm);
      if (j === i) {
        streak = tried ? 0 : streak + 1; best = Math.max(best, streak);
        chime();
        f.className = 'sorter-fb good';
        f.innerHTML = `<strong>${tried ? 'Got it!' : pick(SKY_WATCH.cheers)}</strong> ${PHASES[i].look}`;
        $$('.sbig', nm).forEach((x) => x.disabled = true);
        $('.streak', nm).innerHTML = `Streak: <b>${streak}</b> ${streak >= 3 ? '🔥' : ''} · Best: <b>${best}</b>`;
        if (!tried && streak > 0 && streak % 5 === 0) confetti(nm);
        const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'btn primary small-btn'; nb.textContent = 'Next moon';
        nb.addEventListener('click', drawName); f.after(nb); nb.focus();
      } else {
        tried = true; b.disabled = true;
        const P = PHASES[i];
        f.className = 'sorter-fb oops';
        f.innerHTML = `<strong>Not quite.</strong> ${P.waxing === true ? 'Look at which side is lit: the right side means waxing.' : P.waxing === false ? 'Look at which side is lit: the left side means waning.' : i === 0 ? 'Can you see any lit part at all?' : 'Is any part of it dark?'}`;
      }
    }));
  }
  drawName();
}

SKY_WATCH.setupLearn = setupLearn;

export default SKY_WATCH;
