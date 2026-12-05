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
  planDay, comeback, noteJob, levelFor, makeProblem,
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

/* ---------- the jobs ---------- */

import { JOBS, makeMenu } from '../assets/js/bake-sale-stand-problems.js';

const DRAWS = 400;
const strip = (s) => String(s).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
/* A written decimal ("3.7", "$12.05", "8") as whole hundredths, read on its own here, not with the game's reader. */
function cents(s){
  const m = /^\$?(\d+)(?:\.(\d{1,2}))?$/.exec(String(s).trim());
  assert.ok(m, `not an amount: "${s}"`);
  return Number(m[1]) * 100 + (m[2] ? Number(m[2].padEnd(2, '0')) : 0);
}
const draws = (job, opt = {}, seed = 1) => { const r = rng(seed * 104729 + job.length); return Array.from({ length: DRAWS }, () => JOBS[job].gen(r, opt)); };

/* What every job of every kind must be. */
function wellFormed(p, where){
  assert.ok(['typed', 'mc', 'multi', 'change', 'order'].includes(p.kind), `${where}: kind ${p.kind}`);
  assert.ok(p.say && p.q && p.hint && p.worked, `${where}: needs words for the customer, a prompt, a hint and a worked answer`);
  assert.equal(JOBS[p.job].skill, SKILLS[JOBS[p.job].skill] ? JOBS[p.job].skill : null);
  assert.ok(Array.isArray(p.nums) && p.nums.length && p.nums.every(Number.isInteger), `${where}: its given numbers, in hundredths`);
  for (const h of p.nums) assert.ok(!FORBIDDEN.has(h), `${where}: ${dec(h)} is a study guide or quiz number`);
  if (p.kind === 'typed') assert.ok(Number.isInteger(p.answer) && p.answer >= 0, `${where}: typed answer ${p.answer}`);
  if (p.kind === 'mc' || p.kind === 'multi') {
    assert.equal(new Set(p.opts.map(strip)).size, p.opts.length, `${where}: two choices read the same: ${p.opts.map(strip)}`);
  }
  if (p.kind === 'mc') assert.ok(Number.isInteger(p.answer) && p.answer >= 0 && p.answer < p.opts.length, `${where}: answer out of range`);
  if (p.kind === 'multi') {
    assert.equal(p.answers.length, 2, `${where}: a pick-two job has exactly two right answers`);
    assert.ok(p.answers.every((a) => a >= 0 && a < p.opts.length) && p.answers[0] !== p.answers[1], `${where}: bad answers`);
  }
}
/* Column digits of hundredths: [hundredths, tenths, ones, tens, ...]. */
const digits = (h) => String(h).split('').reverse().map(Number);
/* Each column added on its own, the regrouped 1 forgotten. The leftmost column keeps its whole sum: nobody writes 6 + 5 as 1. */
function noCarrySum(a, b){
  const A = digits(a), B = digits(b), n = Math.max(A.length, B.length);
  let out = (A[n - 1] || 0) + (B[n - 1] || 0);
  for (let i = n - 2; i >= 0; i--) out = out * 10 + (((A[i] || 0) + (B[i] || 0)) % 10);
  return out;
}
function smallerFromBigger(a, b){
  const A = digits(a), B = digits(b), n = Math.max(A.length, B.length);
  let out = 0;
  for (let i = n - 1; i >= 0; i--) out = out * 10 + Math.abs((A[i] || 0) - (B[i] || 0));
  return out;
}
/* "2.7" lined up by its last digit is 27 hundredths. */
const lastDigitLined = (s) => Number(String(s).replace('.', ''));

test('ring it up: the total is the order, added in cents', () => {
  for (const lvl of [0, 1, 2]) for (const p of draws('ringUp', { lvl }, lvl + 1)) {
    wellFormed(p, `ringUp lvl ${lvl}`);
    assert.equal(p.kind, 'typed');
    assert.equal(p.unit, '$');
    const total = p.lines.reduce((s, l) => s + l.price * l.qty, 0);
    assert.equal(p.answer, total);
    assert.equal(p.sale, total);
    // The ticket shows every item with its price.
    for (const l of p.lines) assert.ok(strip(p.fig).includes(money(l.price)), `the ticket shows ${money(l.price)}`);
    const addends = p.lines.reduce((n, l) => n + l.qty, 0);
    if (lvl === 0) {
      assert.equal(addends, 2, 'a gentle order is two things');
      assert.ok(p.lines.every((l) => l.price <= 300), 'a gentle order is small');
    } else {
      assert.ok(addends === 2 || addends === 3);
      // Test level needs at least one regroup.
      const list = p.lines.flatMap((l) => Array(l.qty).fill(l.price));
      const h = list.reduce((s, x) => s + (x % 10), 0), t = list.reduce((s, x) => s + Math.floor(x / 10) % 10, 0) + Math.floor(h / 10);
      assert.ok(h >= 10 || t >= 10, `no regroup in ${list.map(money)}`);
    }
  }
});

test('ring it up: a menu mixes prices that end in a zero and prices that don’t', () => {
  const r = rng(11);
  for (let i = 0; i < 300; i++) {
    const m = makeMenu(r, i % 3);
    assert.equal(m.length, 6);
    assert.equal(new Set(m.map((x) => x.price)).size, 6, 'six different prices');
    assert.ok(m.filter((x) => x.price % 10 === 0).length >= 2 && m.filter((x) => x.price % 10).length >= 2, m.map((x) => money(x.price)).join(' '));
    assert.ok(m.every((x) => x.price % 100 && !FORBIDDEN.has(x.price)));
  }
});

test('check Biscuit’s tape: exactly two slips are right, and each wrong one is one of his two slips', () => {
  for (const p of draws('checkTape', { lvl: 2 })) {
    wellFormed(p, 'checkTape');
    assert.equal(p.kind, 'multi');
    assert.equal(p.opts.length, 4);
    const right = [];
    p.opts.forEach((o, i) => {
      const m = /^([\d.]+) ([+−]) ([\d.]+) = ([\d.]+)$/.exec(strip(o));
      assert.ok(m, `a slip reads "a + b = c": ${strip(o)}`);
      const [a, b, shown] = [cents(m[1]), cents(m[3]), cents(m[4])], add = m[2] === '+';
      const truth = add ? a + b : a - b;
      assert.ok(truth >= 0);
      // One number has two places and the other fewer, so the points matter.
      assert.ok([m[1], m[3]].some((s) => /\.\d\d$/.test(s)) && [m[1], m[3]].some((s) => !/\.\d\d$/.test(s)), strip(o));
      if (shown === truth) { right.push(i); return; }
      const shortIsA = !/\.\d\d$/.test(m[1]);
      const lined = add ? (shortIsA ? lastDigitLined(m[1]) + b : a + lastDigitLined(m[3])) : (shortIsA ? lastDigitLined(m[1]) - b : a - lastDigitLined(m[3]));
      const noRegroup = add ? noCarrySum(a, b) : smallerFromBigger(a, b);
      assert.ok(shown === lined || shown === noRegroup, `"${strip(o)}" is wrong, but not by lining up the last digits (${lined}) or skipping a regroup (${noRegroup})`);
    });
    assert.equal(right.length, 2, `exactly two right: ${p.opts.map(strip).join(' | ')}`);
    const fix = /fix/i.test(strip(p.q));
    const want = fix ? [0, 1, 2, 3].filter((i) => !right.includes(i)) : right;
    assert.deepEqual([...p.answers].sort(), want, p.q);
  }
});

import { gradeChange, PIECES } from '../assets/js/bake-sale-stand-problems.js';

/* A pile of money { f, b, q, d, n, p } counted here, in cents. */
const VALUE = { t: 1000, f: 500, b: 100, q: 25, d: 10, n: 5, p: 1 };
const count = (pile) => Object.entries(pile).reduce((s, [k, n]) => s + VALUE[k] * n, 0);

test('make change: the change is what was paid minus the order, and under $10', () => {
  for (const lvl of [1, 2]) for (const p of draws('makeChange', { lvl }, lvl)) {
    wellFormed(p, 'makeChange');
    assert.equal(p.kind, 'change');
    assert.ok([500, 1000, 2000].includes(p.paid), `paid with ${p.paid}`);
    if (lvl < 2) assert.ok(p.paid <= 1000);
    assert.equal(p.answer, p.paid - p.cost);
    assert.ok(p.answer >= 1 && p.answer <= 999 && p.answer % 100, `change ${p.answer} needs coins and fits the tray`);
    assert.ok(strip(p.say).includes(money(p.cost)) && strip(p.say + p.fig).includes(money(p.paid)), 'the customer says the order and the bill');
  }
});

test('make change: any mix worth the change is right, and nothing else', () => {
  assert.deepEqual(PIECES, { f: 500, b: 100, q: 25, d: 10, n: 5, p: 1 });
  const p = { answer: 50 };
  assert.deepEqual(gradeChange(p, ['d', 'd', 'd', 'd', 'd']), { ok: true, diff: 0 });
  assert.deepEqual(gradeChange(p, ['q', 'q']), { ok: true, diff: 0 });
  assert.deepEqual(gradeChange(p, ['q', 'd', 'd', 'p', 'p', 'p', 'p']), { ok: false, diff: -1 });
  assert.deepEqual(gradeChange(p, ['q', 'q', 'p']), { ok: false, diff: 1 });
  assert.deepEqual(gradeChange({ answer: 635 }, ['f', 'b', 'q', 'd']), { ok: true, diff: 0 });
  assert.deepEqual(gradeChange(p, []), { ok: false, diff: -50 });
});

test('count the payment: every kind re-counted in cents', () => {
  const seen = new Set();
  let fewestWins = 0;
  for (const p of draws('countPayment', { lvl: 2 })) {
    wellFormed(p, `countPayment ${p.variant}`);
    seen.add(p.variant);
    if (p.variant === 'pile') { assert.equal(p.kind, 'typed'); assert.equal(p.answer, count(p.pile)); }
    if (p.variant === 'left') { assert.equal(p.answer, count(p.pile) - p.cost); assert.ok(p.answer > 0); assert.ok(strip(p.say).includes(money(p.cost))); }
    if (p.variant === 'spent') { assert.equal(p.answer, 2000 - count(p.pile)); assert.ok(p.answer > 0); }
    if (p.variant === 'most') {
      assert.equal(p.kind, 'mc');
      assert.equal(p.opts.length, 3);
      const totals = p.purses.map((c) => c.reduce((s, x) => s + x, 0));
      const best = Math.max(...totals);
      assert.equal(totals.filter((t) => t === best).length, 1, 'one customer has the most');
      assert.equal(p.answer, totals.indexOf(best));
      assert.equal(strip(p.opts[p.answer]), p.names[p.answer]);
      const coins = p.purses.map((c) => c.length);
      assert.ok(coins[p.answer] <= Math.max(...coins.filter((_, i) => i !== p.answer)), 'the winner never simply has the most coins');
      if (coins[p.answer] === Math.min(...coins)) fewestWins++;
    }
  }
  assert.deepEqual([...seen].sort(), ['left', 'most', 'pile', 'spent']);
  assert.ok(fewestWins > 0, 'sometimes the fewest coins win');
});

test('bigger orders: every two-step story re-worked in cents', () => {
  const seen = new Set();
  for (const lvl of [1, 2]) for (const p of draws('biggerOrder', { lvl }, lvl + 5)) {
    wellFormed(p, `biggerOrder ${p.variant}`);
    seen.add(p.variant);
    if (p.variant === 'tip') {
      assert.equal(p.kind, 'typed');
      assert.ok([2000, 5000, 10000, 20000].includes(p.paid));
      assert.equal(p.answer, p.paid - (p.bill + p.tip));
      assert.ok(p.answer > 0);
      for (const a of [p.bill, p.tip, p.paid]) assert.ok(strip(p.say + p.fig).includes(money(a)), money(a));
    }
    if (p.variant === 'earned') {
      assert.equal(p.answer, p.earned - p.costs[0] - p.costs[1]);
      assert.ok(p.answer > 0);
    }
    if (p.variant === 'pitcher') {
      assert.equal(p.kind, 'mc');
      assert.equal(p.opts.length, 3);
      const vals = p.opts.map((o) => cents(strip(o).replace(/ L$/, '')));
      assert.equal(vals[p.answer], p.total - p.poured[0] - p.poured[1]);
      assert.ok(vals[p.answer] > 0);
      assert.ok(vals.includes(p.poured[0] + p.poured[1]), 'one choice stops after the first step');
      assert.equal(new Set(vals).size, 3);
    }
    if (p.variant === 'statements') {
      assert.equal(p.kind, 'multi');
      assert.equal(p.opts.length, 5);
      const price = p.prices;
      const truth = p.statements.map((s) => s.kind === 'total' ? s.claim === price.reduce((a, b) => a + b, 0)
        : s.kind === 'pair' ? s.claim === price[s.items[0]] + price[s.items[1]]
        : price[s.items[0]] > price[s.items[1]] + price[s.items[2]]);
      assert.deepEqual(truth.map((t, i) => (t ? i : -1)).filter((i) => i >= 0), [...p.answers].sort(), p.opts.map(strip).join(' | '));
      // Every amount a statement claims is printed in it.
      p.statements.forEach((s, i) => { if (s.kind !== 'more') assert.ok(strip(p.opts[i]).includes(money(s.claim))); });
      // No "more than combined" ties.
      for (const s of p.statements) if (s.kind === 'more') assert.notEqual(price[s.items[0]], price[s.items[1]] + price[s.items[2]]);
    }
  }
  assert.deepEqual([...seen].sort(), ['earned', 'pitcher', 'statements', 'tip']);
});

import { gradeOrder } from '../assets/js/bake-sale-stand-problems.js';

test('stock the shelf: the key puts the tags in order, and the traps are there', () => {
  const kinds = new Set();
  for (const p of draws('stockShelf', { lvl: 2 })) {
    wellFormed(p, 'stockShelf');
    kinds.add(p.variant);
    assert.equal(p.kind, 'order');
    assert.equal(p.items.length, 4);
    const vals = p.items.map((s) => cents(s.replace(/ lb$/, '')));
    assert.deepEqual(vals, p.values, 'the tags show their values');
    assert.equal(new Set(vals).size, 4);
    const sorted = [...vals].sort((a, b) => (p.dir === 'up' ? a - b : b - a));
    assert.deepEqual(p.answer.map((i) => vals[i]), sorted);
    assert.match(strip(p.q), p.dir === 'up' ? /least to greatest/i : /greatest to least/i);
    const wholes = vals.map((v) => Math.floor(v / 100));
    assert.ok(wholes.some((w, i) => wholes.indexOf(w) !== i), 'two tags tie until the tenths');
    assert.ok(!p.answer.every((a, i) => a === i), 'the tags don’t start in order');
    assert.deepEqual(gradeOrder(p, p.answer), { ok: true, inPlace: 4 });
    assert.equal(gradeOrder(p, [...p.answer].reverse()).ok, false);
  }
  assert.deepEqual([...kinds].sort(), ['prices', 'weights']);
});

test('fill the trays: each model question has exactly the right number of right answers', () => {
  const kinds = new Set();
  for (const p of draws('fillTrays', { lvl: 2 })) {
    wellFormed(p, `fillTrays ${p.variant}`);
    kinds.add(p.variant);
    if (p.variant === 'atLeast') {
      assert.equal(p.kind, 'multi');
      assert.ok(![60, 48].includes(p.threshold));
      assert.deepEqual(p.values.map((v, i) => (v >= p.threshold ? i : -1)).filter((i) => i >= 0), [...p.answers].sort());
      assert.deepEqual(p.opts.map(strip), ['Tray A', 'Tray B', 'Tray C', 'Tray D', 'Tray E'], 'the trays stay in order');
      assert.ok(p.values.some((v) => v < p.threshold && p.threshold - v <= 2), 'one tray sits just below');
    }
    if (p.variant === 'between') {
      assert.equal(p.kind, 'multi');
      const vals = p.opts.map((o) => cents(strip(o)));
      assert.deepEqual(vals.map((v, i) => (v > p.lo && v < p.hi ? i : -1)).filter((i) => i >= 0), [...p.answers].sort());
      const row = p.values;
      for (let i = 1; i < row.length; i++) assert.ok(row[i] > row[i - 1], 'the grids are in order');
    }
    if (p.variant === 'wrong') {
      assert.equal(p.kind, 'mc');
      assert.equal(p.models.length, 4);
      const vals = p.models.map(([f, r, c]) => f * 100 + r * 10 + c);
      assert.equal(new Set(vals).size, 4);
      assert.deepEqual(vals.map((v, i) => (v >= p.target ? i : -1)).filter((i) => i >= 0), [p.answer]);
      assert.ok(p.models.every(([f, r, c]) => r <= 9 && c <= 9));
    }
  }
  assert.deepEqual([...kinds].sort(), ['atLeast', 'between', 'wrong']);
});

/* ---------- the day planner ---------- */

const skillOf = (job) => JOBS[job].skill;
const skillCount = (plan) => plan.reduce((n, s) => ({ ...n, [skillOf(s.job)]: (n[skillOf(s.job)] || 0) + 1 }), {});
const FIVE = ['add', 'money', 'multi', 'compare', 'models'];

test('day planner: with nothing missed, the day is 2 add, 2 money, 1 of each other skill, and a free slot', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const plan = planDay([], 2 + (seed % 5), rng(seed));
    assert.equal(plan.length, TUNING.customersPerDay);
    const base = plan.filter((s) => s.why === 'base');
    assert.equal(base.length, 7);
    assert.deepEqual([...base.map((s) => s.job)].sort(), [...JOB_IDS].sort(), 'every job once');
    const free = plan.filter((s) => s.why === 'free');
    assert.equal(free.length, 1);
    assert.ok(JOB_IDS.includes(free[0].job));
    const n = skillCount(base);
    assert.deepEqual([n.add, n.money, n.multi, n.compare, n.models], [2, 2, 1, 1, 1]);
  }
});

test('day planner: missed types come early, and the day never loses a skill', () => {
  const orders = [[]];
  const grow = (prefix) => {
    if (prefix.length === 4) return;
    for (const j of JOB_IDS) if (!prefix.includes(j)) { orders.push([...prefix, j]); grow([...prefix, j]); }
  };
  grow([]);
  assert.ok(orders.length > 1000, 'every ordered pick of up to 4 types');
  let seed = 1;
  for (const missed of orders) {
    const plan = planDay(missed, 3, rng(seed++));
    assert.equal(plan.length, 8);
    const n = skillCount(plan);
    for (const s of FIVE) assert.ok(n[s] >= 1, `${missed} → ${plan.map((x) => x.job)} has ${s}`);
    const early = plan.slice(0, 4).map((s) => s.job);
    for (const job of missed.slice(0, 3)) assert.ok(early.includes(job), `${job} early in ${plan.map((x) => x.job)}`);
    if (missed.length) assert.equal(plan.filter((s) => s.why === 'free').length, 0, 'the free slot went to a missed type');
    for (const s of plan) assert.ok(JOB_IDS.includes(s.job));
  }
  // A save from an older version, or a typo, never breaks the day.
  const odd = planDay(['nope', 'ringUp', 'ringUp'], 3, rng(9));
  assert.equal(odd.length, 8);
  assert.ok(odd.slice(0, 4).some((s) => s.job === 'ringUp'));
});

test('day planner: day 1 opens with a gentle Ring it up, and it is test level by day 2', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const plan = planDay([], 1, rng(seed));
    assert.equal(plan[0].job, 'ringUp');
  }
  assert.equal(levelFor(1, 0), 0);
  for (let i = 1; i < 8; i++) assert.ok(levelFor(1, i) >= 1);
  for (let i = 0; i < 8; i++) assert.equal(levelFor(2, i), 2);
  assert.equal(levelFor(1, 7), 2, 'day 1 ends at test level');
  // The gentle one really is gentle: two lines, small prices.
  for (let seed = 1; seed <= 100; seed++) {
    const p = makeProblem('ringUp', rng(seed), { lvl: levelFor(1, 0) });
    assert.equal(p.job, 'ringUp');
    assert.equal(p.lines.length, 2);
  }
});

test('day planner: a miss comes back at least two customers later, never costing a skill', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed);
    const plan = planDay([], 2 + (seed % 3), r);
    const i = seed % 3; // customers 0, 1 or 2
    const job = plan[i].job;
    const log = plan.slice(0, i + 1).map((s, k) => ({ job: s.job, how: k === i ? (seed % 2 ? 'second' : 'shown') : 'first' }));
    const next = comeback(plan, log, i);
    assert.equal(next.length, 8);
    assert.deepEqual(next.slice(0, i + 2), plan.slice(0, i + 2), 'the next customer is already on the way');
    assert.ok(next.slice(i + 2).some((s) => s.job === job), `${job} comes back after ${i}`);
    const n = skillCount(next);
    for (const s of FIVE) assert.ok(n[s] >= 1, `still has ${s}`);
    assert.ok(plan !== next || plan.slice(i + 2).some((s) => s.job === job));
  }
  // A first try changes nothing; a miss on the last customers has nowhere to go.
  const plan = planDay([], 3, rng(4));
  const all = (how, i) => plan.slice(0, i + 1).map((s, k) => ({ job: s.job, how: k === i ? how : 'first' }));
  assert.deepEqual(comeback(plan, all('first', 2), 2), plan);
  assert.deepEqual(comeback(plan, all('shown', 6), 6), plan);
  assert.deepEqual(comeback(plan, all('shown', 7), 7), plan);
});

test('day planner: a comeback never replaces another comeback', () => {
  for (let seed = 1; seed <= 200; seed++) {
    let plan = planDay([], 3, rng(seed));
    const log = [];
    for (let i = 0; i < 8; i++) {
      log.push({ job: plan[i].job, how: 'shown' });
      plan = comeback(plan, log, i);
    }
    const n = skillCount(plan);
    for (const s of FIVE) assert.ok(n[s] >= 1);
    const backs = plan.filter((s) => s.why === 'comeback');
    for (const b of backs) assert.ok(JOB_IDS.includes(b.job));
  }
});

test('missed list: a miss is added once, oldest first, and a first try takes it off', () => {
  let m = [];
  m = noteJob(m, 'makeChange', 'second');
  m = noteJob(m, 'ringUp', 'shown');
  m = noteJob(m, 'makeChange', 'shown');
  assert.deepEqual(m, ['makeChange', 'ringUp']);
  m = noteJob(m, 'stockShelf', 'first');
  assert.deepEqual(m, ['makeChange', 'ringUp']);
  const before = m;
  m = noteJob(m, 'makeChange', 'first');
  assert.deepEqual(m, ['ringUp']);
  assert.deepEqual(before, ['makeChange', 'ringUp'], 'the old list is not changed');
});

test('makeProblem: every job, every level, makes a well-formed problem', () => {
  for (const job of JOB_IDS) for (const lvl of [0, 1, 2]) for (let seed = 1; seed <= 30; seed++) {
    const p = makeProblem(job, rng(seed), { lvl });
    assert.equal(p.job, job);
    wellFormed(p, `${job} lvl ${lvl} seed ${seed}`);
  }
});

/* ---------- progress: tips, shop, receipts, saves ---------- */

import {
  CATALOG, SLOTS, GIFTS, newSave, loadSave, tipFor, buy, wear, takeOff, finishDay, takeGift, rollGift,
} from '../assets/js/bake-sale-stand-progress.js';

test('progress: tips are 85, 45 and 20 cents, and never negative', () => {
  assert.equal(tipFor('first'), 85);
  assert.equal(tipFor('second'), 45);
  assert.equal(tipFor('shown'), 20);
  assert.equal(tipFor('nonsense'), 0);
});

test('progress: the shop has 8 outfits and 8 decorations, priced from the tuning file, and 4 gifts it never sells', () => {
  const sold = CATALOG.filter((c) => c.price > 0);
  assert.deepEqual(sold.map((c) => c.id).sort(), [
    'beret', 'bowtie', 'cherry-apron', 'cupcake-hat', 'flag-bunting', 'gingham-cloth', 'glitter-sign', 'hearts',
    'lanterns', 'lemon-awning', 'mint-awning', 'rainbow-apron', 'round-specs', 'scarf', 'stars', 'twinkle']);
  assert.equal(sold.filter((c) => c.shelf === 'outfit').length, 8);
  assert.equal(sold.filter((c) => c.shelf === 'stall').length, 8);
  assert.ok(sold.some((c) => c.slot === 'tablecloth'), 'a tablecloth among them');
  assert.equal(new Set(sold.map((c) => c.price)).size, 16, 'no two prices the same');
  for (const c of CATALOG) {
    assert.ok(SLOTS[c.shelf].includes(c.slot), `${c.id} sits in a ${c.shelf} slot`);
    if (c.price) {
      assert.equal(c.price, TUNING.prices[c.id]);
      assert.notEqual(c.price % 100, 0, 'a decimal price');
      assert.ok(c.price >= 200 && c.price <= 800 && Number.isInteger(c.price), `${c.id} costs ${c.price}`);
      assert.equal(c.gift, false);
    }
  }
  assert.deepEqual([...GIFTS].sort(), ['balloons', 'crown', 'medal', 'sparkle-cloth']);
  for (const id of GIFTS) {
    const c = CATALOG.find((x) => x.id === id);
    assert.ok(c && c.gift && c.price === 0 && !(id in TUNING.prices), `${id} is a gift, never for sale`);
  }
  assert.ok(TUNING.gift.chance > 0.25 && TUNING.gift.chance < 0.4, 'each day’s roll, before the day after a gift day is ruled out');
  assert.deepEqual(SLOTS.outfit, ['hat', 'neckwear', 'glasses', 'apron']);
  assert.deepEqual(SLOTS.stall, ['awning', 'bunting', 'lights', 'tablecloth', 'sign']);
  const cheapest = Math.min(...sold.map((c) => c.price));
  assert.ok(cheapest <= 8 * TUNING.tips.shown + TUNING.dayBonus, 'something is affordable after the worst first day');
});

test('progress: a gift can be worn once she has it, but never bought', () => {
  const s = { ...newSave(), tips: 5000 };
  const r = buy(s, 'crown');
  assert.equal(r.save, undefined);
  assert.equal(r.reason, 'unknown');
  assert.deepEqual(wear(s, 'crown'), s, 'not hers yet');
  const got = takeGift(s, 'crown');
  assert.equal(got.tips, 5000, 'a gift costs nothing');
  assert.deepEqual(takeGift(got, 'crown').owned, ['crown'], 'one copy');
  assert.equal(wear(got, 'crown').worn.hat, 'crown');
  assert.deepEqual(loadSave(JSON.stringify(wear(got, 'crown'))).worn, { hat: 'crown' }, 'a worn gift survives a reload');
  assert.deepEqual(takeGift(s, 'beret').owned, [], 'only gifts are given');
});

test('progress: a new save wears the chef hat and owns nothing to buy', () => {
  const s = newSave();
  assert.equal(s.tips, 0);
  assert.equal(s.days, 0);
  assert.deepEqual(s.owned, []);
  assert.equal(s.worn.hat, 'chef-hat');
  assert.deepEqual(s.missed, []);
  assert.deepEqual(s.receipts, []);
  assert.equal(s.today, null);
});

test('progress: buying prints a register tape, and too little or twice changes nothing', () => {
  const s = { ...newSave(), tips: 300 };
  const got = buy(s, 'beret');
  assert.deepEqual(got.tape, { before: 300, price: 235, after: 65 });
  assert.equal(got.save.tips, 65);
  assert.deepEqual(got.save.owned, ['beret']);
  assert.equal(s.tips, 300, 'the old save is not changed');
  const again = buy(got.save, 'beret');
  assert.equal(again.reason, 'owned');
  assert.equal(again.save, undefined);
  const poor = buy(got.save, 'stars');
  assert.equal(poor.need, TUNING.prices.stars - 65);
  assert.equal(buy(s, 'nope').reason, 'unknown');
  assert.equal(poor.reason, 'short');
});

test('progress: wearing one thing per slot, and taking it off', () => {
  let s = { ...newSave(), tips: 1000 };
  s = buy(s, 'beret').save;
  s = wear(s, 'beret');
  assert.equal(s.worn.hat, 'beret');
  s = wear(s, 'stars');
  assert.equal(s.worn.glasses, undefined, 'only what is owned');
  s = wear(s, 'chef-hat');
  assert.equal(s.worn.hat, 'chef-hat', 'the free chef hat is always there');
  s = takeOff(s, 'hat');
  assert.equal(s.worn.hat, undefined);
  s = buy(s, 'hearts').save;
  s = wear(s, 'hearts');
  assert.equal(s.worn.bunting, 'hearts');
});

test('progress: a day ends with the bonus, and five receipts are kept', () => {
  let s = newSave();
  for (let d = 1; d <= 6; d++) {
    s = { ...s, tips: s.tips + 400 };
    s = finishDay(s, { day: d, rows: [{ who: 'Pip', job: 'ringUp', how: 'first' }], tips: 400 });
  }
  assert.equal(s.days, 6);
  assert.equal(s.tips, 6 * (400 + TUNING.dayBonus));
  assert.equal(s.receipts.length, TUNING.receiptsKept);
  assert.deepEqual(s.receipts.map((x) => x.day), [6, 5, 4, 3, 2], 'newest first');
  assert.equal(s.receipts[0].bonus, TUNING.dayBonus);
  assert.equal(s.today, null, 'the day in progress is cleared');
});

test('progress: a save round-trips, and a broken one never breaks the game', () => {
  let s = { ...newSave(), tips: 1234 };
  s = buy(s, 'twinkle').save;
  s = wear(s, 'twinkle');
  s = { ...s, missed: ['makeChange'], today: { plan: [{ job: 'ringUp', why: 'base' }], log: [], i: 0 } };
  s = finishDay({ ...s }, { day: 1, rows: [], tips: 0 });
  s = { ...s, today: { plan: Array.from({ length: 8 }, () => ({ job: 'ringUp', why: 'base' })), log: [{ job: 'ringUp', how: 'second', who: 'Pip' }], tips: 45, sold: 512 } };
  assert.deepEqual(loadSave(JSON.stringify(s)), s);
  for (const raw of [null, '', 'garbage', '[]', '42', '{"v":1,"owned":["nope"],"tips":"x"}',
    '{"v":1,"tips":-50,"worn":{"hat":"stars","glasses":"stars"},"days":"x","receipts":"no"}',
    '{"v":1,"today":{"plan":[{"job":"nope"}],"log":[]},"missed":["nope","ringUp"]}']) {
    const got = loadSave(raw);
    assert.equal(typeof got.tips, 'number', raw);
    assert.ok(got.tips >= 0 && Number.isInteger(got.tips), raw);
    assert.ok(Array.isArray(got.owned) && got.owned.every((id) => CATALOG.some((c) => c.id === id)), raw);
    assert.ok(Number.isInteger(got.days) && got.days >= 0, raw);
    assert.ok(Array.isArray(got.receipts), raw);
    assert.ok(Array.isArray(got.missed) && got.missed.every((j) => JOB_IDS.includes(j)), raw);
    for (const [slot, id] of Object.entries(got.worn)) {
      const item = CATALOG.find((c) => c.id === id);
      assert.ok(item && item.slot === slot && (item.price === 0 || got.owned.includes(id)), `${raw}: ${slot}=${id}`);
    }
    assert.ok(got.today === null || got.today.plan.length === TUNING.customersPerDay, raw);
  }
  assert.deepEqual(loadSave('{"v":1,"today":{"plan":[{"job":"nope"}],"log":[]},"missed":["nope","ringUp"]}').missed, ['ringUp']);
});

/* ---------- sound ---------- */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VOICE, SFX } from '../assets/js/bake-sale-stand-voice.js';

test('sound: every line the game says has its words on screen and its sound file', () => {
  const engine = fs.readFileSync(path.join(import.meta.dirname, '..', 'assets/js/bake-sale-stand.js'), 'utf8');
  const named = new Set([...engine.matchAll(/'([bd]_[a-z0-9]+)'/g), ...engine.matchAll(/VOICE\.([bd]_[a-z0-9]+)/g)].map((m) => m[1]));
  assert.ok(named.size >= 20, `the engine names ${named.size} lines`);
  for (const id of named) {
    const v = VOICE[id];
    assert.ok(v, `${id} has no line`);
    assert.ok(['dottie', 'biscuit'].includes(v.who), id);
    assert.ok(v.text.trim() && !/\[/.test(v.text), `${id}: the shown text`);
    assert.ok(Array.isArray(v.words) && v.words.length, `${id}: word timings`);
    assert.ok(v.url && fs.existsSync(fileURLToPath(v.url)), `${id}: no sound file`);
  }
  for (const [id, url] of Object.entries(SFX)) assert.ok(url && fs.existsSync(fileURLToPath(url)), `sound effect ${id}`);
  assert.deepEqual(Object.keys(SFX).sort(), ['bell', 'cheer', 'coins', 'register']);
});

/* ---------- found in the final review ---------- */

test('fill the trays: no choice for the empty spot equals a tray already in the row', () => {
  let n = 0;
  for (const p of draws('fillTrays', { lvl: 2 }, 7)) {
    if (p.variant !== 'between') continue;
    n++;
    const vals = p.opts.map((o) => cents(strip(o)));
    for (const v of vals) assert.ok(!p.values.includes(v), `${strip(p.opts.join(', '))} offers a tray in the row ${p.values}: it fits “in order” and would be a third right answer`);
  }
  assert.ok(n > 30, 'too few between draws');
});

test('stock the shelf: the hint only talks about numbers the way the tags show them', () => {
  for (const p of draws('stockShelf', { lvl: 2 }, 3)) {
    if (p.variant === 'prices') assert.doesNotMatch(p.hint, /Write /, `price tags already show two places: ${p.items}`);
    for (const m of p.hint.matchAll(/Write ([\d.]+) as/g)) assert.ok(p.items.some((t) => t.startsWith(m[1] + ' ')), `the hint names ${m[1]}, not on a tag: ${p.items}`);
  }
});

test('progress: a broken receipt or an unknown job in a full day never reaches the page', () => {
  const plan = Array.from({ length: 8 }, () => ({ job: 'ringUp', why: 'base' }));
  plan[5] = { job: 'nope', why: 'base' };
  const raw = JSON.stringify({ v: 1, today: { plan, log: [] }, receipts: [
    null, 'x', { rows: 'no' },
    { day: 'two', rows: [null, { job: 'nope', how: 'first', who: 'Fig' }, { job: 'ringUp', how: 'later', who: 'Fig' }, { job: 'makeChange', how: 'second', who: 'Fig' }] },
    { day: 1, rows: [{ job: 'ringUp', how: 'first', who: 'Tofu' }], tips: 'x', bonus: 100 },
  ] });
  const got = loadSave(raw);
  assert.equal(got.today, null, 'a plan naming an unknown job is dropped');
  assert.equal(got.receipts.length, 2);
  for (const rc of got.receipts) {
    assert.ok(Number.isInteger(rc.day) && rc.day >= 1, `day ${rc.day}`);
    assert.ok(Number.isInteger(rc.tips) && Number.isInteger(rc.bonus));
    for (const row of rc.rows) {
      assert.ok(JOB_IDS.includes(row.job) && ['first', 'second', 'shown'].includes(row.how) && typeof row.who === 'string', JSON.stringify(row));
    }
  }
  assert.deepEqual(got.receipts[0].rows.map((r) => r.job), ['makeChange']);
});

/* ---------- found in the review of the first build ---------- */

import { workedColumns, NAMES } from '../assets/js/bake-sale-stand-problems.js';

/* Every column sum inside a worked answer, re-added here: the sentence a screen reader hears, each step's own arithmetic, and the last line. */
function checkColumns(html, where){
  let blocks = 0;
  for (const blk of String(html).split('<div class="colwork">').slice(1)) {
    blocks++;
    const said = /<p class="vh">([^<]*)<\/p>/.exec(blk)[1];
    const m = /^(.*) equals ([\d.]+)\.$/.exec(said);
    assert.ok(m, `${where}: "${said}"`);
    const plus = / plus /.test(said), parts = m[1].split(/ plus | minus /).map(cents), res = cents(m[2]);
    assert.equal(res, plus ? parts.reduce((a, b) => a + b, 0) : parts[0] - parts[1], `${where}: ${said}`);
    const steps = [...blk.matchAll(/<li>(.*?)<\/li>/g)].map((x) => strip(x[1]));
    assert.match(steps[0], /^Line up the decimal points/, where);
    assert.ok(steps.at(-1).includes(dec(res, 2)), `${where}: the last step shows ${dec(res, 2)}: ${steps.at(-1)}`);
    for (const s of steps.slice(1, -1)) {
      if (plus) {
        const a = /^\w+: ([\d +]+?)(?: \+ (\d+) regrouped)? = (\d+)\. Write (\d)(?:, regroup (\d+) into the \w+)?\.$/.exec(s);
        assert.ok(a, `${where}: can't read the step "${s}"`);
        const sum = a[1].split(' + ').reduce((t, d) => t + Number(d), 0) + Number(a[2] || 0);
        assert.equal(Number(a[3]), sum, `${where}: ${s}`);
        if (a[5] !== undefined) { assert.equal(Number(a[4]), sum % 10, s); assert.equal(Number(a[5]), Math.floor(sum / 10), s); }
      } else {
        const b = /^\w+: (\d+) − (\d+)(?:\? Not enough\. Regroup[^:]*: (\d+) − (\d+))? = (\d+)\./.exec(s);
        assert.ok(b, `${where}: can't read the step "${s}"`);
        const [top, under] = b[3] !== undefined ? [Number(b[3]), Number(b[4])] : [Number(b[1]), Number(b[2])];
        assert.equal(top - under, Number(b[5]), `${where}: ${s}`);
        assert.ok(top >= under, `${where}: ${s}`);
      }
    }
  }
  return blocks;
}

test('worked answers: every column sum re-adds, step by step', () => {
  const r = rng(99);
  let blocks = 0;
  for (let k = 0; k < 3000; k++) {
    const a = 1 + Math.floor(r() * 20000), b = 1 + Math.floor(r() * 20000), c = 1 + Math.floor(r() * 3000);
    blocks += checkColumns(workedColumns([Math.max(a, b), Math.min(a, b)], '-'), `${a} − ${b}`);
    blocks += checkColumns(workedColumns([a, b], '+'), `${a} + ${b}`);
    blocks += checkColumns(workedColumns([a % 3000, c, c], '+'), `${a % 3000} + ${c} + ${c}`);
  }
  for (const job of JOB_IDS) for (const lvl of [0, 1, 2]) for (let seed = 1; seed <= 300; seed++) {
    blocks += checkColumns(makeProblem(job, rng(seed * 31 + lvl), { lvl }).worked, `${job} ${seed}`);
  }
  assert.ok(blocks > 9000, 'the column sums were found');
});

test('worked answers: the answer is in it, and a hint never gives a typed answer away', () => {
  for (const job of JOB_IDS) for (const lvl of [0, 1, 2]) for (let seed = 1; seed <= 400; seed++) {
    const p = makeProblem(job, rng(seed * 31 + lvl), { lvl, who: 'Pip' });
    const worked = strip(p.worked), where = `${job} ${seed} lvl ${lvl}`;
    if (p.kind === 'typed') assert.ok(worked.includes(p.unit === '$' ? money(p.answer) : dec(p.answer, 2)), `${where}: ${worked}`);
    if (p.kind === 'change') assert.ok(worked.includes(money(p.answer)), `${where}: ${worked}`);
    if (p.kind === 'mc') assert.ok(worked.includes(strip(p.opts[p.answer])), `${where}: ${strip(p.opts[p.answer])} is not in: ${worked}`);
    if (p.kind === 'multi' && job !== 'checkTape') for (const a of p.answers) assert.ok(worked.includes(strip(p.opts[a])), `${where}: ${strip(p.opts[a])} is not in: ${worked}`);
    if (job === 'checkTape') assert.equal((worked.match(/✔ right/g) || []).length, 2, `${where}: ${worked}`);
    if (p.kind === 'typed') assert.ok(!strip(p.hint).includes(dec(p.answer, 2)), `${where}: the hint gives it away: ${strip(p.hint)}`);
  }
});

test('worked answers: "fill the empty places with zeros" only when a number was shown short', () => {
  // Prices are always written with two places: nothing to fill.
  assert.doesNotMatch(workedColumns([160, 140], '+'), /Fill the empty places/);
  assert.doesNotMatch(workedColumns([1000, 580], '-'), /Fill the empty places/);
  // Liters are written the short way (0.9), so the zero has to be filled in.
  assert.match(workedColumns([63, 90], '+', true), /Fill the empty places with zeros: 0\.63, 0\.90/);
  assert.doesNotMatch(workedColumns([63, 94], '+', true), /Fill the empty places/);
  for (const job of ['ringUp', 'makeChange']) for (let seed = 1; seed <= 100; seed++) {
    assert.doesNotMatch(makeProblem(job, rng(seed), { lvl: 2 }).worked, /Fill the empty places/, job);
  }
});

test('words: one strip, one column, one liter; never "1 columns"', () => {
  for (const job of JOB_IDS) for (let seed = 1; seed <= 1500; seed++) {
    const p = makeProblem(job, rng(seed * 7 + 3), { lvl: 2 });
    const all = strip([p.say, p.q, p.hint, p.worked, p.fig || ''].join(' '));
    assert.doesNotMatch(all, /(^|[^\d.])1 (strips|columns|squares|tenths|hundredths|liters)\b/, `${job} ${seed}`);
    assert.doesNotMatch(all, /(^|[^\d.])0 (strips|columns)\b/, `${job} ${seed}`);
    assert.doesNotMatch(all, /\d\.\d+ liter\b/, `${job} ${seed}`);
  }
});

test('bigger orders: a tip is a tip, not more than about a quarter of the order', () => {
  let seen = 0;
  for (const p of draws('biggerOrder', { lvl: 2 }, 5)) {
    if (p.tip === undefined) continue;
    seen++;
    assert.ok(p.tip >= 100 && p.tip <= Math.max(250, p.bill / 4 + 50), `a ${money(p.tip)} tip on a ${money(p.bill)} order`);
  }
  assert.ok(seen > 20, 'party orders were drawn');
});

test('count the payment: the customer at the counter is one of the three with a purse', () => {
  let seen = 0;
  for (let seed = 1; seed <= 600; seed++) {
    const who = NAMES[seed % NAMES.length];
    const p = makeProblem('countPayment', rng(seed), { lvl: 2, who });
    if (!p.names) continue;
    seen++;
    assert.equal(new Set(p.names).size, 3);
    assert.ok(p.names.includes(who), `${who} says "we all" but the purses are ${p.names}`);
  }
  assert.ok(seen > 20, 'purse jobs were drawn');
  // No customer given (a test, an old caller): still three different names.
  for (let seed = 1; seed <= 200; seed++) {
    const p = makeProblem('countPayment', rng(seed), { lvl: 2 });
    if (p.names) assert.equal(new Set(p.names).size, 3);
  }
});

const jobsOf = (plan) => [...new Set(plan.map((s) => s.job))].sort();
const ALL_JOBS = [...JOB_IDS].sort();

test('day planner: every one of the seven jobs is in the day, missed types or not', () => {
  let seed = 1;
  for (const a of JOB_IDS) for (const b of [null, ...JOB_IDS]) for (const c of [null, ...JOB_IDS]) {
    const missed = [...new Set([a, b, c].filter(Boolean))];
    for (const day of [1, 2, 5]) {
      const plan = planDay(missed, day, rng(seed++));
      assert.equal(plan.length, 8);
      assert.deepEqual(jobsOf(plan), ALL_JOBS, `missed ${missed} → ${plan.map((s) => s.job)}`);
      if (missed.length <= 1) for (let k = 1; k < 8; k++) assert.ok(plan[k].job !== plan[k - 1].job, `the same job twice in a row: ${plan.map((s) => s.job)}`);
      if (day === 1) assert.equal(plan[0].job, 'ringUp', 'day 1 opens with a Ring it up');
    }
  }
});

test('day planner: one miss in a day costs no job, because the comeback takes the doubled one', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const missed = seed % 3 === 0 ? [JOB_IDS[seed % 7]] : [];
    const plan = planDay(missed, 2, rng(seed));
    for (const i of [0, 1, 2, 3, 4, 5]) {
      const log = plan.slice(0, i + 1).map((s, k) => ({ job: s.job, how: k === i ? 'shown' : 'first' }));
      const next = comeback(plan, log, i);
      assert.deepEqual(jobsOf(next), ALL_JOBS, `a miss on ${plan[i].job} at ${i}: ${plan.map((s) => s.job)} → ${next.map((s) => s.job)}`);
    }
  }
});

test('day planner: a job the last day never got to comes first today, and a comeback leaves it alone', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const owed = [JOB_IDS[seed % 7]];
    const plan = planDay([], 3, rng(seed), owed);
    assert.equal(plan[0].job, owed[0], `${owed} is owed: ${plan.map((s) => s.job)}`);
    // Two misses today: whatever gets dropped, it is not the job that was already dropped yesterday.
    let p = plan;
    const log = [];
    for (let i = 0; i < 8; i++) {
      log.push({ job: p[i].job, how: i === 1 || i === 2 ? 'shown' : 'first' });
      p = comeback(p, log, i, owed);
    }
    assert.ok(p.some((s) => s.job === owed[0]), `${owed} was dropped two days running: ${p.map((s) => s.job)}`);
  }
  // Junk in the save never breaks the day.
  assert.equal(planDay([], 3, rng(1), ['nope', 7, null]).length, 8);
  assert.equal(planDay([], 3, rng(1), 'nope').length, 8);
});

test('progress: the day’s receipt says which jobs no customer brought, and the save keeps them', () => {
  const rows = ['ringUp', 'checkTape', 'ringUp', 'stockShelf', 'fillTrays', 'biggerOrder', 'checkTape', 'makeChange'].map((job) => ({ job, how: 'first', who: 'Fig' }));
  const s = finishDay({ ...newSave(), today: {} }, { day: 1, rows, tips: 0, sold: 0 });
  assert.deepEqual(s.owed, ['countPayment']);
  assert.deepEqual(loadSave(JSON.stringify(s)).owed, ['countPayment']);
  assert.deepEqual(newSave().owed, []);
  assert.deepEqual(loadSave(JSON.stringify({ ...s, owed: ['nope', 'makeChange', 'makeChange', 3] })).owed, ['makeChange']);
  assert.deepEqual(loadSave(JSON.stringify({ ...s, owed: 'x' })).owed, []);
});

test('a day’s menu: every Ring it up order comes off it, at that day’s prices, and one is always found', () => {
  for (let seed = 1; seed <= 150; seed++) for (const day of [1, 2]) {
    const menu = makeMenu(rng(seed), day >= 2 ? 2 : 1);
    for (let i = 0; i < 8; i++) {
      const r0 = rng((seed + (i + 1) * 0x9E3779B1) >>> 0);
      let draws = 0;
      const r = () => { assert.ok(++draws < 200000, `no order found on the menu: seed ${seed}, day ${day}, customer ${i + 1}`); return r0(); };
      const p = makeProblem('ringUp', r, { lvl: levelFor(day, i), menu, who: NAMES[i] });
      for (const l of p.lines) assert.ok(menu.some((m) => m.id === l.id && m.price === l.price), `${l.one} at ${money(l.price)} is not on the day's menu`);
    }
  }
});

/* ---------- PR 2: gift days ---------- */

test('gift days: about one day in four, never two in a row, never the first or last customer', () => {
  const r = rng(2026);
  let s = newSave(), gifts = 0, prev = false;
  const N = 3000;
  for (let d = 0; d < N; d++) {
    const g = rollGift(s, r);
    if (g) {
      gifts++;
      assert.ok(!prev, `two gift days in a row (day ${d + 1})`);
      assert.ok(Number.isInteger(g.at) && g.at >= 1 && g.at <= 6, `gift at customer ${g.at + 1}`);
      assert.ok(GIFTS.includes(g.id));
    }
    prev = !!g;
    s = finishDay({ ...s, today: { plan: [], log: [], tips: 0, sold: 0, gift: g ? { ...g, opened: false } : null } }, { day: d + 1, rows: [], tips: 0 });
  }
  const share = gifts / N;
  assert.ok(share > 0.22 && share < 0.29, `gift days: ${share}`);
});

test('gift days: never a gift she already has, and none once she has all four', () => {
  const r = rng(7);
  let s = { ...newSave(), days: 3, lastGiftDay: -1 };
  const seen = new Set();
  for (let k = 0; k < 400 && seen.size < 4; k++) {
    const g = rollGift(s, r);
    if (!g) continue;
    assert.ok(!s.owned.includes(g.id), `${g.id} again`);
    seen.add(g.id);
    s = takeGift(s, g.id);
  }
  assert.equal(seen.size, 4);
  for (let k = 0; k < 200; k++) assert.equal(rollGift(s, r), null);
  assert.equal(rollGift({ ...newSave(), days: 4, lastGiftDay: 4 }, () => 0), null, 'the day after a gift day');
  assert.ok(rollGift({ ...newSave(), days: 4, lastGiftDay: 3 }, () => 0), 'two days after');
});

test('gift days: a save from before gifts loads, and a broken gift is dropped, not the day', () => {
  const old = { v: 1, tips: 300, owned: ['beret'], worn: { hat: 'beret' }, days: 2, missed: [], receipts: [], today: null, muted: false };
  const got = loadSave(JSON.stringify(old));
  assert.equal(got.lastGiftDay, -1);
  assert.deepEqual(got.owned, ['beret']);
  assert.equal(newSave().lastGiftDay, -1);
  const plan = Array.from({ length: 8 }, () => ({ job: 'ringUp', why: 'base' }));
  const day = (gift) => loadSave(JSON.stringify({ ...old, lastGiftDay: 'x', today: { plan, log: [], tips: 0, sold: 0, gift } }));
  assert.equal(day({ at: 3, id: 'nope', opened: false }).today.gift, null);
  assert.equal(day({ at: 9, id: 'crown', opened: false }).today.gift, null);
  assert.equal(day('crown').today.gift, null);
  assert.deepEqual(day({ at: 3, id: 'crown', opened: true }).today.gift, { at: 3, id: 'crown', opened: true });
  assert.equal(day(undefined).today.plan.length, 8, 'the day stays');
  assert.equal(day(undefined).lastGiftDay, -1);
  const done = finishDay({ ...got, today: { plan, log: [], tips: 0, sold: 0, gift: { at: 2, id: 'medal', opened: true } } }, { day: 3, rows: [], tips: 0 });
  assert.equal(done.lastGiftDay, 3);
  assert.equal(finishDay({ ...got, today: { plan, log: [], tips: 0, sold: 0, gift: null } }, { day: 3, rows: [], tips: 0 }).lastGiftDay, -1);
});

test('shop: no price is a number from the study guide or the quiz', () => {
  // The register tape works each purchase out in front of her, so a price is a decimal she reads.
  for (const [id, price] of Object.entries(TUNING.prices)) assert.ok(!FORBIDDEN.has(price), `${id} costs ${price}¢, a number from the study guide or the quiz`);
});

test('reading a save: an unopened gift she already owns is dropped, so no box announces nothing', () => {
  const plan = Array.from({ length: TUNING.customersPerDay }, () => ({ job: 'ringUp', why: 'base' }));
  const today = (gift) => ({ plan, log: [{ job: 'ringUp', how: 'first', who: 'Fig' }, { job: 'ringUp', how: 'first', who: 'Tofu' }], tips: 0, sold: 0, gift });
  const owns = { ...newSave(), owned: ['crown'] };
  assert.equal(loadSave(JSON.stringify({ ...owns, today: today({ at: 1, id: 'crown', opened: false }) })).today.gift, null);
  assert.deepEqual(loadSave(JSON.stringify({ ...owns, today: today({ at: 1, id: 'crown', opened: true }) })).today.gift, { at: 1, id: 'crown', opened: true }, 'an opened gift stays: it is what she got today');
  assert.deepEqual(loadSave(JSON.stringify({ ...owns, today: today({ at: 1, id: 'medal', opened: false }) })).today.gift, { at: 1, id: 'medal', opened: false });
  assert.deepEqual(loadSave(JSON.stringify({ ...owns, today: today({ at: 1, id: 'medal', opened: false }) })).owned, ['crown'], 'nothing she owns is lost');
});

import { biscuitSVG, stallSVG, itemSVG, giftBoxSVG } from '../assets/js/bake-sale-stand-art.js';

test('art: every item is drawn where it goes, and has a shop picture', () => {
  for (const c of CATALOG) {
    if (c.shelf === 'outfit') {
      assert.match(biscuitSVG({ [c.slot]: c.id }), new RegExp(`data-worn="${c.id}"`), `${c.id} on Biscuit`);
      assert.match(stallSVG({ [c.slot]: c.id }), new RegExp(`data-worn="${c.id}"`), `${c.id} on Biscuit at the stall`);
    } else {
      const s = stallSVG({ [c.slot]: c.id });
      assert.match(s, new RegExp(`data-part="${c.id}"`), `${c.id} on the stall`);
      if (c.slot === 'tablecloth') assert.doesNotMatch(s, /plain-cloth/, `${c.id} replaces the plain cloth`);
      if (c.slot === 'awning') assert.doesNotMatch(s, /plain-awning/, `${c.id} replaces the plain awning`);
    }
    const icon = itemSVG(c.id);
    assert.match(icon, /^<svg [^>]*viewBox="-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+"/, `${c.id} has a shop picture`);
    assert.ok(icon.length > 200, `${c.id}'s picture is empty`);
  }
  assert.match(stallSVG({}), /plain-cloth/);
  assert.match(giftBoxSVG(), /^<svg /);
});

test('art: both buntings hang on the counter front, drawn over the counter so they show', () => {
  // Hung at head height they crossed Biscuit's face; drawn before the counter they hid behind it.
  for (const id of ['hearts', 'flag-bunting']) {
    const s = stallSVG({ bunting: id });
    const at = s.indexOf(`data-part="${id}"`), counter = s.indexOf('y="160" width="276" height="64"');
    assert.ok(counter > 0, 'the counter was not found in the stall');
    assert.ok(at > counter, `${id} is drawn before the counter, so the counter covers it`);
    assert.match(s.slice(at, at + 120), /<path d="M40 194q/, `${id}: the string runs along the counter front`);
  }
});

/*
  Can an item be seen? These tests read shapes, not source text: every rect,
  circle, ellipse and path is parsed into its bounding box (a path's box takes
  out along its curves), and attributes are read by name in any order.
*/
const INK = '#3A2233', COUNTER_TOP = 160, AWNING_TIPS = 74, SIGN_BOTTOM = 34;
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
function pathBox(d){
  const nums = (s) => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);
  let x = 0, y = 0, sx = 0, sy = 0;
  const xs = [], ys = [], at = (px, py) => { xs.push(px); ys.push(py); };
  for (const [, c, args] of d.matchAll(/([MLHVQCZmlhvqcz])([^MLHVQCZmlhvqcz]*)/g)) {
    const n = nums(args), rel = c === c.toLowerCase(), C = c.toUpperCase();
    const step = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, Z: 0 }[C];
    if (C === 'Z') { x = sx; y = sy; continue; }
    for (let i = 0; i < n.length; i += step) {
      const a = n.slice(i, i + step), ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === 'H') { x = a[0] + (rel ? x : 0); at(x, y); continue; }
      if (C === 'V') { y = a[0] + (rel ? y : 0); at(x, y); continue; }
      const p = [[x, y]];
      for (let k = 0; k < step; k += 2) p.push([a[k] + ox, a[k + 1] + oy]);
      if (C === 'Q' || C === 'C') {
        // Points along the curve (de Casteljau), not its control points, which stand off it.
        for (let t = 0; t <= 1; t += 1 / 64) {
          let q = p;
          while (q.length > 1) q = q.slice(1).map((pt, j) => [q[j][0] + (pt[0] - q[j][0]) * t, q[j][1] + (pt[1] - q[j][1]) * t]);
          at(q[0][0], q[0][1]);
        }
      } else at(p[1][0], p[1][1]);
      x = a[step - 2] + ox; y = a[step - 1] + oy;
      if (C === 'M' && i === 0) { sx = x; sy = y; }
    }
  }
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
/* Every drawn shape in an SVG string: its tag, attributes and box (stroke included). */
function shapes(svg){
  return [...svg.matchAll(/<(rect|circle|ellipse|path)\b[^>]*>/g)].map(([tag, kind]) => {
    const a = attrs(tag), n = (k) => +a[k] || 0;
    const box = kind === 'rect' ? { x0: n('x'), y0: n('y'), x1: n('x') + n('width'), y1: n('y') + n('height') }
      : kind === 'circle' ? { x0: n('cx') - n('r'), y0: n('cy') - n('r'), x1: n('cx') + n('r'), y1: n('cy') + n('r') }
        : kind === 'ellipse' ? { x0: n('cx') - n('rx'), y0: n('cy') - n('ry'), x1: n('cx') + n('rx'), y1: n('cy') + n('ry') }
          : pathBox(a.d);
    const w = a.stroke && a.stroke !== 'none' ? (+a['stroke-width'] || 1) / 2 : 0;
    return { kind, a, box: { x0: box.x0 - w, y0: box.y0 - w, x1: box.x1 + w, y1: box.y1 + w } };
  });
}
const union = (list) => ({ x0: Math.min(...list.map((s) => s.box.x0)), y0: Math.min(...list.map((s) => s.box.y0)), x1: Math.max(...list.map((s) => s.box.x1)), y1: Math.max(...list.map((s) => s.box.y1)) });
const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/* The <g> that carries attr, nested groups and all. */
const groupOf = (s, attr) => {
  const at = s.lastIndexOf('<g', s.indexOf(attr)); assert.ok(s.indexOf(attr) > 0, `${attr} is not drawn`);
  const tag = /<g\b|<\/g>/g; tag.lastIndex = at + 2;
  for (let depth = 1, m; (m = tag.exec(s));) if ((depth += m[0] === '</g>' ? -1 : 1) === 0) return s.slice(at, m.index + 4);
  assert.fail(`${attr}: the group is not closed`);
};
/* Where the stall puts Biscuit: local y in his 120 x 148 box maps to stall y = ty + s * y. Read from his own group. */
const placeOf = (g) => { const m = g.match(/^<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"/); assert.ok(m, 'not drawn in a placed group'); return { tx: +m[1], ty: +m[2], s: +m[3] }; };
const biscuitAt = (s) => placeOf(s.slice(s.lastIndexOf('<g', s.indexOf('<g class="biscuit"') - 1)));
const showsTo = ({ ty, s }) => (COUNTER_TOP - ty) / s;

/* Biscuit's body outline (two quadratics), so a bib can be checked against his shoulders. */
const bodyTop = (x) => {
  let best = Infinity;
  for (const [p0, c, p1] of [[[24, 148], [22, 102], [60, 98]], [[60, 98], [98, 102], [96, 148]]]) {
    for (let t = 0; t <= 1; t += 0.0005) {
      const bx = (1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * p1[0], by = (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * p1[1];
      if (Math.abs(bx - x) < 0.3) best = Math.min(best, by);
    }
  }
  return best;
};

test('art: the shape reader measures what it is given', () => {
  assert.deepEqual(pathBox('M10 20h5v-4l2 2z'), { x0: 10, y0: 16, x1: 17, y1: 20 });
  assert.deepEqual(pathBox('M0 0q10-10 20 0'), { x0: 0, y0: -5, x1: 20, y1: 0 }, 'a curve peaks halfway to its control point');
  const [c] = shapes('<circle stroke-width="2" r="3" stroke="#000" cy="10" cx="5"/>');
  assert.deepEqual(c.box, { x0: 1, y0: 6, x1: 9, y1: 14 });
  assert.equal(groupOf('<g a="1"><g><path d="M0 0"/></g><rect/></g><circle/>', 'a="1"'), '<g a="1"><g><path d="M0 0"/></g><rect/></g>');
});

test('art: at the stall Biscuit’s face clears the awning and his chest clears the counter', () => {
  // The rewards are worn on his chest: below local y 111 the counter hid them.
  const at = biscuitAt(stallSVG({}));
  assert.ok(at.ty + 34 * at.s >= AWNING_TIPS - 3, `the top of his head (stall y ${at.ty + 34 * at.s}) is under the awning`);
  assert.ok(showsTo(at) >= 128, `the counter cuts him off at local y ${showsTo(at).toFixed(1)}`);
});

test('art: every hat is drawn after the awning, on Biscuit, and clear of the sign', () => {
  for (const hat of ['chef-hat', 'beret', 'cupcake-hat', 'crown']) for (const worn of [{}, { awning: 'mint-awning' }, { sign: 'glitter-sign' }]) {
    const s = stallSVG({ ...worn, hat }), awning = worn.awning || 'plain-awning';
    assert.ok(s.indexOf(`data-worn="${hat}"`) > s.indexOf(`data-part="${awning}"`), `${hat} is drawn under the ${awning}`);
    const own = s.lastIndexOf('<g', s.indexOf(`data-worn="${hat}"`)), holder = s.slice(s.lastIndexOf('<g', own - 1));
    assert.deepEqual(placeOf(holder), biscuitAt(s), `${hat} is not where Biscuit's head is`);
    const { ty, s: k } = biscuitAt(s), top = ty + k * union(shapes(groupOf(s, `data-worn="${hat}"`))).y0;
    assert.ok(top >= SIGN_BOTTOM, `${hat} reaches up to stall y ${top.toFixed(1)}, into the sign`);
  }
});

test('art: the balloons are drawn after the awning, with strings that show on the dark sky', () => {
  const s = stallSVG({ bunting: 'balloons' });
  assert.ok(s.indexOf('data-part="balloons"') > s.indexOf('data-part="plain-awning"'), 'the balloons are drawn under the awning');
  const lines = shapes(groupOf(s, 'data-part="balloons"')).filter((x) => x.a.fill === 'none' && x.a.stroke !== '#fff');
  assert.ok(lines.length >= 6, 'every balloon has a string');
  for (const l of lines) assert.notEqual(l.a.stroke, INK, 'a string is the ink colour, which vanishes on the dark sky');
});

test('art: the apron and neckwear patterns show above the counter, worn alone or together', () => {
  // The share of a box that no cover's box reaches, sampled on a grid so covers that overlap each other count once.
  const clear = (part, covers) => {
    let all = 0, free = 0;
    for (let x = part.x0 + 0.25; x < part.x1; x += 0.5) for (let y = part.y0 + 0.25; y < part.y1; y += 0.5) {
      all++; if (!covers.some(({ box: c }) => x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1)) free++;
    }
    return free / all;
  };
  const above = (b, shows) => ({ ...b, y1: Math.min(b.y1, shows) });
  for (const neck of [undefined, 'scarf', 'medal', 'bowtie']) {
    const s = stallSVG({ apron: 'cherry-apron', neckwear: neck }), shows = showsTo(biscuitAt(s));
    const covers = neck ? shapes(groupOf(s, `data-worn="${neck}"`)).filter((x) => x.a.fill && x.a.fill !== 'none') : [];
    const cherries = shapes(groupOf(s, 'data-worn="cherry-apron"')).filter((x) => x.kind === 'circle' && x.a.fill === '#E0303F');
    const seen = cherries.filter((c) => c.box.y1 <= shows && clear(c.box, covers) >= 0.75);
    assert.ok(seen.length >= 4, `with the ${neck || 'apron alone'}: only ${seen.length} cherries show above the counter`);
  }
  // Not with the scarf: its tail hangs down the middle of the bib, over a stripe or two, as a scarf would.
  for (const neck of [undefined, 'medal', 'bowtie']) {
    const s = stallSVG({ apron: 'rainbow-apron', neckwear: neck }), shows = showsTo(biscuitAt(s));
    const covers = neck ? shapes(groupOf(s, `data-worn="${neck}"`)).filter((x) => x.a.fill && x.a.fill !== 'none') : [];
    for (const c of ['#FF6B6B', '#FFB347', '#FFE066', '#6BD47F', '#5DA9FF', '#A77BF3']) {
      const stripe = shapes(groupOf(s, 'data-worn="rainbow-apron"')).find((x) => x.a.fill === c);
      assert.ok(stripe, `the rainbow apron has a ${c} stripe`);
      const b = above(stripe.box, shows);
      assert.ok(b.y1 - b.y0 >= 12 && b.x1 - b.x0 >= 4, `the ${c} stripe shows only ${(b.x1 - b.x0).toFixed(1)} x ${(b.y1 - b.y0).toFixed(1)} above the counter`);
      // A medal hangs over the middle stripes' tops; most of each stripe still shows below it.
      assert.ok(clear(b, covers) >= 0.4, `with the ${neck || 'apron alone'}: the ${c} stripe is covered`);
    }
  }
  for (const id of ['scarf', 'medal']) {
    const s = stallSVG({ neckwear: id }), shows = showsTo(biscuitAt(s));
    for (const part of shapes(groupOf(s, `data-worn="${id}"`)).filter((x) => x.a.fill && x.a.fill !== 'none')) {
      const b = part.box, seen = (Math.min(b.y1, shows) - b.y0) / (b.y1 - b.y0);
      assert.ok(seen >= 0.75, `${id}: a part spanning local y ${b.y0.toFixed(0)} to ${b.y1.toFixed(0)} is ${Math.round(100 * (1 - seen))}% behind the counter`);
    }
  }
});

test('art: an apron’s bib sits on Biscuit, not out past his shoulders', () => {
  for (const id of ['cherry-apron', 'rainbow-apron']) {
    const bib = shapes(biscuitSVG({ apron: id })).find((x) => x.kind === 'path' && /^M[\d.]+ [\d.]+h[\d.]+l/.test(x.a.d) && x.a.stroke === INK);
    assert.ok(bib, `${id}: the bib outline was not found`);
    const [x0, y0, w] = bib.a.d.match(/^M([\d.]+) ([\d.]+)h([\d.]+)/).slice(1).map(Number);
    for (const x of [x0, x0 + w]) assert.ok(y0 >= bodyTop(x) - 0.5, `${id}: the bib's top corner at (${x}, ${y0}) is off his body (its edge is at y ${bodyTop(x).toFixed(1)})`);
  }
});

test('art: no lantern hangs behind Biscuit or a balloon', () => {
  const s = stallSVG({ lights: 'lanterns', bunting: 'balloons' }), { tx, s: k } = biscuitAt(s);
  const biscuit = { x0: tx + 22 * k, x1: tx + 98 * k, y0: 0, y1: 250 };
  const balloons = shapes(groupOf(s, 'data-part="balloons"')).filter((x) => x.kind === 'ellipse');
  const lanterns = shapes(groupOf(s, 'data-part="lanterns"')).filter((x) => x.kind === 'ellipse');
  assert.ok(lanterns.length >= 4, 'the lanterns are drawn');
  for (const l of lanterns) {
    assert.equal(overlap(l.box, biscuit), 0, `a lantern at x ${l.box.x0}..${l.box.x1} hangs behind Biscuit`);
    for (const b of balloons) assert.equal(overlap(l.box, b.box), 0, `a lantern at x ${l.box.x0}..${l.box.x1} hangs behind a balloon`);
  }
});

test('art: every hat stays inside Biscuit’s picture, stroke and all', () => {
  for (const hat of ['chef-hat', 'beret', 'cupcake-hat', 'crown']) {
    const top = union(shapes(groupOf(biscuitSVG({ hat }), `data-worn="${hat}"`))).y0;
    assert.ok(top >= 0, `${hat} pokes out of the top (y ${top})`);
  }
});
