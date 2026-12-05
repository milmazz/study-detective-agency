// Run with: node --test
//
// Biscuit's Bake Sale Stand (games/math/bake-sale-stand.html): run the bake
// sale stall, where every customer brings one decimal job. The jobs are made up
// fresh each time, so the part that can be wrong without looking wrong is the
// maths: a total that is off by a regroup, an answer missing from its choices,
// a "pick TWO" with three right answers, a slip on Biscuit's tape that is
// secretly right. Every check here re-works the answer on its own, in whole
// cents, rather than trusting the generator's key. The day planner and the
// tip jar are held to the design (docs/superpowers/specs/2026-12-05-bake-sale-stand-design.md).

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rng, money, dec, readCents, FORBIDDEN, SKILLS, JOB_IDS,
} from '../assets/js/bake-sale-stand-problems.js';
import TUNING from '../assets/js/bake-sale-stand-tuning.js';

test('helpers: a typed amount is read the way a kid types it, in whole cents', () => {
  const reads = (text, cents) => assert.deepEqual(readCents(text), { cents }, `"${text}"`);
  reads('4.5', 450);
  reads('4.50', 450);
  reads('$4.50', 450);
  reads('$ 4.50', 450);
  reads('.75', 75);
  reads('4,50', 450);
  reads('12', 1200);
  reads('4.500', 450);
  reads('0.1', 10);
  reads('1,000', 100000);
  // More than two places that aren't zeros is not an amount of cents: graded wrong, not sent back.
  reads('4.505', null);
  for (const text of ['', '  ', '$', '.', 'abc', '4.5.1', '-2', '2 84', '1e2']) assert.ok(readCents(text).need, `"${text}" should be sent back`);
});

test('helpers: amounts are written from whole hundredths, never floats', () => {
  assert.equal(money(5), '$0.05');
  assert.equal(money(1234), '$12.34');
  assert.equal(money(20000), '$200.00');
  assert.equal(dec(370), '3.7');
  assert.equal(dec(370, 2), '3.70');
  assert.equal(dec(800), '8');
  assert.equal(dec(7), '0.07');
  assert.equal(dec(30), '0.3');
});

test('helpers: the guide’s and the quiz’s numbers are on the forbidden list', () => {
  for (const h of [14287, 538, 77, 371, 307, 60, 340, 260, 48]) assert.ok(FORBIDDEN.has(h), `${h}`);
  for (const h of [500, 2000, 0]) assert.ok(!FORBIDDEN.has(h), `whole amounts are fine: ${h}`);
  assert.deepEqual(Object.keys(SKILLS).sort(), ['add', 'compare', 'models', 'money', 'multi']);
  assert.deepEqual(JOB_IDS, ['ringUp', 'checkTape', 'makeChange', 'countPayment', 'biggerOrder', 'stockShelf', 'fillTrays']);
});

test('helpers: the seeded random source replays', () => {
  const a = rng(7), b = rng(7);
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
});

test('tuning: the numbers the design pins', () => {
  assert.equal(TUNING.customersPerDay, 8);
  assert.deepEqual(TUNING.tips, { first: 85, second: 45, shown: 20 });
  assert.equal(TUNING.dayBonus, 100);
  assert.equal(TUNING.receiptsKept, 5);
  for (const k of ['lineGap', 'arrive', 'cheer']) assert.ok(TUNING.waits[k] > 0, k);
});
