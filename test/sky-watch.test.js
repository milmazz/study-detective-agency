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
  CYCLE, PHASES, phaseIndex, litFraction, moonPath, moonSVG, MONTHS, SEASONS, seasonOf
} from '../assets/js/sky-math.js';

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
