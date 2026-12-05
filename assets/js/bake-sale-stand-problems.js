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

export const _internal = { int, pick, shuffle, placesOf, ok };
