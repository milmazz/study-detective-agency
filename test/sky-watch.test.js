// Run with: node --test
//
// Nova's Sky Watch draws the Moon and the year from code (assets/js/sky-math.js),
// and every widget, quiz figure and table on the page reads from it. A drawing
// can be wrong without looking wrong: a crescent lit on the left while it
// says "waxing", a table where the longest day falls in spring, a phase named
// "first quarter" while more than half is lit. This suite holds the module to
// the teacher's study guide.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CYCLE, PHASES, PHASE_DAY, phaseIndex, litFraction, moonPath, moonSVG, describeMoon, MONTHS, SEASONS, seasonOf
} from '../assets/js/sky-math.js';
import SKY_WATCH, { PREDICT_ROUNDS } from '../assets/js/sky-watch-content.js';
import { journalGraph } from '../assets/js/sky-watch-art.js';

test('the eight phases, in the study guide order', () => {
  assert.deepEqual(PHASES.map((p) => p.name), [
    'New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
    'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent',
  ]);
  assert.deepEqual(PHASES.map((p) => p.waxing), [null, true, true, true, null, false, false, false]);
  assert.equal(CYCLE, 29.5);
});

test('a night of the cycle gets the phase its shape shows', () => {
  const at = (day) => PHASES[phaseIndex(day)].name;
  assert.equal(at(0), 'New Moon');
  assert.equal(at(4), 'Waxing Crescent');
  assert.equal(at(7.4), 'First Quarter');
  assert.equal(at(11), 'Waxing Gibbous');
  assert.equal(at(14.75), 'Full Moon');
  assert.equal(at(18.5), 'Waning Gibbous');
  assert.equal(at(22.1), 'Last Quarter');
  assert.equal(at(26), 'Waning Crescent');
  assert.equal(at(29.4), 'New Moon');
  assert.equal(at(29.5 + 4), 'Waxing Crescent', 'the cycle repeats');
  // A quarter is half lit, a crescent less than half, a gibbous more.
  for (let d = 0; d < CYCLE; d += 0.25) {
    const k = litFraction(d), name = at(d);
    if (/Quarter/.test(name)) assert.ok(k >= 0.4 && k <= 0.6, `${name} at day ${d} is ${k} lit`);
    if (/Crescent/.test(name)) assert.ok(k > 0 && k < 0.4, `${name} at day ${d} is ${k} lit`);
    if (/Gibbous/.test(name)) assert.ok(k > 0.6 && k < 1, `${name} at day ${d} is ${k} lit`);
  }
  // Every phase shows up when you step through the cycle one night at a time.
  assert.equal(new Set(Array.from({ length: 30 }, (_, d) => phaseIndex(d))).size, 8);
});

test('the Moon grows on the right and shrinks on the left', () => {
  assert.equal(litFraction(0), 0);
  assert.equal(litFraction(14.75), 1);
  assert.equal(moonPath(50, 50, 40, 0), '', 'a new moon has no lit part');
  // The lit region starts at the top and sweeps round the outside edge to the
  // bottom. In SVG's y-down coordinates, sweep-flag 1 is clockwise on screen,
  // which from the top goes round the RIGHT side; 0 goes round the left.
  for (const d of [2, 4, 7.4, 11, 14]) assert.match(moonPath(50, 50, 40, d), /^M50 10A40 40 0 0 1 50 90/, `day ${d} (waxing) is lit on the right`);
  for (const d of [16, 18.5, 22.1, 26, 28]) assert.match(moonPath(50, 50, 40, d), /^M50 10A40 40 0 0 0 50 90/, `day ${d} (waning) is lit on the left`);
  assert.match(moonSVG(4), /^<svg[^>]*viewBox="0 0 100 100"/);
  assert.match(moonSVG(4, { label: 'A waxing crescent' }), /role="img" aria-label="A waxing crescent"/);
});

test('the year: summer is hottest with the longest days, winter the opposite', () => {
  assert.deepEqual(MONTHS.map((m) => m.m), ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
  assert.deepEqual(MONTHS.map((_, i) => seasonOf(i)), [
    'winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'fall', 'fall', 'fall', 'winter',
  ]);
  assert.deepEqual(SEASONS.map((s) => s.id), ['spring', 'summer', 'fall', 'winter']);
  const by = (k) => MONTHS.map((m) => m[k]);
  const max = (k) => MONTHS.reduce((a, m) => (m[k] > a[k] ? m : a));
  const min = (k) => MONTHS.reduce((a, m) => (m[k] < a[k] ? m : a));
  assert.equal(max('daylight').m, 'Jun');
  assert.equal(min('daylight').m, 'Dec');
  assert.equal(max('sun').m, 'Jun');
  assert.equal(min('sun').m, 'Dec');
  assert.equal(max('temp').season, 'summer');
  assert.equal(min('temp').season, 'winter');
  // Spring: warmer and longer every month. Fall: cooler and shorter.
  const rising = (k, from, to) => { for (let i = from; i < to; i++) assert.ok(MONTHS[i + 1][k] > MONTHS[i][k], `${k} should rise ${MONTHS[i].m} to ${MONTHS[i + 1].m}`); };
  const falling = (k, from, to) => { for (let i = from; i < to; i++) assert.ok(MONTHS[i + 1][k] < MONTHS[i][k], `${k} should fall ${MONTHS[i].m} to ${MONTHS[i + 1].m}`); };
  rising('daylight', 0, 5); falling('daylight', 5, 11);
  rising('temp', 1, 4); falling('temp', 8, 10);
  // Every summer month is hotter and longer than every winter month.
  for (const s of MONTHS.filter((m) => m.season === 'summer')) for (const w of MONTHS.filter((m) => m.season === 'winter')) {
    assert.ok(s.temp > w.temp && s.daylight > w.daylight && s.sun > w.sun, `${s.m} vs ${w.m}`);
  }
  // Realistic for central Texas: about 10 to 14 hours of daylight.
  assert.ok(min('daylight').daylight > 9.9 && max('daylight').daylight < 14.3, by('daylight').join(' '));
});

test('every "What comes next?" round follows the rule the page teaches', () => {
  // The remember box under the game: numbers going up is spring, so summer is
  // next; going down is fall, so winter is next. A round whose numbers break
  // that rule has two defensible answers, and the kid who follows the rule
  // gets marked wrong. Each round asks one of three things.
  const RULE = {
    next: { up: 'Summer', down: 'Winter' }, // which season comes next?
    now: { up: 'Spring', down: 'Fall' }, // which season are these months in?
    days: { up: 'Longer', down: 'Shorter' }, // longer or shorter days next month?
  };
  const trend = (months, k) => {
    const v = months.map((i) => MONTHS[i][k]);
    if (v.every((x, j) => j === 0 || x > v[j - 1])) return 'up';
    if (v.every((x, j) => j === 0 || x < v[j - 1])) return 'down';
    return 'up and down';
  };
  assert.ok(PREDICT_ROUNDS.length >= 6);
  for (const [n, R] of PREDICT_ROUNDS.entries()) {
    const where = `round ${n + 1} (${R.months.map((i) => MONTHS[i].m).join(', ')})`;
    assert.ok(R.kind in RULE, `${where}: unknown kind ${R.kind}`);
    const cols = R.show === 'table' ? R.cols : [R.show];
    const dirs = [...new Set(cols.map((k) => trend(R.months, k)))];
    assert.deepEqual(dirs.length, 1, `${where}: ${cols.map((k) => `${k} goes ${trend(R.months, k)}`).join(', ')}`);
    assert.ok(dirs[0] === 'up' || dirs[0] === 'down', `${where}: the ${cols.join(' and ')} go up and down`);
    const want = RULE[R.kind][dirs[0]];
    assert.match(R.opts[R.a], new RegExp(`\\b${want}$`), `${where}: the numbers go ${dirs[0]}, so the answer is ${want}, not ${R.opts[R.a]}`);
    // And the rule's answer is the true one for the real months.
    const last = R.months.at(-1), after = MONTHS[(last + 1) % 12];
    if (R.kind === 'now') assert.ok(R.months.every((i) => seasonOf(i) === want.toLowerCase()), `${where}: not all ${want.toLowerCase()} months`);
    if (R.kind === 'next') assert.equal(seasonOf(last), dirs[0] === 'up' ? 'spring' : 'fall', `${where}: these are not ${dirs[0] === 'up' ? 'spring' : 'fall'} months`);
    if (R.kind === 'days') assert.ok(dirs[0] === 'up' ? after.daylight > MONTHS[last].daylight : after.daylight < MONTHS[last].daylight, `${where}: ${after.name}'s days do not keep the pattern`);
  }
});

test('a moon put into words says how much is lit and on which side, as its phase does', () => {
  // What a screen reader hears in place of a moon drawing. The page teaches
  // a kid to read the shape: lit on the right is waxing, on the left waning;
  // a sliver is a crescent, half is a quarter, more than half is gibbous.
  for (let d = 0; d < CYCLE; d += 0.25) {
    const P = PHASES[phaseIndex(d)], words = describeMoon(d), where = `day ${d} (${P.name}): "${words}"`;
    if (P.waxing === true) assert.match(words, /lit on the right/, where);
    if (P.waxing === false) assert.match(words, /lit on the left/, where);
    if (/Crescent/.test(P.name)) assert.match(words, /^A sliver/, where);
    if (/Quarter/.test(P.name)) assert.match(words, /^Half/, where);
    if (/Gibbous/.test(P.name)) assert.match(words, /^More than half/, where);
    if (P.name === 'New Moon') assert.match(words, /^Dark/, where);
    if (P.name === 'Full Moon') assert.match(words, /^Fully lit/, where);
  }
  assert.equal(new Set(PHASE_DAY.map((d) => describeMoon(d))).size, 8, 'each phase sounds different');
});

test('the quiz moons tell a screen reader which side is lit', () => {
  // m4 asks for the names of five moon drawings. Each row's spoken name was
  // "Moon A" to "Moon E", with nothing about the shape to name.
  const m4 = SKY_WATCH.questions.find((q) => q.id === 'm4');
  for (const it of m4.items) {
    const name = it.labels[it.a];
    const side = /Waxing|First/.test(name) ? 'right' : /Waning|Last/.test(name) ? 'left' : null;
    assert.ok(side, `m4 has an answer this test does not know: ${name}`);
    assert.match(it.aria, new RegExp(`lit on the ${side}`), `"${it.aria}" is a ${name}`);
  }
});

test('a graph keeps its unit as written', () => {
  // The spoken label lowercased the whole title, unit and all: "(°f)".
  assert.match(journalGraph([0, 1, 2], 'temp'), /aria-label="[^"]*\(°F\)/);
});
