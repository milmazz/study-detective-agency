/*
  The jobs for Biscuit's Bake Sale Stand (games/math/bake-sale-stand.html):
  every customer's job made up fresh, how a typed answer is read, how each
  answer is graded, and which jobs a sale day brings.

  Source: the Decimal Test 2 study guide. Dottie's Decimal Bake Sale quiz
  (decimal-bake-sale-content.js) mirrors the guide one to one, so its s1 to
  s15 are the list of shapes every job here traces back to (JOBS[id].shapes).

  Two rules hold everywhere:
  - All money and decimal arithmetic is in whole hundredths (integers). An
    amount is never a float here; dec() and money() write one out.
  - Every generator takes the random function it uses, r, so the tests can
    seed it and replay a failure.

  Pure data and functions; importing this module has no side effects.
*/

import { columnWork, H } from './decimal-bake-sale-content.js';

/* ---------- small helpers ---------- */

/** A seeded random source (mulberry32), so a test failure can be replayed. */
export function rng(seed){
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (a, r) => a[Math.floor(r() * a.length)];
function shuffle(a, r){ a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Hundredths as an amount of money: 1234 -> "$12.34". */
export const money = (h) => `$${Math.floor(h / 100)}.${String(h % 100).padStart(2, '0')}`;

/**
  Hundredths as a decimal, with as few places as it needs (370 -> "3.7",
  800 -> "8", 7 -> "0.07"), or exactly `places` places (370, 2 -> "3.70").
*/
export function dec(h, places){
  const p = places ?? (h % 100 === 0 ? 0 : h % 10 === 0 ? 1 : 2);
  const w = Math.floor(h / 100), f = String(h % 100).padStart(2, '0');
  return p === 0 ? String(w) : `${w}.${f.slice(0, p)}`;
}
/** How many decimal places dec() writes for h. */
const placesOf = (h) => (h % 100 === 0 ? 0 : h % 10 === 0 ? 1 : 2);

/*
  A typed amount, read the forgiving way, in whole cents: "4.5", "4.50",
  "$4.50", ".75" and "4,50" all count (a phone set to a comma-decimal region
  offers only ","). Returns { cents } or { need: what to tell the kid }. An
  amount with more than two places that aren't zeros ("4.505") is no amount
  of cents: { cents: null }, which grades as wrong rather than being sent back.
*/
export function readCents(text){
  let raw = String(text == null ? '' : text).trim().replace(/^\$\s*/, '');
  if (!raw) return { need: 'Type an amount first.' };
  if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(raw)) raw = raw.replace(/,/g, '');
  else if (/^\d*,\d*$/.test(raw)) raw = raw.replace(',', '.');
  if (!/^\d*\.?\d*$/.test(raw) || raw === '.') return { need: 'Type an amount, like 4.50.' };
  const [w, f = ''] = raw.split('.');
  if (/[1-9]/.test(f.slice(2))) return { cents: null };
  return { cents: Number(w || '0') * 100 + Number((f + '00').slice(0, 2)) };
}

/*
  Every non-whole amount printed in the study guide (s1 to s15) and in the
  Bake Sale quiz (s1 to s18), choices, thresholds and explanations included.
  No generated job uses one of these as a given number, so no job repeats a
  guide or quiz problem. In hundredths.
*/
const GUIDE = '142.87 28.76 5.38 10.76 10.16 39.52 34.14 38.92 28.95 6.78 7.46 11.29 57.90 64.68 35.73 18.75 10.20 17.66 ' +
  '0.36 0.48 1.5 0.84 0.66 0.56 1.36 1.8 2.5 2.42 1.7 0.44 0.72 1.24 0.08 14.65 31.20 9.45 15.70 24.15 46.90 ' +
  '2.15 0.76 0.58 3.2 4.73 7.83 7.93 8.03 0.42 0.53 0.21 0.79 0.99 76.08 79.32 68.54 76.19 2.6 ' +
  '0.46 0.55 0.27 0.45 10.85 10.35 11.85 3.65 7.10 7.20 7.30 12.97 13.02 13.07 8.50 21.52 20.52 21.02';
const QUIZ = '38.46 5.54 44.46 14.68 4.39 8.68 8.78 19.07 23.46 22.46 14.75 4.38 9.62 8.19 33.88 19.13 34.88 2.28 12.57 2.18 ' +
  '0.38 0.6 1.75 0.98 0.87 0.77 1.54 2.3 3.1 2.86 0.24 0.66 0.76 1.66 0.8 1.56 13.55 28.40 7.35 16.70 23.05 41.85 24.05 41.95 20.90 45.10 ' +
  '1.35 2.24 0.68 0.47 4.74 5.05 7.74 7.84 0.27 0.38 0.86 0.93 0.45 0.19 0.09 0.96 63.25 65.07 63.52 59.84 ' +
  '3.4 3.26 2.9 3.5 3.08 0.51 0.58 0.71 0.59 0.4 7.68 12.35 12.53 12.43 4.75 5.25 4.85 8.88 9.88 6.25 14.13 15.13 15.03 ' +
  '3.07 3.17 3.7 3.71 3.48 3.52 5.3 0.64 5.94 4.65 3.35 1.62 4.05';
export const FORBIDDEN = new Set(`${GUIDE} ${QUIZ}`.split(/\s+/).map((s) => { const [w, f = ''] = s.split('.'); return Number(w) * 100 + Number((f + '00').slice(0, 2)); }).filter((h) => h % 100));
const ok = (...hs) => hs.every((h) => !FORBIDDEN.has(h));

/* ---------- the skills and the jobs ---------- */

/* The game's own five skills (not the quiz's tags, which split things a little differently). */
export const SKILLS = {
  add: 'Add and subtract',
  money: 'Money',
  multi: 'Multi-step',
  compare: 'Compare and order',
  models: 'Models',
};
export const JOB_IDS = ['ringUp', 'checkTape', 'makeChange', 'countPayment', 'biggerOrder', 'stockShelf', 'fillTrays'];


/** Did adding these (hundredths) need a regroup in the first `cols` columns (hundredths, tenths, ones, tens)? */
function regroupsAdd(list, cols = 4){
  let carry = 0;
  for (let k = 0; k < cols; k++) {
    const col = list.reduce((s, h) => s + Math.floor(h / 10 ** k) % 10, 0) + carry;
    if (col >= 10) return true;
    carry = Math.floor(col / 10);
  }
  return false;
}
/** Did a - b need a regroup? */
function regroupsSub(a, b){
  for (let k = 0; k < 4; k++) if (Math.floor(a / 10 ** k) % 10 < Math.floor(b / 10 ** k) % 10) return true;
  return false;
}
const MINUS = '\u2212';

/*
  The worked answer for a sum or a difference: the numbers in columns with the
  points lined up and the empty places filled with zeros, then each column
  said out loud (columnWork, from the Bake Sale's own "line up the points"
  station). The digit table is for the eye; a screen reader hears the sum as
  one sentence instead.
*/
export function workedColumns(hs, op){
  const W = columnWork(hs.map((h) => h / 100), op === '+' ? '+' : '-');
  const res = op === '+' ? hs.reduce((s, h) => s + h, 0) : hs[0] - hs[1];
  const width = Math.max(...hs.concat(res).map((h) => dec(h, 2).length));
  const row = (h, sign) => `<tr><td class="cop">${sign}</td>${dec(h, 2).padStart(width, ' ').split('').map((c) => `<td${c === '.' ? ' class="cpt"' : ''}>${c === ' ' ? '' : c}</td>`).join('')}</tr>`;
  const sign = op === '+' ? '+' : MINUS;
  const said = hs.map((h) => dec(h, 2)).join(` ${op === '+' ? 'plus' : 'minus'} `) + ` equals ${dec(res, 2)}`;
  return `<div class="colwork"><p class="vh">${said}.</p><table aria-hidden="true">${hs.map((h, i) => row(h, i === hs.length - 1 ? sign : '')).join('')}<tr class="cbar"><td colspan="${width + 1}"></td></tr>${row(res, '')}</table>` +
    `<ol class="csteps"><li>Line up the decimal points. Fill the empty places with zeros: ${hs.map((h) => dec(h, 2)).join(', ')}.</li>${W.steps.map((s) => `<li>${s.note}</li>`).join('')}<li>Bring the point straight down: <b>${dec(res, 2)}</b>.</li></ol></div>`;
}

/* ---------- the menu board ---------- */

/* [id, one, many, emoji, lowest price, highest price]. Prices are in cents. */
const TREATS = [
  ['cookie', 'cookie', 'cookies', '🍪', 45, 95],
  ['donut', 'donut', 'donuts', '🍩', 70, 185],
  ['lemonade', 'lemonade', 'lemonades', '🥤', 85, 195],
  ['pretzel', 'pretzel', 'pretzels', '🥨', 95, 245],
  ['brownie', 'brownie', 'brownies', '🍫', 110, 265],
  ['croissant', 'croissant', 'croissants', '🥐', 140, 295],
  ['cupcake', 'cupcake', 'cupcakes', '🧁', 150, 345],
  ['pie', 'slice of pie', 'slices of pie', '🥧', 240, 465],
  ['bread', 'loaf of banana bread', 'loaves of banana bread', '🍞', 420, 790],
  ['cake', 'birthday cake', 'birthday cakes', '🎂', 1240, 2480],
];
const NUM_WORD = ['zero', 'one', 'two', 'three'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** A price between lo and hi (cents) that ends in a zero ($2.50) or doesn't ($0.75), never a whole dollar or a guide number. */
function price(r, lo, hi, zero, taken = new Set()){
  for (let tries = 0; tries < 200; tries++) {
    let c = int(r, lo, hi);
    if (zero) c = Math.round(c / 10) * 10; else if (c % 10 === 0) c += c + 1 <= hi ? 1 : -1;
    if (c % 100 && ok(c) && !taken.has(c) && c >= lo - 10 && c <= hi + 10) return c;
  }
  throw new Error(`no price between ${lo} and ${hi}`);
}

/**
  The day's menu board: six treats, at least two prices ending in a zero
  ($2.50) and at least two that don't ($0.75), so the points have to line up.
  A birthday cake is on the board only at test level (lvl 2).
*/
export function makeMenu(r = Math.random, lvl = 2){
  const pool = shuffle(TREATS.filter((t) => lvl >= 2 || t[0] !== 'cake'), r).slice(0, 6);
  const zeros = shuffle([true, true, false, false, r() < 0.5, r() < 0.5], r);
  const taken = new Set();
  return pool.map(([id, one, many, emoji, lo, hi], i) => {
    const c = price(r, lo, hi, zeros[i], taken);
    taken.add(c);
    return { id, one, many, emoji, price: c };
  });
}
const orderWords = (lines) => {
  const parts = lines.map((l) => (l.qty === 1 ? `${/^[aeiou]/.test(l.one) ? 'an' : 'a'} ${l.one}` : `${NUM_WORD[l.qty]} ${l.many}`));
  return parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
};
function ticket(lines){
  return `<table class="ticket"><caption>The order</caption><tbody>${lines.map((l) =>
    `<tr><th scope="row"><span aria-hidden="true">${l.emoji}</span> ${cap(l.qty === 1 ? l.one : l.many)}</th><td>${l.qty > 1 ? `${l.qty} × ` : ''}${money(l.price)}${l.qty > 1 ? ' each' : ''}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- add and subtract: Ring it up ---------- */

function ringUp(r = Math.random, { lvl = 2, menu } = {}){
  const board = menu || makeMenu(r, lvl);
  for (let tries = 0; ; tries++) {
    let lines;
    if (lvl === 0) {
      const cheap = board.filter((m) => m.price <= 300);
      const two = shuffle(cheap.length >= 2 ? cheap : board.slice().sort((a, b) => a.price - b.price).slice(0, 2), r).slice(0, 2);
      lines = two.map((m) => ({ ...m, qty: 1 }));
    } else if (r() < 0.35) {
      const [a, b] = shuffle(board, r);
      lines = [{ ...a, qty: 2 }, { ...b, qty: 1 }];
    } else {
      lines = shuffle(board, r).slice(0, r() < 0.5 ? 2 : 3).map((m) => ({ ...m, qty: 1 }));
    }
    const list = lines.flatMap((l) => Array(l.qty).fill(l.price));
    // Test level regroups in the hundredths or the tenths: that is the whole point of lining up.
    if (lvl > 0 && !regroupsAdd(list, 2) && tries < 100) continue;
    if (lvl === 0 && lines.some((l) => l.price > 300) && tries < 100) continue;
    const total = list.reduce((s, h) => s + h, 0), double = lines.some((l) => l.qty > 1);
    return { job: 'ringUp', kind: 'typed', unit: '$', lines,
      say: `${cap(orderWords(lines))}, please!`,
      q: 'Ring up the order. What is the total?',
      fig: ticket(lines),
      answer: total,
      hint: `Write the prices one under the other with the decimal points lined up. Add the pennies (hundredths) first, then the dimes (tenths), then the dollars, and regroup when a column makes 10 or more.${double ? ' Two of the same thing means adding its price two times.' : ''}`,
      worked: workedColumns(list, '+') + `<p>The total is <b>${money(total)}</b>.</p>`,
      nums: lines.map((l) => l.price), sale: total };
  }
}

/* ---------- add and subtract: Check Biscuit's tape ---------- */

/* A number written with one place (or none) next to one with two: the points have to line up. */
function tapeNumbers(r, sub, lvl){
  for (;;) {
    const short = sub && lvl >= 2 && r() < 0.25 ? int(r, 3, 9) * 100 : (() => { let t; do t = int(r, 1, 99) * 10; while (t % 100 === 0); return t; })();
    let long; do long = int(r, 11, 999); while (long % 10 === 0);
    if (!ok(short, long)) continue;
    if (!sub) return r() < 0.5 ? [short, long] : [long, short];
    if (short > long) return [short, long];
    if (long > short) return [long, short];
  }
}
/* What Biscuit gets when he lines up the last digits: "2.7" becomes 27 hundredths. */
const lineLast = (h) => Number(dec(h).replace('.', ''));
function noCarry(a, b){ let out = 0; for (let k = 3; k >= 0; k--) out = out * 10 + (Math.floor(a / 10 ** k) % 10 + Math.floor(b / 10 ** k) % 10) % 10; return out; }
function noBorrow(a, b){ let out = 0; for (let k = 3; k >= 0; k--) out = out * 10 + Math.abs(Math.floor(a / 10 ** k) % 10 - Math.floor(b / 10 ** k) % 10); return out; }

function tapeSlip(r, lvl, kind){
  for (;;) {
    const sub = r() < 0.5, [a, b] = tapeNumbers(r, sub, lvl), truth = sub ? a - b : a + b;
    let shown = truth;
    if (kind === 'line') {
      // The number with fewer places is the one that slides over.
      const shortA = placesOf(a) < 2;
      const x = shortA ? lineLast(a) : a, y = shortA ? b : lineLast(b);
      shown = sub ? x - y : x + y;
      if (shown < 0) continue;
    } else if (kind === 'regroup') {
      if (sub ? !regroupsSub(a, b) : !regroupsAdd([a, b])) continue;
      shown = sub ? noBorrow(a, b) : noCarry(a, b);
    }
    if (kind !== 'right' && shown === truth) continue;
    return { a, b, sub, truth, shown, kind, text: `${dec(a)} ${sub ? MINUS : '+'} ${dec(b)} = ${dec(shown)}` };
  }
}

function checkTape(r = Math.random, { lvl = 2 } = {}){
  let slips;
  do slips = shuffle(['right', 'right', 'line', r() < 0.5 ? 'line' : 'regroup'].map((k, i) => tapeSlip(r, lvl, i === 2 && r() < 0.5 ? 'regroup' : k)), r);
  while (new Set(slips.map((s) => s.text)).size < 4);
  const fix = r() < 0.5;
  const answers = slips.map((s, i) => ((s.kind === 'right') !== fix ? i : -1)).filter((i) => i >= 0);
  const why = (s) => s.kind === 'right' ? '✔ right.'
    : s.kind === 'line' ? `should be <b>${dec(s.truth, 2)}</b>. Biscuit lined up the last digits instead of the decimal points.`
    : `should be <b>${dec(s.truth, 2)}</b>. Biscuit ${s.sub ? 'took the smaller digit from the bigger one instead of regrouping' : 'forgot to regroup'}.`;
  return { job: 'checkTape', kind: 'multi', slips,
    say: 'Biscuit rang up these sums by himself. Can you check his tape?',
    q: fix ? 'Pick the TWO that Biscuit has to fix.' : 'Pick the TWO that are right.',
    opts: slips.map((s) => s.text), answers,
    hint: 'Redo each one on your own: line up the decimal points, write zeros in the empty places, and regroup when a column needs it. Then compare with Biscuit’s answer.',
    worked: `<ul>${slips.map((s) => `<li><b>${dec(s.a)} ${s.sub ? MINUS : '+'} ${dec(s.b)}</b>: ${dec(s.a, 2)} ${s.sub ? MINUS : '+'} ${dec(s.b, 2)} = ${dec(s.truth, 2)}, so ${dec(s.shown)} ${why(s)}</li>`).join('')}</ul>`,
    nums: slips.flatMap((s) => [s.a, s.b]) };
}

/* ---------- money: Make change ---------- */

/* What she can hand over, in cents: $5 and $1 bills, quarters, dimes, nickels, pennies. */
export const PIECES = { f: 500, b: 100, q: 25, d: 10, n: 5, p: 1 };
export const PIECE_NAME = { f: ['$5 bill', '$5 bills'], b: ['$1 bill', '$1 bills'], q: ['quarter', 'quarters'], d: ['dime', 'dimes'], n: ['nickel', 'nickels'], p: ['penny', 'pennies'] };
/** "2 quarters and a dime": a hand or a pile in words, biggest first. Never the total. */
export function pieceWords(counts){
  const parts = Object.keys(PIECES).filter((k) => counts[k]).map((k) => (counts[k] === 1 ? `a ${PIECE_NAME[k][0]}` : `${counts[k]} ${PIECE_NAME[k][1]}`));
  return !parts.length ? 'nothing yet' : parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
}
/** The fewest pieces that make an amount: one way to give change. */
function fewest(c){
  const out = {};
  for (const k of Object.keys(PIECES)) { const n = Math.floor(c / PIECES[k]); if (n) out[k] = n; c -= n * PIECES[k]; }
  return out;
}
/** Grade a handful of change by its value alone: any mix worth the change is right. diff is over (+) or under (-). */
export function gradeChange(p, pieces){
  const sum = pieces.reduce((s, k) => s + (PIECES[k] || 0), 0);
  return { ok: sum === p.answer, diff: sum - p.answer };
}

function makeChange(r = Math.random, { lvl = 2 } = {}){
  for (;;) {
    const paid = pick(lvl >= 2 ? [500, 1000, 1000, 2000] : [500, 1000], r);
    const cost = int(r, Math.max(26, paid - 999), paid - 1), change = paid - cost;
    if (!ok(cost) || cost % 100 === 0 || change % 100 === 0 || change > 999) continue;
    return { job: 'makeChange', kind: 'change', cost, paid,
      say: `My order comes to ${money(cost)}. Here’s a $${paid / 100} bill!`,
      q: 'Make the change: tap bills and coins into the customer’s hand, then hand it over.',
      fig: `<table class="ticket"><tbody><tr><th scope="row">The order</th><td>${money(cost)}</td></tr><tr><th scope="row">The customer pays</th><td>${money(paid)}</td></tr></tbody></table>`,
      answer: change,
      hint: `Count up from ${money(cost)} to ${money(paid)}. Use pennies and nickels to reach a dime or a quarter, quarters and dimes to reach a whole dollar, then dollar bills.`,
      worked: workedColumns([paid, cost], '-') + `<p>The change is <b>${money(change)}</b>. One way to give it: ${pieceWords(fewest(change))}.</p>`,
      nums: [cost], sale: cost };
  }
}

/* ---------- money: Count the payment ---------- */

/* Customers' names: pet names, never a person's name from the guide or the quiz. */
export const NAMES = ['Clover', 'Pickles', 'Waffles', 'Juniper', 'Noodle', 'Tofu', 'Pip', 'Marbles', 'Sprout', 'Peanut', 'Ziggy', 'Bramble', 'Muffin', 'Pumpkin', 'Fig', 'Button'];

/* A pile of bills and coins, at least three kinds, worth lo to hi cents. */
function pile(r, lo, hi, fives = true){
  for (;;) {
    const o = { f: fives ? int(r, 0, 2) : 0, b: int(r, 0, 4), q: int(r, 0, 4), d: int(r, 0, 5), n: int(r, 0, 3), p: int(r, 0, 4) };
    const kinds = Object.values(o).filter(Boolean).length, total = Object.keys(o).reduce((s, k) => s + PIECES[k] * o[k], 0);
    if (kinds >= 3 && total >= lo && total <= hi && total % 100 && ok(total)) return { o, total };
  }
}
function countWork(o){
  const bills = o.f * 500 + o.b * 100, coins = o.q * 25 + o.d * 10 + o.n * 5 + o.p;
  const billParts = [...Array(o.f).fill('$5'), ...Array(o.b).fill('$1')];
  const coinParts = [...Array(o.q).fill(25), ...Array(o.d).fill(10), ...Array(o.n).fill(5), ...Array(o.p).fill(1)];
  return `<ol><li>Bills: ${billParts.length ? billParts.join(' + ') + ` = ${money(bills)}` : 'none'}.</li><li>Coins, biggest first: ${coinParts.length ? coinParts.join(' + ') + ` = ${coins}¢` : 'none'}.</li><li>Together: <b>${money(bills + coins)}</b>.</li></ol>`;
}
const COUNT_HINT = 'Count the bills first. Then count the coins from biggest to smallest: quarters, dimes, nickels, pennies.';

function countPayment(r = Math.random, { lvl = 2 } = {}){
  const x = r(), variant = x < 0.35 ? 'pile' : x < 0.65 ? 'most' : x < 0.85 ? 'left' : 'spent';
  if (variant === 'pile') {
    const { o, total } = pile(r, 150, lvl >= 2 ? 1999 : 999, lvl >= 2);
    return { job: 'countPayment', variant, kind: 'typed', unit: '$', pile: o,
      say: 'Here’s my money for the bake sale!',
      q: 'How much money did the customer hand you? Type it on the register.',
      fig: H.money(o), answer: total, hint: COUNT_HINT, worked: countWork(o), nums: [total], sale: Math.min(total, 500) };
  }
  if (variant === 'left' || variant === 'spent') {
    for (;;) {
      const { o, total } = pile(r, variant === 'spent' ? 150 : 300, variant === 'spent' ? 1899 : 1999, true);
      if (variant === 'spent') {
        const spent = 2000 - total;
        return { job: 'countPayment', variant, kind: 'typed', unit: '$', pile: o,
          say: 'I came to the bake sale with $20.00. This is what I have left!',
          q: 'How much did the customer spend? Type it on the register.',
          fig: H.money(o), answer: spent,
          hint: 'First count the money that is left. Then subtract it from $20.00, lining up the points.',
          worked: countWork(o) + workedColumns([2000, total], '-') + `<p>The customer spent <b>${money(spent)}</b>.</p>`,
          nums: [total], sale: spent };
      }
      const cost = int(r, 120, total - 30);
      if (!ok(cost) || cost % 100 === 0) continue;
      return { job: 'countPayment', variant, kind: 'typed', unit: '$', pile: o, cost,
        say: `This is my money. I’d like a treat that costs ${money(cost)}. How much will I have left?`,
        q: 'How much will the customer have left? Type it on the register.',
        fig: H.money(o), answer: total - cost,
        hint: 'First count all the money. Then subtract the price, lining up the points.',
        worked: countWork(o) + workedColumns([total, cost], '-') + `<p>The customer will have <b>${money(total - cost)}</b> left.</p>`,
        nums: [total, cost], sale: cost };
    }
  }
  // Who has the most? Coins only, close totals, and the most money never simply in the fullest purse.
  for (;;) {
    const purses = [0, 1, 2].map(() => Array.from({ length: int(r, 3, 8) }, () => pick([25, 10, 5, 1], r)).sort((a, b) => b - a));
    const totals = purses.map((c) => c.reduce((s, v) => s + v, 0)), best = Math.max(...totals), w = totals.indexOf(best);
    if (new Set(totals).size < 3 || best > 99 || Math.min(...totals) < 25 || best - Math.min(...totals) > 30 || !ok(...totals)) continue;
    const coins = purses.map((c) => c.length);
    if (coins[w] > Math.max(...coins.filter((_, i) => i !== w))) continue;
    const names = shuffle(NAMES, r).slice(0, 3);
    return { job: 'countPayment', variant, kind: 'mc', purses, names,
      say: 'We all want the very last cupcake!',
      q: 'The last cupcake goes to the customer with the most money. Who is it?',
      fig: purses.map((c, i) => H.purse(names[i], c)).join(''),
      opts: names, answer: w,
      hint: 'More coins does not mean more money. Add up each purse in cents.',
      worked: `<ul>${purses.map((c, i) => `<li>${names[i]}: ${c.join(' + ')} = ${totals[i]}¢${i === w ? ' ✔ the most' : ''}</li>`).join('')}</ul>`,
      nums: totals, sale: 0 };
  }
}

/* ---------- multi-step: Bigger orders ---------- */

/** An amount of cents between lo and hi that isn't a whole dollar or a guide number; step 5 makes it end in 0 or 5. */
function amount(r, lo, hi, step = 1){
  for (;;) { const c = Math.round(int(r, lo, hi) / step) * step; if (c % 100 && ok(c) && c >= lo && c <= hi) return c; }
}
const SUPPLIES = ['paper cups', 'napkins', 'cake boxes', 'lemons', 'a bag of sugar', 'a bag of flour', 'sprinkles', 'ribbon'];

function biggerOrder(r = Math.random, { lvl = 2 } = {}){
  const x = r(), variant = x < 0.3 ? 'tip' : x < 0.5 ? 'earned' : x < 0.75 ? 'pitcher' : 'statements';
  const base = { job: 'biggerOrder', variant };

  if (variant === 'tip') {
    const bill = amount(r, lvl >= 2 ? 1500 : 800, lvl >= 2 ? 15000 : 3500);
    let tip;
    do tip = (lvl >= 2 ? int(r, 2, 25) : int(r, 1, 6)) * 100 + (r() < 0.3 ? 50 : 0); while (!ok(tip));
    const paid = [2000, 5000, 10000, 20000].find((b) => b > bill + tip);
    const change = paid - bill - tip;
    return { ...base, kind: 'typed', unit: '$', bill, tip, paid,
      say: `Our party order is ${money(bill)}, and we’d like to add a ${money(tip)} tip. Here’s ${money(paid)}!`,
      q: 'How much change do they get back? Type it on the register.',
      fig: `<table class="ticket"><tbody><tr><th scope="row">The order</th><td>${money(bill)}</td></tr><tr><th scope="row">The tip</th><td>${money(tip)}</td></tr><tr><th scope="row">They pay</th><td>${money(paid)}</td></tr></tbody></table>`,
      answer: change,
      hint: 'Step 1: add the order and the tip. Step 2: subtract that total from what they paid.',
      worked: `<p>Step 1: the order and the tip.</p>${workedColumns([bill, tip], '+')}<p>Step 2: the change.</p>${workedColumns([paid, bill + tip], '-')}<p>Their change is <b>${money(change)}</b>.</p>`,
      nums: [bill, tip], sale: bill };
  }

  if (variant === 'earned') {
    for (;;) {
      const earned = amount(r, lvl >= 2 ? 2000 : 1000, lvl >= 2 ? 6000 : 2500), costs = [amount(r, 150, 999), amount(r, 150, lvl >= 2 ? 1500 : 800)];
      const left = earned - costs[0] - costs[1];
      if (left <= 100) continue;
      const [what1, what2] = shuffle(SUPPLIES, r);
      return { ...base, kind: 'typed', unit: '$', earned, costs,
        say: `I’m keeping the bake sale’s money book! The stall earned ${money(earned)} this morning. Then Biscuit spent ${money(costs[0])} on ${what1} and ${money(costs[1])} on ${what2}.`,
        q: 'How much money is left? Type it on the register.',
        answer: left,
        hint: 'Step 1: add the two things Biscuit bought. Step 2: subtract that from what the stall earned.',
        worked: `<p>Step 1: what Biscuit spent.</p>${workedColumns(costs, '+')}<p>Step 2: what is left.</p>${workedColumns([earned, costs[0] + costs[1]], '-')}<p><b>${money(left)}</b> is left.</p>`,
        nums: [earned, ...costs], sale: 0 };
    }
  }

  if (variant === 'pitcher') {
    for (;;) {
      const total = int(r, 12, 25) * 10 + (r() < 0.5 ? int(r, 1, 9) : 0);
      let a; do a = int(r, 15, 80); while (a % 10 === 0);
      const b = int(r, 2, 9) * 10, need = total - a - b;
      if (need < 6 || !ok(total, a, b) || !regroupsSub(total, a + b)) continue;
      const slip = noBorrow(total, a + b);
      const vals = [need, a + b, slip];
      if (new Set(vals).size < 3 || slip <= 0) continue;
      const order = shuffle([0, 1, 2], r);
      return { ...base, kind: 'mc', unit: 'L', total, poured: [a, b],
        say: 'Can you help me fill the big lemonade pitcher to the top?',
        q: `The big pitcher holds ${dec(total)} liters. Biscuit already poured in ${dec(a)} liter and then ${dec(b)} liter. How much more lemonade will fill it?`,
        fig: H.table(['Lemonade', 'Liters'], [['The whole pitcher holds', dec(total)], ['First pour', dec(a)], ['Second pour', dec(b)], ['Still needed', '?']]),
        opts: order.map((i) => `${dec(vals[i], 2)} L`), answer: order.indexOf(0),
        hint: `Step 1: add the two pours. Step 2: subtract that from what the whole pitcher holds. Write ${dec(b)} as ${dec(b, 2)}.`,
        worked: `<p>Step 1: the two pours.</p>${workedColumns([a, b], '+')}<p>Step 2: what is still needed.</p>${workedColumns([total, a + b], '-')}<p><b>${dec(need, 2)} liter</b> fills the pitcher. ${dec(a + b, 2)} L is only step 1: what is already in it.</p>`,
        nums: [total, a, b], sale: 0 };
    }
  }

  // Two true statements about four prices.
  for (;;) {
    const names = shuffle(SUPPLIES, r).slice(0, 4);
    const prices = names.map(() => amount(r, lvl >= 2 ? 500 : 200, lvl >= 2 ? 3500 : 1500, 5));
    if (new Set(prices).size < 4) continue;
    const sum = prices.reduce((s, c) => s + c, 0), off = () => pick([10, 100, -10, -100], r);
    const item = (i) => names[i].replace(/^an? (bag of )?/, (m) => (m.includes('bag') ? 'the bag of ' : 'the '));
    const pool = [
      { kind: 'total', items: [], claim: sum },
      { kind: 'total', items: [], claim: sum + off() },
    ];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      pool.push({ kind: 'pair', items: [i, j], claim: prices[i] + prices[j] }, { kind: 'pair', items: [i, j], claim: prices[i] + prices[j] + off() });
      for (let k = 0; k < 4; k++) if (k !== i && k !== j && prices[k] !== prices[i] + prices[j]) pool.push({ kind: 'more', items: [k, i, j] });
    }
    const truth = (s) => (s.kind === 'total' ? s.claim === sum : s.kind === 'pair' ? s.claim === prices[s.items[0]] + prices[s.items[1]] : prices[s.items[0]] > prices[s.items[1]] + prices[s.items[2]]);
    const text = (s) => (s.kind === 'total' ? `Biscuit spent ${money(s.claim)} in all.`
      : s.kind === 'pair' ? `Biscuit spent ${money(s.claim)} on ${item(s.items[0])} and ${item(s.items[1])}.`
      : `Biscuit spent more on ${item(s.items[0])} than on ${item(s.items[1])} and ${item(s.items[2])} together.`);
    const yes = shuffle(pool.filter(truth), r), no = shuffle(pool.filter((s) => !truth(s)), r);
    const chosen = [], key = (s) => `${s.kind}:${[...s.items].sort().join()}`;
    const take = (list, n) => { for (const s of list) { if (n && !chosen.some((c) => key(c) === key(s)) && !(s.kind === 'total' && chosen.some((c) => c.kind === 'total'))) { chosen.push(s); n--; } } return n === 0; };
    if (!take(yes, 2) || !take(no, 3)) continue;
    if (!chosen.some((s) => s.kind === 'more') || chosen.every((s) => s.kind === 'more')) continue;
    const statements = shuffle(chosen, r).map((s) => ({ ...s, text: text(s) }));
    const show = (s) => (s.kind === 'total' ? `In all: ${prices.map(money).join(' + ')} = ${money(sum)}`
      : s.kind === 'pair' ? `${money(prices[s.items[0]])} + ${money(prices[s.items[1]])} = ${money(prices[s.items[0]] + prices[s.items[1]])}`
      : `${money(prices[s.items[1]])} + ${money(prices[s.items[2]])} = ${money(prices[s.items[1]] + prices[s.items[2]])}, and ${money(prices[s.items[0]])} is ${prices[s.items[0]] > prices[s.items[1]] + prices[s.items[2]] ? 'more' : 'less'}`);
    return { ...base, kind: 'multi', prices, names, statements,
      say: 'Here’s what Biscuit bought for the bake sale. I wrote some notes about it!',
      q: 'Which TWO statements are true?',
      fig: H.table(['Item', 'Cost'], names.map((n, i) => [n[0].toUpperCase() + n.slice(1), money(prices[i])])),
      opts: statements.map((s) => s.text), answers: statements.map((s, i) => (truth(s) ? i : -1)).filter((i) => i >= 0),
      hint: 'Check each statement on scrap paper, lining up the points. For “more than … together”, add those two first, then compare.',
      worked: `<ul>${statements.map((s) => `<li>${truth(s) ? '✔' : '✘'} ${s.text} ${show(s)}.</li>`).join('')}</ul>`,
      nums: prices, sale: 0 };
  }
}

/* ---------- the jobs ---------- */

export const JOBS = {
  ringUp: { id: 'ringUp', name: 'Ring it up', skill: 'add', shapes: ['s2', 's3', 's7'], gen: ringUp },
  checkTape: { id: 'checkTape', name: 'Check Biscuit’s tape', skill: 'add', shapes: ['s5', 's17', 's18'], gen: checkTape },
  makeChange: { id: 'makeChange', name: 'Make change', skill: 'money', shapes: ['s13', 's15'], gen: makeChange },
  countPayment: { id: 'countPayment', name: 'Count the payment', skill: 'money', shapes: ['s11', 's13'], gen: countPayment },
  biggerOrder: { id: 'biggerOrder', name: 'Bigger orders', skill: 'multi', shapes: ['s1', 's4', 's6', 's14'], gen: biggerOrder },
};
