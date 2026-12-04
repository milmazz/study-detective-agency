/*
  Content for games/math/decimal-bake-sale.html (bonus page, the sequel to
  Dottie's Decimal Bakery). Source: the Decimal Test 2 study guide -- adding
  and subtracting decimals (lining up the points, zeros as placeholders,
  regrouping), counting bills and coins, making change, multi-step money
  problems, comparing and ordering decimals, and decimal models (grids,
  strips, flats/rods/cubes).
  Questions are hand-written and fixed (no generators): 1-15 follow the study
  guide one-to-one with new numbers, 16-18 are extra practice. Two rules keep
  the quiz honest, since the engine never shuffles choices: a right answer
  never sits at the study guide's letter or position, and no quiz number is
  one the lesson video, the page or a station already works out.
  test/bonus-pages.test.js checks the questions' structure (indices in range,
  a typed answer's `show` matches its `answer`), not their arithmetic, so
  re-check any changed answer key by hand. The bunny and the shared figures
  (coins, number lines) come from the first bakery page.
*/
import { bunSVG, G } from './decimal-bakery-content.js';

/* Biscuit, Dottie's puppy apprentice, now on the cash register. Static
   version of the video's character; fixed colours read in both themes. */
export function pupSVG(){
  const ink = '#3A2233', fur = '#F3D3A6', dark = '#B9773D';
  return `<svg class="mascot pup" viewBox="0 0 132 104" aria-hidden="true">
  <ellipse cx="62" cy="96" rx="42" ry="5" fill="${ink}" opacity=".12"/>
  <path d="M22 62q-18 -6 -16 -26" stroke="${ink}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M22 62q-18 -6 -16 -26" stroke="${fur}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
  <ellipse cx="54" cy="66" rx="36" ry="24" fill="${fur}" stroke="${ink}" stroke-width="3.5"/>
  <ellipse cx="44" cy="58" rx="12" ry="9" fill="${dark}" opacity=".55"/>
  <ellipse cx="36" cy="90" rx="9" ry="5" fill="${fur}" stroke="${ink}" stroke-width="2.5"/><ellipse cx="72" cy="90" rx="9" ry="5" fill="${fur}" stroke="${ink}" stroke-width="2.5"/>
  <circle cx="94" cy="44" r="26" fill="${fur}" stroke="${ink}" stroke-width="3.5"/>
  <ellipse cx="108" cy="56" rx="13" ry="10" fill="#FFF1DE" stroke="${ink}" stroke-width="2.5"/>
  <ellipse cx="119" cy="51" rx="5.5" ry="4.5" fill="${ink}"/>
  <circle cx="98" cy="40" r="5.5" fill="${ink}"/><circle cx="99.5" cy="38.5" r="2" fill="#fff"/>
  <ellipse cx="90" cy="56" rx="6" ry="4" fill="#FFB3C7"/>
  <path d="M105 61q5 4 10 0" stroke="${ink}" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M109 63q2 6 5 0" fill="#FF7FA3" stroke="${ink}" stroke-width="1.5"/>
  <path d="M76 28q-14 4 -12 30q2 10 10 4q4 -14 6 -30z" fill="${dark}" stroke="${ink}" stroke-width="3"/>
  <g transform="translate(92 16) rotate(8)"><rect x="-16" y="-4" width="32" height="12" rx="3" fill="#fff" stroke="${ink}" stroke-width="2.5"/><path d="M-16 -2q-10 -10 0 -18q4 -10 16 -6q12 -6 16 6q10 8 0 18z" fill="#fff" stroke="${ink}" stroke-width="2.5"/></g>
</svg>`;
}

/* ---------- drawing helpers for this page ---------- */
const pl = G.pl;
const usd = c => '$' + (c / 100).toFixed(2);           // cents -> "$12.34"
const H = {
  /* A 100-square grid shaded column by column (the study guide's style). */
  gridCol(n, size){
    const s = size || 100, c = s / 10, full = Math.floor(n / 10), part = n % 10;
    let r = '';
    if (full) r += `<rect x="0" y="0" width="${full * c}" height="${s}" class="gshade"/>`;
    if (part) r += `<rect x="${full * c}" y="0" width="${c}" height="${part * c}" class="gshade"/>`;
    let d = ''; for (let i = 1; i < 10; i++) d += `M${i * c} 0V${s}M0 ${i * c}H${s}`;
    const shaded = n === 100 ? 'all shaded'
      : full && part ? `${pl(full, 'full column')} and ${pl(part, 'more square')} shaded`
      : full ? `${pl(full, 'full column')} shaded` : part ? `${pl(part, 'square')} shaded` : 'none shaded';
    return `<svg viewBox="-2 -2 ${s + 4} ${s + 4}" width="${s + 4}" height="${s + 4}" role="img" aria-label="A grid of 100 squares, ${shaded}"><rect x="0" y="0" width="${s}" height="${s}" fill="var(--surface)"/>${r}<path d="${d}" class="glines"/><rect x="0" y="0" width="${s}" height="${s}" class="gborder"/></svg>`;
  },
  /* One whole cut into 10 tall strips, n shaded. */
  strips(n, size){
    const s = size || 100, c = s / 10;
    let r = `<rect x="0" y="0" width="${s}" height="${s}" fill="var(--surface)"/>`;
    if (n) r += `<rect x="0" y="0" width="${n * c}" height="${s}" class="gshade"/>`;
    let d = ''; for (let i = 1; i < 10; i++) d += `M${i * c} 0V${s}`;
    return `<svg viewBox="-2 -2 ${s + 4} ${s + 4}" width="${s + 4}" height="${s + 4}" role="img" aria-label="A whole cut into 10 equal strips, ${pl(n, 'strip')} shaded">${r}<path d="${d}" stroke="var(--gline)" stroke-width="1.6" fill="none"/><rect x="0" y="0" width="${s}" height="${s}" class="gborder"/></svg>`;
  },
  /* Base-ten blocks: flats (1 whole), rods (0.1), small cubes (0.01). */
  blocks(f, r, c, unit){
    const u = unit || 7, fs = u * 10, gap = 6;
    let x = 0, o = '';
    const cells = (x0, y0, w, h) => { let d = ''; for (let i = 1; i < w; i++) d += `M${x0 + i * u} ${y0}V${y0 + h * u}`; for (let j = 1; j < h; j++) d += `M${x0} ${y0 + j * u}H${x0 + w * u}`; return d; };
    for (let i = 0; i < f; i++){ o += `<rect x="${x}" y="0" width="${fs}" height="${fs}" class="gshade"/><path d="${cells(x, 0, 10, 10)}" class="glines"/><rect x="${x}" y="0" width="${fs}" height="${fs}" class="gborder" stroke-width="1.5"/>`; x += fs + gap; }
    for (let i = 0; i < r; i++){ o += `<rect x="${x}" y="0" width="${u}" height="${fs}" class="gshade"/><path d="${cells(x, 0, 1, 10)}" class="glines"/><rect x="${x}" y="0" width="${u}" height="${fs}" class="gborder" stroke-width="1.2"/>`; x += u + 3; }
    if (r) x += gap - 3;
    for (let i = 0; i < c; i++){ o += `<rect x="${x}" y="${fs - u}" width="${u}" height="${u}" class="gshade"/><rect x="${x}" y="${fs - u}" width="${u}" height="${u}" class="gborder" stroke-width="1.2"/>`; x += u + 3; }
    const w = Math.max(x, 10);
    const say = [f && pl(f, 'flat'), r && pl(r, 'rod'), c && pl(c, 'small cube')].filter(Boolean).join(', ');
    return `<svg viewBox="-2 -2 ${w + 4} ${fs + 4}" width="${w + 4}" height="${fs + 4}" role="img" aria-label="Base-ten blocks: ${say || 'none'}">${o}</svg>`;
  },
  bill(v){
    const lab = '$' + v;
    return `<svg viewBox="0 0 76 40" width="76" height="40" aria-hidden="true"><rect x="1" y="1" width="74" height="38" rx="5" fill="#A8DDB0" stroke="#3E7C4A" stroke-width="2"/><rect x="7" y="6" width="62" height="28" rx="3" fill="none" stroke="#3E7C4A" stroke-width="1.2"/><text x="38" y="27" text-anchor="middle" font-size="17" fill="#245A30">${lab}</text></svg>`;
  },
  /* any of: t ($10), f ($5), b ($1), q, d, n, p */
  money(o){
    const NAMES = { t: ['ten-dollar bill', 'ten-dollar bills'], f: ['five-dollar bill', 'five-dollar bills'], b: ['one-dollar bill', 'one-dollar bills'], q: ['quarter', 'quarters'], d: ['dime', 'dimes'], n: ['nickel', 'nickels'], p: ['penny', 'pennies'] };
    const say = Object.keys(NAMES).filter(k => o[k]).map(k => o[k] + ' ' + NAMES[k][o[k] === 1 ? 0 : 1]);
    let r = '';
    for (let i = 0; i < (o.t || 0); i++) r += H.bill(10);
    for (let i = 0; i < (o.f || 0); i++) r += H.bill(5);
    [['bill', o.b], ['q', o.q], ['d', o.d], ['n', o.n], ['p', o.p]].forEach(([k, c]) => { for (let i = 0; i < (c || 0); i++) r += G.coin(k); });
    return `<div class="money" role="img" aria-label="${say.slice(0, -1).join(', ') + (say.length > 1 ? ' and ' : '') + say[say.length - 1]}">${r}</div>`;
  },
  /* A coin purse for the "who has the most money" question: coins only. */
  purse(name, coins){
    const K = { 25: 'q', 10: 'd', 5: 'n', 1: 'p' }, N = { 25: 'quarter', 10: 'dime', 5: 'nickel', 1: 'penny' };
    const counts = {}; coins.forEach(c => counts[c] = (counts[c] || 0) + 1);
    const say = Object.keys(counts).sort((a, b) => b - a).map(c => counts[c] + ' ' + (counts[c] === 1 ? N[c] : N[c] === 'penny' ? 'pennies' : N[c] + 's')).join(', ');
    return `<div class="purse" role="img" aria-label="${name}: ${say}"><b aria-hidden="true">${name}</b><span class="money" aria-hidden="true">${coins.map(c => G.coin(K[c])).join('')}</span></div>`;
  },
  table(head, rows){
    return `<table class="ptable"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
  },
  /* Biscuit's delivery loop for the "total miles" question. */
  route(){
    const P = { Bakery: [520, 50], Market: [520, 190], Park: [330, 230], School: [130, 190], Library: [150, 50] };
    const legs = [['Bakery', 'Market', '1.35 mi'], ['Market', 'Park', '2.24 mi'], ['Park', 'School', '0.68 mi'], ['School', 'Library', '0.47 mi'], ['Library', 'Bakery', '3.1 mi']];
    let s = '';
    legs.forEach(([a, b, l]) => {
      const [x1, y1] = P[a], [x2, y2] = P[b], mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const dx = (y2 - y1), dy = -(x2 - x1), len = Math.hypot(dx, dy) || 1, ox = dx / len * 30, oy = dy / len * 30;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="road"/><text x="${mx - ox}" y="${my - oy + 5}" text-anchor="middle" class="rlab">${l}</text>`;
    });
    Object.entries(P).forEach(([n, [x, y]]) => { s += `<rect x="${x - 46}" y="${y - 17}" width="92" height="34" rx="9" class="stop"/><text x="${x}" y="${y + 6}" text-anchor="middle" class="slab">${n}</text>`; });
    const say = 'Map of a loop: Bakery to Market 1.35 miles, Market to Park 2.24 miles, Park to School 0.68 miles, School to Library 0.47 miles, Library back to Bakery 3.1 miles.';
    return `<svg class="routemap" viewBox="60 20 540 240" width="540" role="img" aria-label="${say}">${s}</svg>`;
  }
};
const LBL = (label, svg) => G.labeled(label, svg);

const DECIMAL_BAKE_SALE = {
  key: 'bianca-decimal-bake-sale-v1',
  mascot: bunSVG,
  confetti: ['#D63F86', '#FFC531', '#8ED1DC', '#4FCB9F', '#FFB3C7'],
  confettiEmoji: '🪙',
  cheers: ['Ka-ching!', 'Sold out of mistakes!', 'Sweet math!', 'Some-bunny can count!', 'Change is right!', 'Fresh from the register!'],
  oops: ['Hmm, not quite.', 'Close, but not yet.', 'Check the decimal points.', 'Almost!'],
  report: {
    start: 'Ready when you are. The bake sale table is set up.',
    great: 'Sold out! You really know your decimals.',
    good: 'Great work! Review the topics marked below and you’ll run the register like a pro.',
    keep: 'Good start! Visit the bake sale stations for the topics below, then try again.'
  },
  tags: {
    add: { name: 'Adding and subtracting decimals', link: 'lineup' },
    money: { name: 'Counting money and change', link: 'register' },
    steps: { name: 'Multi-step money problems', link: 'menu' },
    compare: { name: 'Comparing and ordering', link: 'order' },
    models: { name: 'Decimal models', link: 'models' }
  },
  sorters: {
    pt48: {
      labels: ['⬇️ Less than 0.48', '⬆️ 0.48 or more'],
      items: [
        { t: H.strips(5, 96), a: 1, why: '5 strips = 5 tenths = 0.50, and 50 hundredths is more than 48 hundredths.' },
        { t: H.gridCol(47, 96), a: 0, why: '4 columns + 7 squares = 0.47. That’s 1 hundredth less than 0.48. Sneaky!' },
        { t: H.strips(3, 96), a: 0, why: '3 strips = 0.3 = 0.30, which is less than 0.48.' },
        { t: H.gridCol(48, 96), a: 1, why: '4 columns + 8 squares = exactly 0.48, and “or more” includes equal.' },
        { t: H.gridCol(63, 96), a: 1, why: '6 columns + 3 squares = 0.63. 6 tenths is more than 4 tenths.' },
        { t: H.gridCol(32, 96), a: 0, why: '3 columns + 2 squares = 0.32. 3 tenths is less than 4 tenths.' }
      ]
    }
  },
  orderers: {
    raised: {
      items: ['$68.54', '$76.08', '$76.19', '$79.32'],
      hint: 'Tap the smallest amount first. Compare the tens, then the ones, then the tenths.',
      done: 'In order! $76.08 and $76.19 match until the tenths place: 0 tenths is less than 1 tenth.'
    }
  },
  questions: [
    { id: 's1', tag: 'money', type: 'input',
      q: 'Dottie and Biscuit ate lunch after the bake sale. The bill was $38.46, and they left a $6.00 tip. Dottie paid with $50.00. How much change should she get?',
      prefix: '$', answer: 5.54, show: '5.54',
      hint: 'Step 1: add the bill and the tip. Step 2: subtract that total from $50.00.',
      explain: '<ol><li>Total spent: $38.46 + $6.00 = <b>$44.46</b>.</li><li>Change: $50.00 − $44.46. Line up the points and regroup: <b>$5.54</b>.</li><li>Check by counting up: $44.46 + $5.54 = $50.00 ✔</li></ol>' },

    { id: 's2', tag: 'steps', type: 'sort',
      q: 'Biscuit bought one bag of flour for $14.68 and two jars of sprinkles for $4.39 each. Choose the right amount in each row.',
      howto: 'Pick one amount in each row to finish the sentence.',
      items: [
        { t: 'Biscuit spent ___ on sprinkles.', labels: ['$8.68', '$4.39', '$8.78'], a: 2 },
        { t: 'With the flour, he spent ___ in all.', labels: ['$19.07', '$23.46', '$22.46'], a: 1 }
      ],
      hint: 'Two jars means add $4.39 two times. Then add the flour.',
      explain: '<ol><li>Sprinkles: $4.39 + $4.39 = <b>$8.78</b>. (9 + 9 = 18 hundredths, so regroup 1 tenth.)</li><li>In all: $14.68 + $8.78 = <b>$23.46</b>.</li></ol><p>$19.07 only counts one jar, and $8.68 forgot to regroup.</p>' },

    { id: 's3', tag: 'steps', type: 'sort',
      q: 'Dottie bought baking tools. The table shows the prices.',
      scene: H.table(['Item', 'Cost'], [['Cake pan', '$14.75'], ['Whisk', '$4.38'], ['Apron', '$9.62'], ['Rolling pin', '$8.19']]),
      howto: 'Pick one amount in each row.',
      items: [
        { t: 'Two cake pans and one whisk cost…', labels: ['$33.88', '$19.13', '$34.88'], a: 0 },
        { t: 'A rolling pin and a whisk together cost ___ less than one cake pan.', labels: ['$2.28', '$12.57', '$2.18'], a: 2 }
      ],
      hint: 'Row 2 has two steps: add the rolling pin and whisk first, then find how much less that is than the cake pan.',
      explain: '<ol><li>Two cake pans: $14.75 + $14.75 = $29.50. Add the whisk: $29.50 + $4.38 = <b>$33.88</b>.</li><li>Rolling pin + whisk: $8.19 + $4.38 = $12.57.</li><li>How much less: $14.75 − $12.57 = <b>$2.18</b>.</li></ol><p>$12.57 is only step 1 of row 2. The question asks how much <i>less</i>.</p>' },

    { id: 's4', tag: 'steps', type: 'mc',
      q: 'Dottie fills three pitchers of lemonade. The small one holds 0.38 liter and the medium one holds 0.6 liter. All three together hold 1.75 liters. How much does the large pitcher hold?',
      scene: H.table(['Pitcher', 'Amount (liters)'], [['Small', '0.38'], ['Medium', '0.6'], ['Large', '?']]),
      opts: ['0.98 L', '0.87 L', '0.77 L'],
      answer: 2, hint: 'Add the two pitchers you know. Then subtract from 1.75 liters.',
      explain: '<ol><li>Small + medium: 0.38 + 0.60 = <b>0.98</b> liter. (0.6 = 0.60)</li><li>Large: 1.75 − 0.98 = <b>0.77</b> liter. Regroup twice!</li><li>Check: 0.38 + 0.60 + 0.77 = 1.75 ✔</li></ol><p>0.98 L is the small and medium pitchers together, not the large one.</p>' },

    { id: 's5', tag: 'add', type: 'multi',
      q: 'Biscuit walks four paths around town: Park Path 1.54 km, Creek Path 2.3 km, Hill Path 3.1 km, River Path 2.86 km. Pick TWO equations that show the difference correctly.',
      opts: ['Hill − River = 0.24 km', 'Hill − Creek = 1.8 km', 'River − Creek = 0.66 km', 'Creek − Park = 0.76 km', 'Hill − Park = 1.66 km'],
      answers: [0, 3], hint: 'Line up the points and write 2.3 as 2.30 and 3.1 as 3.10.',
      explain: '<ul><li>Hill − River: 3.10 − 2.86 = <b>0.24</b> ✔</li><li>Creek − Park: 2.30 − 1.54 = <b>0.76</b> ✔</li><li>Hill − Creek is 3.1 − 2.3 = 0.8, not 1.8 (you have to regroup a one).</li><li>River − Creek is 2.86 − 2.30 = 0.56.</li><li>Hill − Park is 3.10 − 1.54 = 1.56.</li></ul>' },

    { id: 's6', tag: 'steps', type: 'multi',
      q: 'Biscuit bought these things for the bakery: muffin tin $13.55, mixing bowl $28.40, spatula $7.35, oven mitts $16.70. Which TWO statements are true?',
      opts: ['Biscuit spent a total of $66.00.', 'Biscuit spent $23.05 on the spatula and oven mitts.', 'Biscuit spent $41.85 on the mixing bowl and muffin tin.', 'Biscuit spent more on the mixing bowl than on the muffin tin and spatula combined.', 'Biscuit spent more on the muffin tin and spatula than on the mixing bowl and oven mitts.'],
      answers: [0, 3], hint: 'Work out each amount on scratch paper. Line up the decimal points.',
      explain: '<ul><li>Total: 13.55 + 28.40 + 7.35 + 16.70 = <b>$66.00</b> ✔</li><li>Muffin tin + spatula = $20.90, which is less than $28.40 ✔</li><li>Spatula + mitts = $24.05, not $23.05.</li><li>Bowl + muffin tin = $41.95, not $41.85.</li><li>$20.90 is less than bowl + mitts ($45.10).</li></ul>' },

    { id: 's7', tag: 'add', type: 'mc',
      q: 'Biscuit delivered cupcakes on his scooter. He went from the bakery to the market, the park, the school, the library, and back to the bakery. How many miles did he ride in all?',
      fig: G.wide(H.route(), 'map'),
      opts: ['4.74 miles', '5.05 miles', '7.74 miles', '7.84 miles'],
      answer: 3, hint: 'There are 5 roads. Write 3.1 as 3.10, line up the points, and add all five.',
      explain: '<ol><li>1.35 + 2.24 + 0.68 + 0.47 + 3.10</li><li>Hundredths: 5 + 4 + 8 + 7 + 0 = 24 → write 4, regroup 2 tenths.</li><li>Tenths: 3 + 2 + 6 + 4 + 1 + 2 = 18 → write 8, regroup 1 one.</li><li>Ones: 1 + 2 + 0 + 0 + 3 + 1 = 7. Total: <b>7.84 miles</b>.</li></ol><p>4.74 forgot the last road home. 5.05 lined up the last digits, so 3.1 got added as if it were 0.31.</p>' },

    { id: 's8', tag: 'models', type: 'multi',
      q: 'The grids show decimals in order from least to greatest. Which TWO decimals could go in the empty spot?',
      fig: LBL('1st', H.gridCol(27, 84)) + LBL('2nd', H.gridCol(38, 84)) + '<div class="gbox"><svg viewBox="0 0 88 88" width="88" height="88" role="img" aria-label="3rd: an empty spot"><rect x="4" y="4" width="80" height="80" rx="8" fill="none" stroke="var(--muted)" stroke-width="3" stroke-dasharray="7 6"/><text x="44" y="56" text-anchor="middle" font-size="34" fill="var(--muted)">?</text></svg><span aria-hidden="true">3rd</span></div>' + LBL('4th', H.gridCol(86, 84)) + LBL('5th', H.gridCol(93, 84)),
      opts: ['0.45', '0.19', '0.72', '0.09', '0.96'],
      answers: [0, 2], hint: 'Write each grid as a decimal first. The missing one must be more than the 2nd grid and less than the 4th.',
      explain: '<ol><li>The grids show 0.27, 0.38, ___, 0.86, 0.93.</li><li>The empty spot needs a number between <b>0.38</b> and <b>0.86</b>.</li><li><b>0.45</b> ✔ and <b>0.72</b> ✔ fit. 0.19 and 0.09 are too small; 0.96 is too big.</li></ol>' },

    { id: 's9', tag: 'compare', type: 'mc',
      q: 'Four friends sold treats at the bake sale. Which list shows them in order from GREATEST to least money raised?',
      scene: H.table(['Friend', 'Money raised'], [['Ivy', '$63.25'], ['Theo', '$65.07'], ['Rosa', '$63.52'], ['Max', '$59.84']]),
      opts: ['Theo, Ivy, Rosa, Max', 'Theo, Rosa, Ivy, Max', 'Max, Ivy, Rosa, Theo', 'Rosa, Theo, Ivy, Max'],
      answer: 1, hint: 'Ivy and Rosa both have $63. Compare their tenths.',
      explain: '<ol><li>Compare the tens and ones first: $63, $65, $63, $59. Theo ($65.07) is first and Max ($59.84) is last.</li><li>Ivy ($63.25) and Rosa ($63.52) tie until the tenths: 5 tenths beats 2 tenths, so <b>Rosa</b> comes before Ivy.</li><li>Order: <b>Theo, Rosa, Ivy, Max</b>.</li></ol><p>“Max, Ivy, Rosa, Theo” is least to greatest, the wrong direction.</p>' },

    { id: 's10', tag: 'models', type: 'mc',
      q: 'Biscuit must build a model of a decimal LESS than 3.4. A flat is 1 whole, a rod is 0.1, and a small cube is 0.01. Which model is WRONG?',
      fig: LBL('A', H.blocks(3, 2, 6)) + LBL('B', H.blocks(2, 9, 0)) + LBL('C', H.blocks(3, 5, 0)) + LBL('D', H.blocks(3, 0, 8)),
      opts: ['Model A', 'Model B', 'Model C', 'Model D'],
      answer: 2, hint: 'Write each model as a decimal. Which one is NOT less than 3.4?',
      explain: '<ul><li>A: 3 flats, 2 rods, 6 cubes = 3.26 (less than 3.4)</li><li>B: 2 flats, 9 rods = 2.9 (less)</li><li>C: 3 flats, 5 rods = <b>3.5</b>. That’s MORE than 3.4, so it’s the wrong model. ✔</li><li>D: 3 flats, 8 cubes = 3.08 (less). Lots of cubes, but cubes are tiny hundredths!</li></ul>' },

    { id: 's11', tag: 'money', type: 'mc',
      q: 'Four friends got coins back as change. Who has the MOST money?',
      fig: H.purse('Rosie', [10, 10, 10, 5, 5, 1, 1, 1, 1]) + H.purse('Theo', [25, 10, 10, 1, 1, 1]) + H.purse('Juno', [10, 10, 10, 10, 5, 5, 1]) + H.purse('Felix', [25, 25, 10]),
      opts: ['Rosie', 'Theo', 'Juno', 'Felix'],
      answer: 3, hint: 'More coins does not mean more money. Add up each purse in cents.',
      explain: '<ul><li>Rosie: 10 + 10 + 10 + 5 + 5 + 1 + 1 + 1 + 1 = 44¢</li><li>Theo: 25 + 10 + 10 + 1 + 1 + 1 = 48¢</li><li>Juno: 10 + 10 + 10 + 10 + 5 + 5 + 1 = 51¢</li><li>Felix: 25 + 25 + 10 = <b>60¢</b> ✔</li></ul><p>Felix has the fewest coins but the most money.</p>' },

    { id: 's12', tag: 'models', type: 'multi',
      q: 'Pick the TWO models that show a decimal greater than or equal to 0.6.',
      fig: LBL('A', H.strips(6, 90)) + LBL('B', H.gridCol(58, 90)) + LBL('C', H.gridCol(71, 90)) + LBL('D', H.strips(4, 90)) + LBL('E', H.gridCol(59, 90)),
      opts: ['Model A', 'Model B', 'Model C', 'Model D', 'Model E'],
      answers: [0, 2], hint: 'A strip is a tenth. A grid square is a hundredth. Write each as hundredths and compare to 0.60.',
      explain: '<ul><li>A = 6 tenths = <b>0.6</b> ✔ (equal counts!)</li><li>B = 0.58, E = 0.59 → just under 0.60.</li><li>C = <b>0.71</b> ✔</li><li>D = 0.4.</li></ul>' },

    { id: 's13', tag: 'money', type: 'sort',
      q: 'Dottie had two $5 bills, two $1 bills, three dimes, two nickels, and three pennies. She spent $7.68 on flour.',
      fig: H.money({ f: 2, b: 2, d: 3, n: 2, p: 3 }),
      howto: 'Pick one amount in each row.',
      items: [
        { t: 'Before buying flour, Dottie had…', labels: ['$12.35', '$12.53', '$12.43'], a: 2 },
        { t: 'After buying flour, she had ___ left.', labels: ['$4.75', '$5.25', '$4.85'], a: 0 }
      ],
      hint: 'Count the bills first ($12), then the coins: 30¢ + 10¢ + 3¢.',
      explain: '<ol><li>Bills: $5 + $5 + $1 + $1 = $12. Coins: 30 + 10 + 3 = 43¢. Total: <b>$12.43</b>.</li><li>Left: $12.43 − $7.68 = <b>$4.75</b>. Regroup twice: 13 − 8 = 5 hundredths, 13 − 6 = 7 tenths, 11 − 7 = 4 ones.</li></ol><p>$5.25 subtracted the smaller digit from the bigger one in each column instead of regrouping.</p>' },

    { id: 's14', tag: 'money', type: 'sort',
      q: 'Biscuit’s lemonade stand earned the money shown.',
      fig: H.money({ f: 1, b: 3, q: 2, d: 3, n: 1, p: 3 }),
      howto: 'Pick one amount in each row.',
      items: [
        { t: 'At the end of the day, the stand made…', labels: ['$8.88', '$8.78', '$9.88'], a: 0 },
        { t: 'Biscuit found $6.25 more. Now he has…', labels: ['$14.13', '$15.13', '$15.03'], a: 1 }
      ],
      hint: 'Start with the biggest money: $5, then $1s, then quarters, dimes, nickels, pennies.',
      explain: '<ol><li>Bills: $5 + $1 + $1 + $1 = $8. Coins: 25 + 25 + 10 + 10 + 10 + 5 + 1 + 1 + 1 = 88¢. Total: <b>$8.88</b>.</li><li>$8.88 + $6.25 = <b>$15.13</b>. (8 + 5 = 13 hundredths and 8 + 2 + 1 = 11 tenths, so regroup twice.)</li></ol>' },

    { id: 's15', tag: 'money', type: 'input',
      q: 'Biscuit brought $15 to the market. When he left, he had one $5 bill, three $1 bills, two quarters, four dimes, one nickel, and five pennies. How much did he spend?',
      fig: H.money({ f: 1, b: 3, q: 2, d: 4, n: 1, p: 5 }),
      prefix: '$', answer: 6, show: '6.00',
      hint: 'First count what he has left. Then subtract it from $15.00.',
      explain: '<ol><li>Left: $5 + $3 = $8 in bills. Coins: 50 + 40 + 5 + 5 = 100¢ = $1. So he has <b>$9.00</b> left.</li><li>Spent: $15.00 − $9.00 = <b>$6.00</b>.</li></ol>' },

    { id: 's16', tag: 'compare', type: 'order',
      q: 'Put the cookie weights (in pounds) in order from least to greatest.',
      items: ['3.07', '3.17', '3.7', '3.71'],
      hint: 'Write them all with two decimal places: 3.7 = 3.70.',
      explain: '<p>With two places: 3.07, 3.17, 3.70, 3.71.</p><ol><li><b>3.07</b> (0 tenths)</li><li><b>3.17</b> (1 tenth)</li><li><b>3.7</b> (7 tenths, 0 hundredths)</li><li><b>3.71</b> (7 tenths, 1 hundredth)</li></ol>' },

    { id: 's17', tag: 'add', type: 'input',
      q: 'Dottie had 7 pounds of flour. She used 3.48 pounds for muffins. How many pounds are left?',
      answer: 3.52, show: '3.52',
      hint: 'Write 7 as 7.00. Then regroup to subtract the hundredths.',
      explain: '<ol><li>7.00 − 3.48. Hundredths: 0 − 8? Regroup: 1 one → 10 tenths → 9 tenths and 10 hundredths.</li><li>10 − 8 = 2 hundredths. 9 − 4 = 5 tenths. 6 − 3 = 3 ones.</li><li><b>3.52 pounds</b>. Check: 3.52 + 3.48 = 7.00 ✔</li></ol>' },

    { id: 's18', tag: 'add', type: 'sort',
      q: 'Check Biscuit’s register tape. Is each answer right, or does he need to fix it?',
      labels: ['✔ Right', '✘ Fix it'],
      items: [
        { t: '3.4 − 1.7 = 2.7', a: 1 },
        { t: '5.3 + 0.64 = 5.94', a: 0 },
        { t: '8 − 4.65 = 3.35', a: 0 },
        { t: '2.7 + 1.35 = 1.62', a: 1 }
      ],
      hint: 'Redo each one with the decimal points lined up and zeros filled in.',
      explain: '<ul><li>3.4 − 1.7 = <b>1.7</b>, not 2.7. (Regroup 1 one into 10 tenths: 14 − 7 = 7 tenths, and 2 − 1 = 1 one.)</li><li>5.30 + 0.64 = <b>5.94</b> ✔</li><li>8.00 − 4.65 = <b>3.35</b> ✔</li><li>2.70 + 1.35 = <b>4.05</b>, not 1.62. (Biscuit lined up the last digits instead of the points.)</li></ul>' }
  ]
};

/* ---------- column math: the "line up the points" station ----------
   Works in hundredths (integers) so 0.1 + 0.2 never misbehaves. */
export function columnWork(nums, op){
  const H2 = nums.map(n => Math.round(n * 100));
  const res = op === '+' ? H2.reduce((a, b) => a + b, 0) : H2[0] - H2[1];
  const raw = nums.map(n => String(n));
  const width = Math.max(...H2.concat(res).map(h => String(Math.floor(h / 100)).length));
  const digitsOf = h => { const s = String(h).padStart(width + 2, '0'); return s.split('').map(Number); };   // [tens.., ones, tenths, hundredths]
  const cols = width + 2;
  const PLACE = i => { const k = cols - 1 - i; return ['hundredths', 'tenths', 'ones', 'tens', 'hundreds'][k]; };
  const steps = [];
  if (op === '+'){
    const D = H2.map(digitsOf), out = Array(cols).fill(null);
    let carry = 0;
    for (let i = cols - 1; i >= 0; i--){
      const parts = D.map(d => d[i]), sum = parts.reduce((a, b) => a + b, 0) + carry;
      const pName = PLACE(i);
      const lead = i < cols - 3 && D.every(d => d.slice(0, i + 1).every(x => x === 0)) && !carry;
      if (lead) break;
      out[i] = sum % 10;
      const said = parts.join(' + ') + (carry ? ` + ${carry} regrouped` : '') + ` = ${sum}`;
      const next = PLACE(i - 1);
      const note = sum >= 10 && i > 0 ? `${cap(pName)}: ${said}. Write ${sum % 10}, regroup ${Math.floor(sum / 10)} into the ${next}.` : `${cap(pName)}: ${said}. Write ${sum % 10}.`;
      carry = Math.floor(sum / 10);
      steps.push({ out: out.slice(), note, carries: { col: i - 1, v: carry } });
    }
    return { raw, H2, res, cols, op, steps, top: null };
  }
  const top = digitsOf(H2[0]), bot = digitsOf(H2[1]), out = Array(cols).fill(null);
  const regrouped = top.slice();
  for (let i = cols - 1; i >= 0; i--){
    const pName = PLACE(i);
    if (i < cols - 3 && regrouped.slice(0, i + 1).every(x => x === 0) && bot.slice(0, i + 1).every(x => x === 0)) break;
    let note = '';
    if (regrouped[i] < bot[i]){
      let j = i - 1; while (j >= 0 && regrouped[j] === 0) j--;
      regrouped[j]--; for (let k = j + 1; k < i; k++) regrouped[k] = 9; regrouped[i] += 10;
      note = `${cap(pName)}: ${regrouped[i] - 10} − ${bot[i]}? Not enough. Regroup${j < i - 1 ? ` (the zeros become 9s)` : ` 1 from the ${PLACE(i - 1)}`}: ${regrouped[i]} − ${bot[i]} = ${regrouped[i] - bot[i]}.`;
    } else note = `${cap(pName)}: ${regrouped[i]} − ${bot[i]} = ${regrouped[i] - bot[i]}.`;
    out[i] = regrouped[i] - bot[i];
    // A 0 in front of the whole number isn't written (03.13 is just 3.13).
    if (i < cols - 3 && out[i] === 0 && regrouped.slice(0, i).every(x => x === 0)) { out[i] = null; note += ' No need to write a 0 in front.'; }
    steps.push({ out: out.slice(), note, regrouped: regrouped.slice() });
  }
  return { raw, H2, res, cols, op, steps, top };
}
function cap(s){ return s[0].toUpperCase() + s.slice(1); }

/* The Learn section's own interactives; bonus-quiz.js calls this from start(). */
function setupLearn({ confetti } = {}){
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  $('#heroBun').innerHTML = bunSVG('happy') + pupSVG();
  $('#remBun1').innerHTML = bunSVG('happy');
  $('#remBun2').innerHTML = bunSVG('happy');

  /* ----- line up the points ----- */
  const PROBS = [[[3.2, 0.58], '+'], [[2.5, 1.8], '−'], [[1.8, 1.36], '−'], [[1.24, 2.15, 0.76], '+'], [[20, 16.87], '−'], [[12.89, 3.47, 3.47], '+']];
  let pi = 0, step = 0, W = null;
  const show = n => String(n);
  $('#luChips').innerHTML = PROBS.map(([ns, op], i) => `<button type="button" class="chipbtn" data-p="${i}" aria-pressed="false">${ns.map(show).join(` ${op} `)}</button>`).join('');
  function drawLU(){
    const [ns, op] = PROBS[pi];
    W = columnWork(ns, op === '+' ? '+' : '-');
    $$('#luChips .chipbtn').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === pi));
    const cols = W.cols, whole = cols - 2;
    const heads = Array.from({ length: cols }, (_, i) => ['hundredths', 'tenths', 'ones', 'tens', 'hundreds'][cols - 1 - i]);
    const zeros = step >= 1;
    const colStep = step - 2;                       // how many answer columns are shown
    const cur = colStep >= 0 && colStep < W.steps.length ? W.steps[colStep] : colStep >= W.steps.length ? W.steps[W.steps.length - 1] : null;
    const curCol = colStep >= 0 && colStep < W.steps.length ? cols - 1 - colStep : -1;
    const cell = (ch, cls) => `<td class="${cls || ''}">${ch}</td>`;
    const rowFor = (n, k) => {
      const [a, b = ''] = String(n).split('.');
      let t = `<tr><td class="op">${k === ns.length - 1 ? op : ''}</td>`;
      const A = a.padStart(whole, ' ');
      for (let i = 0; i < whole; i++){
        t += cell(A[i] === ' ' ? '' : A[i], 'd' + (i === curCol ? ' hot' : ''));
      }
      t += `<td class="pt">.</td>`;
      for (let j = 0; j < 2; j++){
        const ch = b[j];
        const i = whole + j;
        if (ch !== undefined) t += cell(ch, 'd dec' + (i === curCol ? ' hot' : ''));
        else t += cell(zeros ? '0' : '', 'd dec' + (zeros ? ' zero' : '') + (i === curCol ? ' hot' : ''));
      }
      return t + '</tr>';
    };
    let regRow = '';
    if (W.top && cur && cur.regrouped){
      regRow = '<tr class="reg"><td></td>' + cur.regrouped.map((v, i) => (i === whole ? '<td></td>' : '') + `<td>${v !== W.top[i] ? v : ''}</td>`).join('') + '</tr>';
    }
    let carryRow = '';
    if (op === '+' && colStep >= 0){
      const shown = W.steps.slice(0, Math.min(colStep + 1, W.steps.length));
      const c = Array(cols).fill('');
      shown.forEach(s => { if (s.carries.v && s.carries.col >= 0) c[s.carries.col] = s.carries.v; });
      carryRow = '<tr class="reg"><td></td>' + c.map((v, i) => (i === whole ? '<td></td>' : '') + `<td>${v ? '+' + v : ''}</td>`).join('') + '</tr>';
    }
    const outs = cur ? (colStep >= W.steps.length ? W.steps[W.steps.length - 1].out : cur.out) : Array(cols).fill(null);
    let ans = '<tr class="ans"><td></td>';
    for (let i = 0; i < cols; i++){
      if (i === whole) ans += `<td class="pt">${outs[whole] != null ? '.' : ''}</td>`;
      const v = outs[i];
      ans += cell(v == null ? '' : v, 'd' + (i >= whole ? ' dec' : '') + (i === curCol ? ' hot' : ''));
    }
    ans += '</tr>';
    const head = '<tr><th></th>' + heads.map((h, i) => (i === whole ? '<th></th>' : '') + `<th scope="col">${h}</th>`).join('') + '</tr>';
    $('#luTable').innerHTML = `<table class="coltable" aria-label="Column ${op === '+' ? 'addition' : 'subtraction'}">${head}${regRow}${carryRow}${ns.map(rowFor).join('')}<tr class="bar"><td colspan="${cols + 2}"></td></tr>${ans}</table>`;
    const total = 2 + W.steps.length;
    const answer = (W.res / 100).toFixed(2);
    const pads = ns.filter(n => !/\.\d\d$/.test(String(n))).map(n => `${n} = ${Number(n).toFixed(2)}`);
    const notes = ['Step 1: Write the numbers so the <b>decimal points line up</b>, one under the other.',
      pads.length ? 'Step 2: Fill the empty places with <b>zeros</b>. A zero at the end doesn’t change the number: ' + pads.join(', ') + '.'
        : 'Step 2: Every number already has <b>two decimal places</b>, so there are no empty places to fill with zeros.'];
    const note = step < 2 ? notes[step] : step - 2 < W.steps.length ? 'Step ' + (step + 1) + ': ' + W.steps[step - 2].note : `Bring the decimal point straight down. The answer is <b>${answer}</b>.` + (op === '−' ? ` Check: ${answer} + ${Number(ns[1]).toFixed(2)} = ${Number(ns[0]).toFixed(2)} ✔` : '');
    $('#luNote').innerHTML = note;
    $('#luNext').disabled = step >= total;
  }
  $$('#luChips .chipbtn').forEach(b => b.addEventListener('click', () => { pi = +b.dataset.p; step = 0; drawLU(); }));
  $('#luNext').addEventListener('click', () => { step++; drawLU(); if (step === W.steps.length + 2 && confetti) confetti($('#luNext')); });
  $('#luReset').addEventListener('click', () => { step = 0; drawLU(); });
  drawLU();

  /* ----- cash register: make change ----- */
  const VAL = { t: 1000, f: 500, b: 100, q: 25, d: 10, n: 5, p: 1 };
  const NAME = { t: '$10 bill', f: '$5 bill', b: '$1 bill', q: 'Quarter', d: 'Dime', n: 'Nickel', p: 'Penny' };
  const SVG = k => k === 't' ? H.bill(10) : k === 'f' ? H.bill(5) : G.coin(k === 'b' ? 'bill' : k);
  const ORDERS = [[365, 500, '🧁 3 cupcakes'], [640, 1000, '🥧 a cherry pie'], [1213, 2000, '🎂 a birthday cake'], [879, 1000, '🍪 a box of cookies'], [1687, 2000, '🍰 two cheesecakes'], [406, 500, '🥤 lemonade and a brownie']];
  let oi = 0, given = [];
  $('#regBtns').innerHTML = Object.keys(VAL).map(k => `<button type="button" class="coinbtn" data-c="${k}">${SVG(k)}<span>${NAME[k]}</span></button>`).join('');
  function drawReg(msg, kind){
    const [cost, paid, what] = ORDERS[oi];
    const sum = given.reduce((s, k) => s + VAL[k], 0);
    $('#regOrder').innerHTML = `<p class="eq" style="margin:0">${what}: <b>${usd(cost)}</b></p><p style="margin:.2em 0 0">The customer pays with <b>${usd(paid)}</b>.</p>`;
    const order = ['t', 'f', 'b', 'q', 'd', 'n', 'p'];
    const sorted = given.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b));
    $('#regPile').innerHTML = sorted.length ? sorted.map(SVG).join('') : '<span class="empty">Tap money to give change.</span>';
    let run = cost; const steps = [usd(cost)];
    given.forEach(k => { run += VAL[k]; steps.push(usd(run)); });
    $('#regCount').innerHTML = `<p style="margin:0">Count up: ${steps.join(' → ')}</p><p class="bignum" style="margin:.1em 0">Change so far: ${usd(sum)}</p>`;
    const fb = $('#regFb'); fb.className = 'hopfb' + (kind ? ' ' + kind : ''); fb.innerHTML = msg || '';
  }
  $$('#regBtns .coinbtn').forEach(b => b.addEventListener('click', () => { if (given.length < 25) given.push(b.dataset.c); drawReg(); }));
  $('#regUndo').addEventListener('click', () => { given.pop(); drawReg(); });
  $('#regCheck').addEventListener('click', () => {
    const [cost, paid] = ORDERS[oi], want = paid - cost, sum = given.reduce((s, k) => s + VAL[k], 0);
    if (sum === want){ drawReg(`<b>Ka-ching!</b> ${usd(paid)} − ${usd(cost)} = ${usd(want)}. You counted up to ${usd(paid)} exactly.`, 'good'); if (confetti) confetti($('#regCheck')); }
    else if (sum < want) drawReg(`You’re at ${usd(cost + sum)}. Keep counting up to ${usd(paid)}: the customer needs ${usd(want - sum)} more.`, 'oops');
    else drawReg(`Too much! ${usd(cost + sum)} is past ${usd(paid)}. Take back ${usd(sum - want)}.`, 'oops');
  });
  $('#regNext').addEventListener('click', () => { oi = (oi + 1) % ORDERS.length; given = []; drawReg(); });
  $('#regShow').addEventListener('click', () => {
    const [cost, paid] = ORDERS[oi];
    drawReg(`Subtract: ${usd(paid)} − ${usd(cost)} = <b>${usd(paid - cost)}</b>. Line up the points, fill in zeros, and regroup.`, 'good');
  });
  drawReg();

  /* ----- bake sale menu ----- */
  const MENU = [['🧁', 'Cupcake', 235], ['🍪', 'Cookie', 85], ['🟫', 'Brownie', 190], ['🥧', 'Pie slice', 345], ['🥤', 'Lemonade', 125]];
  const cart = MENU.map(() => 0);
  $('#menuBtns').innerHTML = MENU.map(([e, n, c], i) => `<button type="button" class="menubtn" data-m="${i}"><span class="me" aria-hidden="true">${e}</span><span>${n}</span><b>${usd(c)}</b></button>`).join('');
  function drawMenu(){
    const lines = MENU.map(([e, n, c], i) => cart[i] ? `<tr><th scope="row">${e} ${cart[i]} × ${n}</th><td>${cart[i] > 1 ? Array(cart[i]).fill(usd(c)).join(' + ') + ' = ' : ''}<b>${usd(c * cart[i])}</b></td></tr>` : '').join('');
    const total = MENU.reduce((s, m, i) => s + m[2] * cart[i], 0);
    const pay = [500, 1000, 2000, 5000].find(p => p >= total) || null;
    $('#receipt').innerHTML = total ? `<table class="ptable rcpt">${lines}<tr class="tot"><th scope="row">Total</th><td><b>${usd(total)}</b></td></tr></table>
      ${pay ? `<p class="small" style="text-align:center;margin:6px 0 0">Pay with ${usd(pay)} → change is ${usd(pay)} − ${usd(total)} = <b>${usd(pay - total)}</b></p>` : ''}` : '<p class="small" style="text-align:center">Your tray is empty. Tap a treat to buy it.</p>';
  }
  $$('#menuBtns .menubtn').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.m; if (cart[i] < 4) cart[i]++; drawMenu(); }));
  $('#menuClear').addEventListener('click', () => { cart.fill(0); drawMenu(); });
  cart[0] = 2; cart[4] = 1; drawMenu();

  /* ----- block builder ----- */
  let bl = { f: 2, r: 4, c: 3 };
  const TARGET = 260;
  function drawBlocks(){
    const v = bl.f * 100 + bl.r * 10 + bl.c;
    $('#blkSvg').innerHTML = `<div class="fig" style="background:transparent">${H.blocks(bl.f, bl.r, bl.c, 9)}</div>`;
    const cmp = v < TARGET ? '<' : v > TARGET ? '>' : '=';
    $('#blkOut').innerHTML = `<p class="bignum" style="margin:0">${(v / 100).toFixed(2)}</p>
      <p style="margin:.2em 0">${pl(bl.f, 'flat')} + ${pl(bl.r, 'rod')} + ${pl(bl.c, 'cube')}</p>
      <p class="eq" style="margin:.2em 0">${(v / 100).toFixed(2)} ${cmp} 2.60 ${v < TARGET ? '✔ less than 2.6' : '✘ not less than 2.6'}</p>
      ${bl.r >= 10 || bl.c >= 10 ? '<p class="small">10 rods make a flat and 10 cubes make a rod. Trade them in!</p>' : ''}`;
  }
  $$('[data-blk]').forEach(b => b.addEventListener('click', () => {
    const [k, d] = b.dataset.blk.split(':'); bl[k] = Math.max(0, Math.min(k === 'f' ? 4 : 12, bl[k] + +d)); drawBlocks();
  }));
  drawBlocks();
}

DECIMAL_BAKE_SALE.setupLearn = setupLearn;

export default DECIMAL_BAKE_SALE;
