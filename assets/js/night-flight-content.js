/*
  Content for Nova's Night Flight (games/science/night-flight.html): the fact
  cards Nova teaches at each landing, the questions that go with them, and
  the logic that picks which fact comes next.

  Source: the Patterns in the Natural World unit study guide, the same one
  Nova's Sky Watch teaches. The words Nova and Gus say on each card live in
  tools/game-audio/night-flight/lines.py, which also makes their audio; the
  ids here (g_tilt, n_tilt, ...) point at those lines.

  A question is one of three kinds:
  - a Sky Watch question, reused by its id (s1, m6, ...) so it stays in one place;
  - a new hand-written one (NEW_QUESTIONS), for facts nothing else covers;
  - one made fresh from the sky math (GEN): name this moon, what comes next,
    which season is coming. test/night-flight.test.js checks their answers.

  Pure data and functions; importing this module has no side effects.
*/
import { PHASES, PHASE_DAY, MONTHS, SEASONS, moonSVG, describeMoon } from './sky-math.js';
import { tiltFig, journalGraph, thermoSVG, daylightSVG, sunHeightSVG, moonLabSVG } from './sky-watch-art.js';
import SKY_WATCH from './sky-watch-content.js';

/* ---------- small helpers ---------- */

const pick = (a, r) => a[Math.floor(r() * a.length)];
function shuffle(a, r){ a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* An mc question from a right answer and distractors, shuffled. */
function mc(right, wrong, r){ const opts = shuffle([right, ...wrong], r); return { opts, answer: opts.indexOf(right) }; }

const SEASON_OPTS = SEASONS.map((s) => `${s.emoji} ${s.name}`);
const seasonIdx = (id) => SEASONS.findIndex((s) => s.id === id);
const NEXT = { spring: 'summer', summer: 'fall', fall: 'winter', winter: 'spring' };

/* A row of moons as one picture, with words for a screen reader. */
function moonRow(phases, label, o = {}){
  const cells = phases.map((i, k) => `${k && o.arrows ? '<span class="arrow" aria-hidden="true">→</span>' : ''}<span class="mcell">${moonSVG(PHASE_DAY[i], { size: o.size || 64 })}${o.names ? `<span class="mname" aria-hidden="true">${PHASES[i].name}</span>` : ''}</span>`);
  return `<div class="moonrow" role="img" aria-label="${label}">${cells.join('')}</div>`;
}
/* Drawings that hide themselves from screen readers, wrapped as one labelled picture. */
const figure = (label, ...svgs) => `<div class="figrow" role="img" aria-label="${label}">${svgs.join('')}</div>`;

/* A small table from Nova's weather journal, with the months hidden. */
function journalTable(months, cols){
  const head = { temp: 'Average high', daylight: 'Hours of daylight', sun: 'Noon Sun height' };
  const cell = { temp: (m) => `${m.temp}°F`, daylight: (m) => `${m.daylight} hours`, sun: (m) => `${m.sun}°` };
  return `<table class="dtable"><caption>Nova’s weather journal</caption><thead><tr><th scope="col">Month</th>${cols.map((c) => `<th scope="col">${head[c]}</th>`).join('')}</tr></thead>
    <tbody>${months.map((i, k) => `<tr><th scope="row">Month ${k + 1}</th>${cols.map((c) => `<td>${cell[c](MONTHS[i])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

/* ---------- questions made from the sky math ---------- */

const WAXWANE = [1, 2, 3, 5, 6, 7];   // new and full are neither
const SIDES = [0, 1, 2, 4, 6, 7];     // a gibbous is lit on more than one side, so it isn't asked
const choose = (opt, allowed, r) => pick(opt && opt.only ? opt.only.filter((i) => allowed.includes(i)) : allowed, r);
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];

/* Four phase names: the right one, then the ones a kid mixes it up with. */
function phaseOpts(right, near, r){
  const pool = [right];
  for (const j of [...near, (right + 4) % 8, (right + 2) % 8, (right + 6) % 8]) if (!pool.includes(j) && pool.length < 4) pool.push(j);
  const ids = shuffle(pool, r);
  return { opts: ids.map((j) => PHASES[j].name), answer: ids.indexOf(right) };
}
const mirror = (i) => (8 - i) % 8;
const drawnMoon = (day, ask) => `<div class="qmoon">${moonSVG(day, { label: `${ask} ${describeMoon(day)}.`, size: 120 })}</div>`;
const sideHint = (i) => PHASES[i].waxing === true ? 'Lit on the right means growing: waxing.' : PHASES[i].waxing === false ? 'Lit on the left means shrinking: waning.' : i === 0 ? 'Can you see any lit part at all?' : 'Is any part of it dark?';

/* Spring and fall windows: every number goes one way, so the up-or-down rule answers them. */
const TREND = { spring: [2, 3, 4], fall: [8, 9, 10] };
function span(months, r, len){
  const n = len || (r() < 0.5 ? 2 : 3), start = Math.floor(r() * (months.length - n + 1));
  return months.slice(start, start + n);
}
function journal(months, r){
  const all = ['temp', 'daylight', 'sun'];
  const cols = all.filter(() => r() < 0.5);
  if (!cols.length) cols.push(pick(all, r));
  if (cols.length === 1 && cols[0] !== 'sun' && r() < 0.5) return { cols, show: journalGraph(months, cols[0], { mystery: true }), graph: true };
  return { cols, show: journalTable(months, cols), graph: false };
}

export const GEN = {
  namePhase(r, opt){
    const i = choose(opt, ALL, r), day = PHASE_DAY[i] + (r() - 0.5) * 0.6;
    return { type: 'mc', q: 'Which phase is this moon?', fig: drawnMoon(day, 'Which phase is this moon?'),
      ...phaseOpts(i, [mirror(i), (i + 1) % 8, (i + 7) % 8], r),
      hint: 'Which side is lit? Right means waxing, left means waning. A sliver is a crescent, half is a quarter, more than half is gibbous.',
      explain: `<p>This is a <b>${PHASES[i].name}</b>. ${PHASES[i].look}</p>`, meta: { kind: 'namePhase', phase: i, day } };
  },
  nextPhase(r, opt){
    const i = choose(opt, ALL, r), n = (i + 1) % 8, shown = r() < 0.5;
    return { type: 'mc', q: shown ? 'Nova sees this moon tonight. Which phase will she see next?' : `The Moon is a <b>${PHASES[i].name}</b>. Which phase comes next?`,
      fig: shown ? drawnMoon(PHASE_DAY[i], 'Tonight’s moon.') : undefined,
      ...phaseOpts(n, [(i + 7) % 8, mirror(n)], r),
      hint: i < 4 ? 'Before full, the lit part keeps growing on the right.' : 'After full, the lit part shrinks until it disappears.',
      explain: `<p>After a <b>${PHASES[i].name}</b> comes a <b>${PHASES[n].name}</b>. The phases always go in the same order.</p>`, meta: { kind: 'nextPhase', phase: i } };
  },
  prevPhase(r, opt){
    const i = choose(opt, ALL, r), p = (i + 7) % 8, shown = r() < 0.5;
    return { type: 'mc', q: shown ? 'Nova sees this moon tonight. Which phase did she see just before it?' : `The Moon is a <b>${PHASES[i].name}</b>. Which phase came right before it?`,
      fig: shown ? drawnMoon(PHASE_DAY[i], 'Tonight’s moon.') : undefined,
      ...phaseOpts(p, [(i + 1) % 8, mirror(p)], r),
      hint: 'Run the parade backwards one step.',
      explain: `<p>Right before a <b>${PHASES[i].name}</b> comes a <b>${PHASES[p].name}</b>.</p>`, meta: { kind: 'prevPhase', phase: i } };
  },
  waxWane(r, opt){
    const i = choose(opt, WAXWANE, r), day = PHASE_DAY[i] + (r() - 0.5) * 0.4, wax = PHASES[i].waxing;
    const opts = ['Waxing (growing)', 'Waning (shrinking)'];
    return { type: 'mc', q: 'Is this moon waxing or waning?', fig: drawnMoon(day, 'Is this moon waxing or waning?'),
      opts, answer: wax ? 0 : 1, hint: 'Look at which side is lit.',
      explain: `<p>It’s lit on the <b>${wax ? 'right' : 'left'}</b>, so it’s <b>${wax ? 'waxing (growing)' : 'waning (shrinking)'}</b>. This one is a ${PHASES[i].name}.</p>`, meta: { kind: 'waxWane', phase: i, day } };
  },
  sideLit(r, opt){
    const i = choose(opt, SIDES, r);
    const opts = ['The right side', 'The left side', 'The whole face', 'None of the side we see'];
    const answer = i === 0 ? 3 : i === 4 ? 2 : PHASES[i].waxing ? 0 : 1;
    return { type: 'mc', q: `Which part of a <b>${PHASES[i].name}</b> do we see lit?`, opts, answer, hint: sideHint(i),
      explain: `<p>${PHASES[i].name}: ${PHASES[i].look}</p>`, meta: { kind: 'sideLit', phase: i } };
  },
  seasonNext(r, opt){
    const season = opt && opt.season || pick(['spring', 'fall'], r), months = span(TREND[season], r), j = journal(months, r);
    const up = season === 'spring';
    return { type: 'mc', q: 'Nova smudged the month names in her journal. Which season is coming next?', scene: j.show,
      opts: SEASON_OPTS, answer: seasonIdx(NEXT[season]),
      hint: 'Are the numbers going up or down? Which season has that pattern, and what comes after it?',
      explain: `<ol><li>The numbers go <b>${up ? 'up' : 'down'}</b>: ${up ? 'warmer, longer days, a higher Sun' : 'cooler, shorter days, a lower Sun'}.</li><li>That’s the pattern of <b>${season}</b>.</li><li>After ${season} comes <b>${NEXT[season]}</b>.</li></ol>`,
      meta: { kind: 'seasonNext', months, cols: j.cols } };
  },
  seasonNow(r, opt){
    const season = opt && opt.season || pick(['spring', 'fall'], r), months = span(TREND[season], r), j = journal(months, r);
    const up = season === 'spring';
    return { type: 'mc', q: 'Which season are these mystery months in?', scene: j.show,
      opts: SEASON_OPTS, answer: seasonIdx(season),
      hint: 'Are the numbers going up or down? Which season has that pattern?',
      explain: `<p>The numbers go <b>${up ? 'up' : 'down'}</b> every month. ${up ? 'Getting warmer with longer days' : 'Getting cooler with shorter days'} is the pattern of <b>${season}</b>.</p>`,
      meta: { kind: 'seasonNow', months, cols: j.cols } };
  },
  daysNext(r, opt){
    const up = opt && 'up' in opt ? opt.up : r() < 0.5;
    const months = span(up ? [1, 2, 3, 4] : [7, 8, 9, 10], r, r() < 0.5 ? 3 : 4);
    return { type: 'mc', q: 'Look at the graph. Next month, will the days be longer or shorter?', scene: journalGraph(months, 'daylight', { mystery: true }),
      opts: ['🌅 Longer', '🌆 Shorter'], answer: up ? 0 : 1,
      hint: 'Follow the bars from left to right. Are they getting taller or shorter?',
      explain: `<p>The bars keep getting ${up ? 'taller' : 'shorter'}, so the days will keep getting <b>${up ? 'longer' : 'shorter'}</b>, all the way to ${up ? 'summer' : 'winter'}.</p>`,
      meta: { kind: 'daysNext', months } };
  },
};

/* ---------- new hand-written questions ---------- */

const q = (id, o) => [id, { id, type: 'mc', ...o }];
/* A question whose choices are the four seasons: they stay in the order of the year (fixed), not shuffled. */
const seasonsQ = (text, right, hint, explain) => ({ q: text, opts: SEASON_OPTS, answer: seasonIdx(right), hint, explain, fixed: true });
export const NEW_QUESTIONS = Object.fromEntries([
  q('q-tilt1', { q: 'What is Earth’s axis?',
    opts: ['An imaginary line through the North and South Poles', 'The path Earth takes around the Sun', 'The line between day and night', 'A rope that holds Earth in space'], answer: 0,
    hint: 'Earth spins around it, and it leans.', explain: '<p>The <b>axis</b> is an imaginary line through the North and South Poles. Earth’s axis is <b>tilted</b>.</p>' }),
  q('q-tilt2', { q: 'How does Earth’s axis point?',
    opts: ['It’s tilted (it leans)', 'It stands straight up and down', 'It lies flat on its side', 'It wobbles a different way every day'], answer: 0,
    hint: 'Earth doesn’t stand up straight. What does it do?', explain: '<p>Earth is <b>tilted on its axis</b>, and the tilt always points the same way as Earth orbits the Sun.</p>' }),
  q('q-summer1', seasonsQ('Which season has the hottest temperatures and the longest days?', 'summer', 'Which season gets the most sunlight?', '<p><b>Summer</b> has the hottest temperatures and the longest daylight hours.</p>')),
  q('q-summer2', { q: 'Compared with winter, summer days have…',
    opts: ['More hours of daylight', 'Fewer hours of daylight', 'The same hours of daylight', 'No daylight at all'], answer: 0,
    hint: 'Summer has the longest days of the year.', explain: '<p>Summer has the <b>longest</b> daylight hours, and winter the shortest, so summer days have <b>more</b> daylight.</p>' }),
  q('q-sun1', seasonsQ('In which season does the Sun appear highest in the sky?', 'summer', 'Think of the hottest season.', '<p>The Sun appears <b>highest</b> in the sky in <b>summer</b>, and lowest in winter.</p>')),
  q('q-sun2', { q: 'Gus says, “The Sun is the same height in the sky all year.” What should Nova tell him?',
    opts: ['You’re right, it never changes.', 'Not quite. The Sun appears highest in summer and lowest in winter.', 'Not quite. The Sun is highest in winter.', 'Not quite. The Sun is highest in spring.'], answer: 1,
    hint: 'It climbs higher on the way to the hottest season.', explain: '<p>The Sun’s height changes with the seasons: <b>highest in summer</b>, <b>lowest in winter</b>.</p>' }),
  q('q-winter1', seasonsQ('Which season has the coldest temperatures and the shortest days?', 'winter', 'Which season gets the least sunlight?', '<p><b>Winter</b> has the coldest temperatures and the shortest daylight hours.</p>')),
  ['q-winter2', { id: 'q-winter2', type: 'multi', q: 'Which TWO are true about winter?',
    opts: ['It has the coldest temperatures.', 'It has the shortest daylight hours.', 'It has the longest daylight hours.', 'The Sun appears highest in the sky.', 'It has the hottest temperatures.'], answers: [0, 1],
    hint: 'Winter is the opposite of summer.', explain: '<p>Winter: <b>coldest temperatures</b> and <b>shortest daylight hours</b>, and the Sun appears lowest in the sky.</p>' }],
  q('q-wsun1', seasonsQ('In which season does the Sun appear lowest in the sky?', 'winter', 'Think of the coldest season.', '<p>The Sun appears <b>lowest</b> in the sky in <b>winter</b>, and highest in summer.</p>')),
  ['q-fall1', { id: 'q-fall1', type: 'multi', q: 'Which TWO things happen in fall?',
    opts: ['Temperatures get cooler.', 'Days get shorter.', 'Days get longer.', 'It has the hottest temperatures.', 'The Sun climbs higher each week.'], answers: [0, 1],
    hint: 'Fall is on its way to winter.', explain: '<p>Fall comes between summer and winter, so <b>temperatures get cooler</b> and <b>days get shorter</b>.</p>' }],
  q('q-light1', { q: 'Gus says, “The Moon glows like a lamp.” What is true?',
    opts: ['The Moon makes its own light.', 'The Moon makes no light of its own. It reflects sunlight.', 'The Moon only makes light when it’s full.', 'The Moon gets its light from lamps on Earth.'], answer: 1,
    hint: 'Is the Moon a flashlight, or a ball a flashlight shines on?', explain: '<p>The Moon makes <b>no light of its own</b>. We see it because it <b>reflects sunlight</b>.</p>' }),
  q('q-same1', { q: 'Nova watches the Moon every night for a month. What does she notice about its face?',
    opts: ['She always sees the same side of the Moon.', 'She sees a different side every night.', 'She sees its back side at full moon.', 'Its craters move around each night.'], answer: 0,
    hint: 'The shape changes, but the face doesn’t.', explain: '<p>The <b>same side of the Moon always faces Earth</b>, so its face always looks the same.</p>' }),
  q('q-orbit1', { q: 'The Sun always lights half of the Moon. Why don’t we always see all of that lit half?',
    opts: ['As the Moon orbits Earth, we see different parts of its lit side.', 'Earth’s shadow covers part of it.', 'Clouds cover part of it.', 'The Moon turns part of its light off.'], answer: 0,
    hint: 'The Moon is moving around Earth.', explain: '<p>As the Moon <b>orbits</b> Earth, we see <b>different parts of its lit side</b>. That’s the lunar cycle. It’s not Earth’s shadow.</p>' }),
  q('q-cycle1', { q: 'Nova sees a full moon tonight. About how long until she sees the next full moon?',
    opts: ['About 1 day', 'About 1 week', 'About 29–30 days', 'About 1 year'], answer: 2,
    hint: 'One whole trip through the phases takes about a month.', explain: '<p>The phases repeat about every <b>29–30 days</b>, so the next full moon comes about a month later.</p>' }),
  q('q-shapes1', { q: 'What does a gibbous moon look like?',
    opts: ['More than half lit, but not all', 'A thin sliver', 'Exactly half lit', 'All dark'], answer: 0,
    hint: 'Crescent is a sliver, quarter is half. Gibbous is…', explain: '<p>A <b>gibbous</b> moon is <b>mostly lit</b>: more than half, but not the whole face.</p>' }),
]);

/* ---------- the fact cards ---------- */

const M = MONTHS;
export const FACTS = [
  /* seasons */
  { id: 'tilt', topic: 'seasons', title: 'Earth is tilted',
    pic: () => tiltFig(true), pool: ['q-tilt1', 'q-tilt2'] },
  { id: 'sunlight', topic: 'seasons', title: 'Why seasons happen',
    pic: () => `<div class="figrow">${tiltFig(true)}${tiltFig(false)}</div>`, pool: ['s1', 's2'] },
  { id: 'spring', topic: 'seasons', title: 'Spring',
    pic: () => journalGraph([2, 3, 4], 'temp'), pool: ['s5', { gen: 'seasonNow', opt: { season: 'spring' } }] },
  { id: 'summer', topic: 'seasons', title: 'Summer',
    pic: () => figure(`A thermometer at ${M[6].temp} degrees and a day with ${M[5].daylight} hours of daylight`, thermoSVG(M[6].temp), daylightSVG(M[5].daylight)),
    pool: ['q-summer1', 'q-summer2'] },
  { id: 'summersun', topic: 'seasons', title: 'The summer Sun',
    pic: () => figure(`The noon Sun high in the sky over a little house, ${M[5].sun} degrees up, with a short shadow`, sunHeightSVG(M[5].sun)),
    pool: ['q-sun1', 'q-sun2'] },
  { id: 'fall', topic: 'seasons', title: 'Fall',
    pic: () => journalGraph([8, 9, 10], 'temp'), pool: ['q-fall1', { gen: 'seasonNow', opt: { season: 'fall' } }] },
  { id: 'winter', topic: 'seasons', title: 'Winter',
    pic: () => figure(`A thermometer at ${M[11].temp} degrees and a day with ${M[11].daylight} hours of daylight`, thermoSVG(M[11].temp), daylightSVG(M[11].daylight)),
    pool: ['q-winter1', 'q-winter2'] },
  { id: 'wintersun', topic: 'seasons', title: 'The winter Sun',
    pic: () => figure(`The noon Sun low in the sky over a little house, ${M[11].sun} degrees up, with a long shadow`, sunHeightSVG(M[11].sun)),
    pool: ['s6', 'q-wsun1'] },
  { id: 'predict', topic: 'seasons', title: 'Predicting the next season',
    pic: () => journalGraph([2, 3, 4], 'temp', { mystery: true }), pool: ['s8', 's10', { gen: 'seasonNext' }] },
  { id: 'daylen', topic: 'seasons', title: 'Longer or shorter days',
    pic: () => journalGraph([1, 2, 3, 4, 5], 'daylight'), pool: ['s9', 's11', { gen: 'daysNext' }] },

  /* the Moon */
  { id: 'reflect', topic: 'moon', title: 'Moonlight is sunlight',
    pic: () => moonLabSVG(PHASE_DAY[4]), pool: ['m1', 'q-light1'] },
  { id: 'sameside', topic: 'moon', title: 'The same side faces Earth',
    pic: () => moonLabSVG(PHASE_DAY[2]), pool: ['m2', 'q-same1'] },
  { id: 'orbit', topic: 'moon', title: 'Why the Moon changes shape',
    pic: () => moonLabSVG(PHASE_DAY[1]), pool: ['m3', 'q-orbit1'] },
  { id: 'cycle', topic: 'moon', title: 'The lunar cycle',
    pic: () => moonRow([0, 1, 2, 3, 4, 5, 6, 7, 0], 'The phases in order, from a new moon all the way back to a new moon. One trip takes about 29 and a half days.', { size: 40, arrows: true }),
    pool: ['m8', 'q-cycle1'] },
  { id: 'waxing', topic: 'moon', title: 'Waxing means growing',
    pic: () => moonRow([1, 2, 3], 'Three waxing moons, each with more lit on the right: a sliver, then half, then most of it.', { arrows: true }),
    pool: ['m9', { gen: 'waxWane', opt: { only: [1, 2, 3] } }, { gen: 'sideLit', opt: { only: [1, 2] } }] },
  { id: 'waning', topic: 'moon', title: 'Waning means shrinking',
    pic: () => moonRow([5, 6, 7], 'Three waning moons, each with less lit, on the left: most of it, then half, then a sliver.', { arrows: true }),
    pool: [{ gen: 'waxWane', opt: { only: [5, 6, 7] } }, { gen: 'sideLit', opt: { only: [6, 7] } }] },
  { id: 'shapes', topic: 'moon', title: 'Crescent, quarter, gibbous',
    pic: () => moonRow([1, 2, 3], 'A waxing crescent, a sliver; a first quarter, half lit; and a waxing gibbous, more than half lit.', { names: true }),
    pool: ['q-shapes1', { gen: 'namePhase', opt: { only: [1, 3, 5, 7] } }] },
  { id: 'quarters', topic: 'moon', title: 'The two quarters',
    pic: () => moonRow([2, 6], 'A first quarter moon with its right half lit, and a last quarter moon with its left half lit.', { names: true }),
    pool: ['m4', { gen: 'namePhase', opt: { only: [2, 6] } }, { gen: 'sideLit', opt: { only: [2, 6] } }] },
  { id: 'fullnext', topic: 'moon', title: 'What comes after waxing gibbous',
    pic: () => moonRow([3, 4], 'A waxing gibbous moon, then a full moon.', { arrows: true, names: true }),
    pool: ['m6', { gen: 'nextPhase', opt: { only: [3] } }, { gen: 'prevPhase', opt: { only: [4] } }] },
  { id: 'newnext', topic: 'moon', title: 'What comes after waning crescent',
    pic: () => moonRow([7, 0], 'A waning crescent moon, then a new moon.', { arrows: true, names: true }),
    pool: ['m7', { gen: 'nextPhase', opt: { only: [7] } }, { gen: 'prevPhase', opt: { only: [0] } }] },
].map((f) => ({ ...f, gus: `g_${f.id}`, nova: `n_${f.id}` }));

const BY_ID = Object.fromEntries(FACTS.map((f) => [f.id, f]));
export const factById = (id) => BY_ID[id];

/* New facts in this order: seasons and Moon take turns, so every run has both. */
const S_ORDER = ['tilt', 'sunlight', 'spring', 'summer', 'summersun', 'fall', 'winter', 'wintersun', 'predict', 'daylen'];
const M_ORDER = ['reflect', 'sameside', 'orbit', 'cycle', 'waxing', 'waning', 'shapes', 'quarters', 'fullnext', 'newnext'];
export const TEACH_ORDER = S_ORDER.flatMap((s, i) => [s, M_ORDER[i]]);

/* ---------- questions for a fact ---------- */

const SKY = Object.fromEntries(SKY_WATCH.questions.map((x) => [x.id, x]));
/* Sky Watch hints that point at its own Year Wheel and Moon Lab get a hint that works on a card here. */
const HINTS = {
  s6: 'Think of the coldest season. Is the noon Sun high or low then?',
  m2: 'The Moon’s shape changes through the month. Does its face?',
};
/* The choices in a new order each time, so the right answer isn't always A (or A and B).
   Works on a copy: the Sky Watch questions are shared with Sky Watch itself. */
function mixed(q, r){
  if (q.fixed || !Array.isArray(q.opts) || (q.type !== 'mc' && q.type !== 'multi')) return q;
  const order = shuffle(q.opts.map((_, i) => i), r);
  const out = { ...q, opts: order.map((i) => q.opts[i]) };
  if (q.type === 'mc') out.answer = order.indexOf(q.answer);
  else out.answers = q.answers.map((a) => order.indexOf(a)).sort((a, b) => a - b);
  return out;
}
const keyOf = (entry) => typeof entry === 'string' ? entry : `${entry.gen}:${JSON.stringify(entry.opt || {})}`;

/** A pool entry as a question to ask, with qid naming the entry. */
export function resolveQuestion(entry, r = Math.random){
  if (typeof entry === 'string') return mixed({ ...(SKY[entry] || NEW_QUESTIONS[entry]), ...(HINTS[entry] ? { hint: HINTS[entry] } : {}), qid: entry }, r);
  return { ...GEN[entry.gen](r, entry.opt), qid: keyOf(entry) };
}

/** A question for a fact, never the one asked last time when there's another. */
export function questionFor(fact, r = Math.random, lastQid = null){
  const fresh = fact.pool.filter((e) => keyOf(e) !== lastQid);
  return resolveQuestion(pick(fresh.length ? fresh : fact.pool, r), r);
}

/* ---------- which fact comes next ---------- */

/*
  progress: what she's learned across runs. missed lists facts she didn't get
  right on the first try, oldest first, until she does; lastSeen says when she
  last saw each fact, counted in stops (tick).
  runLog: this run's stops so far, [{ id, ok }], ok meaning right on the first try.
*/
export const newProgress = () => ({ missed: [], lastSeen: {}, tick: 0 });

export function pickFact(progress, runLog){
  const inRun = new Set(runLog.map((s) => s.id));
  const count = (id) => runLog.filter((s) => s.id === id).length;
  // 1. Missed earlier this run, at least two stops ago, not back yet.
  const back = runLog.find((s, i) => !s.ok && i <= runLog.length - 2 && count(s.id) === 1);
  if (back) return back.id;
  // 2. Missed in an earlier run.
  const old = progress.missed.find((id) => !inRun.has(id));
  if (old) return old;
  // 3. Not seen yet, in teaching order.
  const unseen = TEACH_ORDER.find((id) => !(id in progress.lastSeen) && !inRun.has(id));
  if (unseen) return unseen;
  // 4. The one seen longest ago.
  return TEACH_ORDER.filter((id) => !inRun.has(id)).sort((a, b) => progress.lastSeen[a] - progress.lastSeen[b])[0];
}

export function recordStop(progress, id, ok){
  const tick = progress.tick + 1;
  const missed = ok ? progress.missed.filter((x) => x !== id) : progress.missed.includes(id) ? progress.missed.slice() : [...progress.missed, id];
  return { missed, lastSeen: { ...progress.lastSeen, [id]: tick }, tick };
}

/* ---------- what the page hands the game engine ---------- */

const NIGHT_FLIGHT = {
  key: 'night-flight-v1',
  FACTS, TEACH_ORDER, factById, questionFor, pickFact, recordStop, newProgress,
};

export default NIGHT_FLIGHT;
