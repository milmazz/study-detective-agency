// Run with: node --test
//
// The rendering and wiring half of the engine, driven through a real DOM.
//
// These need jsdom, which is the repo's only dependency and a dev-only one —
// nothing here ships. If it isn't installed the whole file skips, so a fresh
// clone can still run `node --test` and get the dependency-free suites. Install
// it with `npm install` to get this coverage too; CI always runs it.
//
// Every assertion below stands in for a defect that survived manual play,
// because in each case the page still looked like it worked: classes were added
// that matched no CSS rule, elements carried a focus ring but no key handler,
// and a missing element threw after the last question rather than at load.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAMES, openPage, prepareDom, click, press, siteModules, stripTags } from '../test-support/load-game.js';
import { MONTHS } from '../assets/js/sky-math.js';

// Bundles each page's module graph to a classic script once, up front — jsdom
// does not execute <script type="module">. Everything below stays synchronous.
const skip = (await prepareDom()) ? false : 'jsdom is not installed — run `npm install`';

// Controls, in the order a player would reach for them. A single selector list
// would match by DOCUMENT order instead, which picks up the decorative digit
// spans that value-compare renders above its options — those have no handler.
const CONTROLS = [
  '#optGrid .opt-btn:not([disabled])',
  '#tfRow .tf-btn:not([disabled])',
  '#symRow .symbol-btn:not([disabled])',
  '#orderRow .order-tile:not(.locked)',
  '.digit-box[role="button"]',
];

// #skipBtn is deliberately NOT a control. A clue that failed to load still
// offers a way forward, and that button carries class="next-btn" -- so
// playToSummary's own "click the next button" step swallowed it and reported
// success on a game whose question types had all failed to register. Deleting
// the numeration-types.js tag from the math page disabled four of its seven
// types and still left 44 of 47 tests green, including "a case plays through
// to its summary". The degraded path has dedicated tests further down; reaching
// it anywhere else means the game is broken.
function assertPlayable(doc) {
  assert.equal(doc.querySelector('.load-error'), null,
    'a clue failed to load during what should be a normal playthrough');
  assert.equal(doc.querySelector('#skipBtn'), null,
    'a clue degraded to a skip button during what should be a normal playthrough');
}

function firstControl(doc) {
  assertPlayable(doc);
  for (const sel of CONTROLS) {
    const el = doc.querySelector(sel);
    if (el) return el;
  }
  return null;
}

/*
  Answer whatever question is on screen, however that question takes input.
  Returns false when nothing on the screen can be answered.

  The Ledger Files answers two of its cases through controls no other game has
  -- a number the kid types, and one chip picked per group -- and both submit
  through a Check button rather than by clicking an option. Everything that
  drives a playthrough goes through here, so a new input shape has to be taught
  to the suite once rather than to each test that plays a game.
*/
function answerCurrent(win, doc) {
  assertPlayable(doc);

  // A typed answer. Deliberately not the correct value: a wrong answer still
  // has to lead somewhere, and that is the path worth exercising.
  const entry = doc.querySelector('#numEntry');
  if (entry && !entry.readOnly) {
    entry.value = '7';
    entry.dispatchEvent(new win.Event('input', { bubbles: true }));
    click(win, doc.querySelector('#checkBtn'));
    return true;
  }

  // One pick per group, then submit -- Check stays disabled until every group
  // has one, so a partial answer would stall here rather than grade.
  const groups = [...doc.querySelectorAll('.chip-group')];
  if (groups.length) {
    for (const group of groups) click(win, group.querySelector('.chip'));
    click(win, doc.querySelector('#checkBtn'));
    return true;
  }

  // multiselect grades on its own button, so pick something then submit
  const check = doc.querySelector('#checkBtn');
  if (check) {
    const opt = doc.querySelector('#optGrid .opt-btn:not([disabled])');
    if (opt) click(win, opt);
    click(win, check);
    return true;
  }

  const control = firstControl(doc);
  if (!control) return false;
  click(win, control);
  return true;
}

// Open a case and keep going until a question of the wanted shape turns up.
// Question types are drawn at random, so a fixed number of attempts is the only
// way to reach the rarer ones.
function reachQuestion(game, selector, attempts = 300) {
  for (let i = 0; i < attempts; i++) {
    const win = openPage(game);
    const doc = win.document;
    for (const card of doc.querySelectorAll('.case-card:not(.trail-card)')) {
      click(win, card);
      if (doc.querySelector(selector)) return { win, doc };
      const back = doc.querySelector('#backBtn');
      if (back) click(win, back);
    }
  }
  return null;
}

// Answer questions until the summary appears. Returns false if it stalls.
function playToSummary(win, doc, limit = 200) {
  for (let i = 0; i < limit; i++) {
    if (doc.querySelector('.summary')) return true;
    assertPlayable(doc);
    const next = doc.querySelector('.next-btn');
    if (next) { click(win, next); continue; }
    if (!answerCurrent(win, doc)) return false;
  }
  return false;
}

/* ================= every game renders and plays ================= */

/*
  Driven off GAMES, not a literal list. Both loops in this file used to name
  ['math', 'ela'], so the third game was added to the site and to
  generators.test.js while every assertion below silently skipped it -- the
  suite still went green, and the page had no rendering coverage at all.
  question-modules.test.js already derives from GAMES and picked the new game
  up for free, which is the pattern.
*/
for (const game of Object.keys(GAMES)) {
  test(`${game}: the home screen lists its case files`, { skip }, () => {
    const doc = openPage(game).document;
    assert.ok(doc.querySelectorAll('.case-card:not(.trail-card)').length > 0);
    assert.ok(doc.querySelector('#trailCard'), 'the trail card should be offered');
  });

  test(`${game}: a case plays through to its summary`, { skip }, () => {
    const win = openPage(game);
    const doc = win.document;
    click(win, doc.querySelector('.case-card:not(.trail-card)'));
    assert.ok(doc.querySelector('.q-prompt'), 'a question should render');
    assert.ok(playToSummary(win, doc), 'the case should reach its summary');
  });

  test(`${game}: focus follows the screen instead of falling back to <body>`, { skip }, () => {
    // Each screen replaces #app wholesale, destroying whatever had focus. Without
    // moving it, a keyboard user re-tabs from the top of the document for every
    // single clue.
    const win = openPage(game);
    const doc = win.document;
    click(win, doc.querySelector('.case-card:not(.trail-card)'));
    assert.equal(doc.activeElement, doc.querySelector('.q-mode-label'),
      'focus should land on the case heading');

    assert.ok(answerCurrent(win, doc), 'the question should be answerable');
    assert.equal(doc.activeElement, doc.querySelector('.next-btn'),
      'focus should move to the way forward once an answer lands');
  });

  test(`${game}: the verdict is announced, not just drawn`, { skip }, () => {
    const win = openPage(game);
    const doc = win.document;
    click(win, doc.querySelector('.case-card:not(.trail-card)'));
    assert.ok(answerCurrent(win, doc), 'the question should be answerable');
    const explain = doc.querySelector('.explain-box');
    assert.ok(explain, 'an explanation should appear');
    assert.equal(explain.getAttribute('role'), 'status',
      'the explanation should be a live region so a screen reader hears it');
  });

  test(`${game}: the trail runs all the way to its finale`, { skip }, () => {
    const win = openPage(game);
    const doc = win.document;
    click(win, doc.querySelector('#trailCard'));
    assert.ok(doc.querySelector('.trail-legend'), 'the trail map should render');
    assert.ok(playToSummary(win, doc), 'the trail should reach its finale');
    assert.equal(doc.activeElement, doc.querySelector('.stamp-big'),
      'focus should land on the finale heading');
  });
}

/* ================= the process-of-elimination toggle ================= */

test('the strike toggle is a sibling of the option, not a child', { skip }, () => {
  // A <button> may not contain interactive content. While it was nested, the
  // option's accessible name absorbed the toggle's label and screen readers
  // announced "Mark as wrong, Value is ten times the value of".
  const found = reachQuestion('ela', '#optGrid .opt-strike');
  assert.ok(found, 'expected to reach a question with options');
  const { doc } = found;

  assert.equal(doc.querySelectorAll('.opt-btn .opt-strike').length, 0,
    'no strike toggle should sit inside an option button');
  assert.ok(doc.querySelector('.opt-wrap > .opt-btn'));
  assert.ok(doc.querySelector('.opt-wrap > .opt-strike'));

  const strike = doc.querySelector('.opt-strike');
  assert.equal(strike.tagName, 'BUTTON', 'a real button gets Enter and Space for free');
  assert.match(strike.getAttribute('aria-label'), /^Rule out: .+/,
    'the toggle should name the option it rules out');
});

test('striking an option marks it without answering the question', { skip }, () => {
  const found = reachQuestion('ela', '#optGrid .opt-strike');
  assert.ok(found);
  const { win, doc } = found;

  const strike = doc.querySelector('.opt-strike');
  const option = strike.parentNode.querySelector('.opt-btn');

  click(win, strike);
  assert.equal(strike.getAttribute('aria-pressed'), 'true');
  assert.ok(option.classList.contains('struck'));
  assert.equal(doc.querySelector('.stamp'), null,
    'a scratch mark must not grade the question');

  click(win, strike);
  assert.equal(strike.getAttribute('aria-pressed'), 'false', 'the toggle should untoggle');
  assert.ok(!option.classList.contains('struck'));
});

test('strike toggles lock once the question is answered', { skip }, () => {
  const found = reachQuestion('ela', '#optGrid .opt-btn');
  assert.ok(found);
  const { win, doc } = found;
  click(win, doc.querySelector('#optGrid .opt-btn'));
  for (const s of doc.querySelectorAll('.opt-strike')) {
    assert.ok(s.disabled, 'a graded question should not accept more scratch marks');
  }
});

/* ================= every type reveals the answer the same way ================= */

for (const [label, selector] of [
  ['options', '#optGrid .opt-btn'],
  ['true/false', '#tfRow .tf-btn'],
  ['symbol', '#symRow .symbol-btn'],
]) {
  test(`${label}: the correct answer is revealed even on a wrong guess`, { skip }, () => {
    // true/false and symbol used to mark only the button that was clicked, and
    // the classes they added matched no CSS rule at all — so those cases graded
    // with no colour and never showed what the answer was.
    const found = reachQuestion('math', selector);
    assert.ok(found, `expected to reach a ${label} question`);
    const { win, doc } = found;

    const buttons = [...doc.querySelectorAll(selector)];
    click(win, buttons[0]);

    assert.ok(buttons.some((b) => b.classList.contains('is-correct')),
      'the correct answer should be marked whatever was clicked');
    assert.ok(buttons.every((b) => b.disabled),
      'answering should lock the remaining choices');
  });
}

/* ================= keyboard ================= */

test('digit boxes answer to the keyboard, not only the mouse', { skip }, () => {
  // They carry tabindex and a focus ring, so they look operable. Until the
  // keydown handler existed they were not, which is worse than not being
  // focusable at all — the affordance was a lie.
  const found = reachQuestion('math', '.digit-box[role="button"]');
  assert.ok(found, 'expected to reach a click-digit question');
  const { win, doc } = found;

  const box = doc.querySelector('.digit-box[role="button"]');
  assert.equal(box.getAttribute('tabindex'), '0', 'digit boxes should be reachable by tab');

  press(win, box, 'Enter');
  assert.ok(doc.querySelector('.stamp'), 'Enter should answer the question');
});

test('Space also answers a digit box', { skip }, () => {
  const found = reachQuestion('math', '.digit-box[role="button"]');
  assert.ok(found);
  const { win, doc } = found;
  press(win, doc.querySelector('.digit-box[role="button"]'), ' ');
  assert.ok(doc.querySelector('.stamp'), 'Space should answer the question');
});

test('digit boxes stop being operable once the answer lands', { skip }, () => {
  // Same argument as above, one step later in the flow. Once the question is
  // graded the boxes do nothing, but they kept role=button and tabindex=0 — so
  // a screen reader went on announcing 4-7 buttons that silently ignore you.
  const found = reachQuestion('math', '.digit-box[role="button"]');
  assert.ok(found, 'expected to reach a click-digit question');
  const { win, doc } = found;

  click(win, doc.querySelector('.digit-box[role="button"]'));
  assert.ok(doc.querySelector('.stamp'), 'the question should be graded');

  const boxes = [...doc.querySelectorAll('.digit-box')];
  assert.ok(boxes.length > 0, 'the number should still be on screen');
  for (const box of boxes) {
    assert.equal(box.getAttribute('aria-disabled'), 'true',
      'a graded digit box should announce itself as disabled');
    assert.equal(box.getAttribute('tabindex'), '-1',
      'a graded digit box should drop out of the tab order');
  }
});

/* ================= a graded question stops offering to be answered ================= */

test('the Check button goes dead once a multiselect is graded', { skip }, () => {
  // The options were disabled on grading and this wasn't, so a resolved
  // question still showed an active-looking "Check My Answers".
  const found = reachQuestion('math', '#checkBtn');
  assert.ok(found, 'expected to reach a multiselect question');
  const { win, doc } = found;

  click(win, doc.querySelector('#optGrid .opt-btn'));
  click(win, doc.querySelector('#checkBtn'));
  assert.ok(doc.querySelector('.stamp'), 'the question should be graded');
  assert.ok(doc.querySelector('#checkBtn').disabled,
    'Check My Answers should be disabled once the answer is in');
});

test('order tiles go dead once the sequence is graded', { skip }, () => {
  const found = reachQuestion('math', '#orderRow .order-tile');
  assert.ok(found, 'expected to reach an ordering question');
  const { win, doc } = found;

  const tiles = [...doc.querySelectorAll('#orderRow .order-tile')];
  for (const tile of tiles) click(win, tile);
  assert.ok(doc.querySelector('.stamp'), 'the question should be graded');

  for (const tile of doc.querySelectorAll('#orderRow .order-tile')) {
    assert.ok(tile.disabled, 'a graded order tile should be disabled');
  }
  assert.ok(doc.querySelector('#clearOrder').disabled,
    'Clear picks should be disabled once the answer is in');
});

/* ================= degraded paths ================= */

test('a question type with no renderer says so and offers a way out', { skip }, () => {
  // There was no final else. A q.type typo — or a type added to the builder but
  // not the wirer — rendered the prompt with no controls, no Check button and no
  // Next button, and nothing in the console. The only escape was the back link.
  const win = openPage('math');
  const doc = win.document;
  win.eval(`
    DetectiveGame.start({
      modes: [{ id:'x', caseNo:'01', title:'T', icon:'i', blurb:'b',
        gen: function(){ return { type:'no-such-type', prompt:'p',
          explain: function(){ return 'e'; } }; } }],
      homeIntro: 'i', trailAllFilesWord: 'one'
    });
  `);
  click(win, doc.querySelector('.case-card:not(.trail-card)'));

  assert.ok(doc.querySelector('.load-error'), 'the failure should be visible');
  assert.ok(doc.querySelector('#skipBtn'), 'there should still be a way forward');

  click(win, doc.querySelector('#skipBtn'));
  assert.ok(doc.querySelector('.next-btn'), 'skipping should advance');
});

test('a generator that throws costs one clue, not the whole page', { skip }, () => {
  const win = openPage('math');
  const doc = win.document;
  win.eval(`
    DetectiveGame.start({
      modes: [{ id:'x', caseNo:'01', title:'T', icon:'i', blurb:'b',
        gen: function(){ throw new Error('boom'); } }],
      homeIntro: 'i', trailAllFilesWord: 'one'
    });
  `);
  click(win, doc.querySelector('.case-card:not(.trail-card)'));
  assert.ok(doc.querySelector('.load-error'),
    'a throwing generator should degrade rather than leave #app frozen');
});

test('a page without #badgeNum still reaches its summary', { skip }, () => {
  // renderSummary wrote the counter BEFORE rendering, so a page missing that
  // element threw after the kid had answered every clue and left them on the
  // last question with no summary and no way forward.
  const win = openPage('math');
  const doc = win.document;
  doc.getElementById('badgeNum').remove();
  click(win, doc.querySelector('.case-card:not(.trail-card)'));
  assert.ok(playToSummary(win, doc),
    'the optional counter must not be able to strand the player');
});

test('start() refuses a config it cannot render', { skip }, () => {
  const win = openPage('math');
  win.eval(`DetectiveGame.start({ modes: [] });`);
  assert.ok(win.document.querySelector('.load-error'),
    'an empty modes array should say so rather than fail silently');

  const win2 = openPage('math');
  win2.eval(`DetectiveGame.start({ modes: [{ id:'x', caseNo:'01', title:'T', icon:'i', blurb:'b' }] });`);
  assert.ok(win2.document.querySelector('.load-error'),
    'a mode without gen() should say so');
});

/* ================= the Ledger Files' own two question types ================= */

// The engine has no idea a question can be typed into, so `input` events have
// to be raised the way a keystroke would.
function type(win, input, text) {
  input.value = text;
  input.dispatchEvent(new win.Event('input', { bubbles: true }));
}

test('a typed answer will not submit until there is a number in the box', { skip }, () => {
  // The alternative is grading an empty box as a wrong answer, which turns
  // "press the only button on screen" into the fastest way through a case that
  // exists precisely because there is nothing to guess between.
  const found = reachQuestion('ledger', '#numEntry');
  assert.ok(found, 'expected to reach a typed-answer question');
  const { win, doc } = found;

  const input = doc.querySelector('#numEntry');
  const check = doc.querySelector('#checkBtn');
  assert.ok(check.disabled, 'Check should start disabled with an empty box');

  type(win, input, 'abc');
  assert.ok(check.disabled, 'letters are not an answer');

  type(win, input, '1,250');
  assert.ok(!check.disabled, 'a number typed with a comma is still a number');
});

test('Enter submits a typed answer', { skip }, () => {
  // There is no <form> here, so nothing submits on Enter by itself — and Enter
  // is exactly what a kid presses after typing a number.
  const found = reachQuestion('ledger', '#numEntry');
  assert.ok(found, 'expected to reach a typed-answer question');
  const { win, doc } = found;

  const input = doc.querySelector('#numEntry');
  type(win, input, '425');
  press(win, input, 'Enter');
  assert.ok(doc.querySelector('.stamp'), 'Enter should grade the answer');
});

test('a graded typed answer stays readable and cannot be sent twice', { skip }, () => {
  // readOnly rather than disabled: the explanation underneath is about the
  // number in that box, and a disabled input drops out of the accessibility
  // tree — a screen reader would hear the verdict on an answer it can no
  // longer read back.
  const found = reachQuestion('ledger', '#numEntry');
  assert.ok(found, 'expected to reach a typed-answer question');
  const { win, doc } = found;

  const input = doc.querySelector('#numEntry');
  type(win, input, '425');
  click(win, doc.querySelector('#checkBtn'));

  assert.ok(doc.querySelector('.stamp'), 'the question should be graded');
  assert.equal(input.value, '425', 'the answer should still be on screen');
  assert.ok(input.readOnly, 'a graded box should not take another answer');
  assert.ok(!input.disabled, 'but it should stay in the accessibility tree');
  assert.ok(doc.querySelector('#checkBtn').disabled,
    'Check should be disabled once the answer is in');
  assert.equal(doc.querySelectorAll('.stamp').length, 1,
    'the verdict should be stamped once');
});

test('Enter on a graded typed answer does not wake the Check button', { skip }, () => {
  // The keydown handler re-read the box on every Enter, so a second press
  // after grading set check.disabled back to false — leaving an enabled button
  // that does nothing sitting beside "Next Clue →".
  const found = reachQuestion('ledger', '#numEntry');
  assert.ok(found, 'expected to reach a typed-answer question');
  const { win, doc } = found;

  const input = doc.querySelector('#numEntry');
  type(win, input, '425');
  press(win, input, 'Enter');
  assert.ok(doc.querySelector('.stamp'), 'the first Enter should grade the answer');

  press(win, input, 'Enter');
  assert.ok(doc.querySelector('#checkBtn').disabled,
    'Check should stay disabled once the answer is in');
  assert.equal(doc.querySelectorAll('.stamp').length, 1,
    'the verdict should be stamped once');
});

test('a rule-out toggle reads the option, not the drawing it hides', { skip }, () => {
  // The strip-diagram options hide their bar model from screen readers and
  // name themselves with an .sr-only sentence instead. textOf() stripped tags
  // without honouring aria-hidden, so the toggle's label read the sentence and
  // then the bag of numbers underneath it — the exact soup the sentence
  // replaces.
  const found = reachQuestion('ledger', '.mini-model');
  assert.ok(found, 'expected to reach a strip-diagram question');
  const { doc } = found;

  const wrap = doc.querySelector('.mini-model').closest('.opt-wrap');
  const label = wrap.querySelector('.opt-strike').getAttribute('aria-label');
  const spoken = wrap.querySelector('.sr-only').textContent;

  assert.equal(label, 'Rule out: ' + spoken,
    'the toggle should name the option the way a screen reader hears it');
  assert.ok(!/aria-hidden/.test(label), 'no markup should leak into the label');
});

test('a chip group holds one pick at a time', { skip }, () => {
  const found = reachQuestion('ledger', '.chip-group');
  assert.ok(found, 'expected to reach a choose-from-each-group question');
  const { win, doc } = found;

  const chips = [...doc.querySelectorAll('.chip-group')[0].querySelectorAll('.chip')];
  click(win, chips[0]);
  click(win, chips[1]);
  assert.ok(!chips[0].classList.contains('chosen'), 'the first pick should be replaced');
  assert.ok(chips[1].classList.contains('chosen'), 'the second pick should be held');
  // aria-pressed is how the state reaches a screen reader; the class only
  // reaches the eye.
  assert.equal(chips[0].getAttribute('aria-pressed'), 'false');
  assert.equal(chips[1].getAttribute('aria-pressed'), 'true');
});

test('a half-finished statement cannot be submitted', { skip }, () => {
  // The two halves are scored as one answer, so submitting one of them is not
  // a partial answer — it is a free way past the half that was left blank.
  const found = reachQuestion('ledger', '.chip-group');
  assert.ok(found, 'expected to reach a choose-from-each-group question');
  const { win, doc } = found;

  const groups = [...doc.querySelectorAll('.chip-group')];
  assert.ok(groups.length >= 2, 'the statement should have at least two groups');
  const check = doc.querySelector('#checkBtn');
  assert.ok(check.disabled, 'Check should start disabled');

  click(win, groups[0].querySelector('.chip'));
  assert.ok(check.disabled, 'one group answered is not the whole statement');

  for (const group of groups.slice(1)) click(win, group.querySelector('.chip'));
  assert.ok(!check.disabled, 'every group answered should unlock Check');
});

test('grading a statement shows the answer in every group', { skip }, () => {
  // Scored all-or-nothing, revealed group by group: a kid who got the number
  // right and the reason wrong has to be able to see which half they lost.
  const found = reachQuestion('ledger', '.chip-group');
  assert.ok(found, 'expected to reach a choose-from-each-group question');
  const { win, doc } = found;

  const groups = [...doc.querySelectorAll('.chip-group')];
  for (const group of groups) click(win, group.querySelector('.chip'));
  click(win, doc.querySelector('#checkBtn'));

  assert.ok(doc.querySelector('.stamp'), 'the statement should be graded');
  for (const group of groups) {
    const chips = [...group.querySelectorAll('.chip')];
    assert.equal(chips.filter((c) => c.classList.contains('is-correct')).length, 1,
      'each group should show exactly one right answer, whatever was picked');
    assert.ok(chips.every((c) => c.disabled), 'a graded group should stop taking picks');
  }
  assert.ok(doc.querySelector('#checkBtn').disabled,
    'Check should be disabled once the statement is graded');
});

test('the trail card is named by the game, not by the engine', { skip }, () => {
  // The default name talks about numbers, which is wrong on three of the six
  // games here. It stays the default so the math pages are untouched, and a
  // game that says otherwise has to actually get its own name onto the card.
  const MODE = `[{ id:'x', caseNo:'01', title:'T', icon:'i', blurb:'b', gen:function(){
    return { type:'mcq-simple', prompt:'p', options:[{key:'a',label:'A'}],
             correctKey:'a', explain:function(){ return 'e'; } };
  } }]`;

  const win = openPage('math');
  win.eval(`DetectiveGame.start({ modes: ${MODE} });`);
  assert.match(win.document.querySelector('#trailCard').textContent, /Follow the Numbers/,
    'a game that names no trail keeps the default');

  const win2 = openPage('math');
  win2.eval(`DetectiveGame.start({ modes: ${MODE}, trailTitle: 'The Trail \u2014 Cross the State' });`);
  assert.match(win2.document.querySelector('#trailCard').textContent, /Cross the State/,
    'a configured trail title should reach the card');
  assert.doesNotMatch(win2.document.querySelector('#trailCard').textContent, /Follow the Numbers/);
});

/* ================= structure ================= */

for (const game of Object.keys(GAMES)) {
  test(`${game}: the page has the landmarks and fallbacks it claims`, { skip }, () => {
    const doc = openPage(game).document;
    assert.ok(doc.querySelector('main'), 'there should be a main landmark to skip to');
    assert.ok(doc.querySelector('noscript'),
      'the page renders entirely from JS, so it needs a no-JS message');
  });
}

/*
  The bonus study pages' typed answer (bonus-quiz.js, type: 'input'). Same
  rules as the Ledger's box above, on a different engine: Dottie's Decimal
  Bakery is the page that asks for typed decimals.
*/
const BAKERY = siteModules.get('assets/js/decimal-bakery-content.js');

// Open the bakery's quiz on its first typed-answer question.
function bakeryTyped() {
  const i = BAKERY.questions.findIndex((q) => q.type === 'input');
  assert.ok(i >= 0, 'the bakery should have a typed-answer question');
  const win = openPage('decimalBakery', { hash: '#quiz' });
  const doc = win.document;
  click(win, doc.querySelector(`#dots .dot[data-i="${i}"]`));
  const input = doc.querySelector('#ans');
  assert.ok(input, 'the typed-answer box should be on screen');
  return { win, doc, input, q: BAKERY.questions[i] };
}
const graded = (doc) => !doc.querySelector('#explain').hidden;

test('study page: something that is not a number is sent back without costing a try', { skip }, () => {
  const { win, doc, input, q } = bakeryTyped();
  type(win, input, 'abc');
  click(win, doc.querySelector('#check'));
  assert.ok(!graded(doc), 'letters should not be graded');
  assert.match(doc.querySelector('#fb').textContent, /Type a number/);

  // Still a first try, so a right answer now earns the star.
  type(win, input, q.show);
  click(win, doc.querySelector('#check'));
  assert.ok(graded(doc), 'the answer should be graded');
  assert.match(doc.querySelector('#fb').textContent, /First try/);
});

test('study page: a comma decimal point is read as a decimal point', { skip }, () => {
  // 2,37 is what a comma-region phone keypad types for 2.37. Read as 237 it
  // would cost the kid the star for a right answer.
  const { win, doc, input, q } = bakeryTyped();
  type(win, input, q.show.replace('.', ','));
  press(win, input, 'Enter');
  assert.ok(graded(doc), 'Enter should grade the answer');
  assert.match(doc.querySelector('#fb').textContent, /First try/, `${input.value} should be right`);
});

test('study page: a graded typed answer stays readable', { skip }, () => {
  const { win, doc, input, q } = bakeryTyped();
  const typed = ' ' + q.show + '0 ';
  type(win, input, typed);
  click(win, doc.querySelector('#check'));
  assert.ok(graded(doc));
  assert.equal(input.value, typed, 'the answer the kid typed should still be on screen');
  assert.ok(input.readOnly, 'a graded box should not take another answer');
  assert.equal(input.getAttribute('aria-readonly'), 'true');
  assert.ok(!input.disabled, 'but it should stay in the accessibility tree');
});

test('study page: two wrong tries show the answer in a box that stays readable', { skip }, () => {
  const { win, doc, input, q } = bakeryTyped();
  const wrong = String(q.answer + 1);
  type(win, input, wrong);
  click(win, doc.querySelector('#check'));
  assert.ok(!graded(doc), 'one wrong try leaves a second one');
  assert.ok(!input.readOnly, 'the box should still take the second try');

  type(win, input, wrong);
  click(win, doc.querySelector('#check'));
  assert.ok(graded(doc), 'the second wrong try should reveal the answer');
  assert.equal(input.value, q.show);
  assert.ok(input.readOnly && !input.disabled);
});

/*
  Nova's Sky Watch (games/science/sky-watch.html): the Learn section's own
  widgets, driven the way a kid drives them.
*/

// What a screen reader says for a button: its aria-label, else the text it
// holds outside aria-hidden parts.
function spokenName(el) {
  const label = el.getAttribute('aria-label');
  if (label && label.trim()) return label.trim();
  const walk = (n) => n.nodeType === 3 ? n.textContent
    : n.nodeType === 1 && n.getAttribute('aria-hidden') !== 'true' ? [...n.childNodes].map(walk).join('') : '';
  return walk(el).trim();
}

test('Sky Watch: every Learn button has a name a screen reader can say', { skip }, () => {
  const win = openPage('skyWatch');
  const doc = win.document;
  const unnamed = () => [...doc.querySelectorAll('#view-learn button')]
    .filter((b) => !spokenName(b)).map((b) => b.id || b.className || b.outerHTML.slice(0, 80));
  assert.deepEqual(unnamed(), [], 'when the page opens');
  click(win, doc.querySelector('#heroMoon')); // a tap redraws the Moon inside the button
  assert.deepEqual(unnamed(), [], 'after tapping the hero Moon');
});

test('Sky Watch: the Year Wheel never says something about a month that its numbers disprove', { skip }, () => {
  // Each gauge shows the month's own number above a line about the pattern.
  // "Shortest days" under January's 10 hours 24 minutes, with December at
  // 10 hours 12, tells the kid the pattern she is studying is wrong. A line
  // that names the season is a claim about the whole season; one that does
  // not is a claim about the month on screen.
  const win = openPage('skyWatch');
  const doc = win.document;
  const slider = doc.querySelector('#month');
  const GAUGES = { wTempT: 'temp', wDayT: 'daylight', wSunT: 'sun' };
  const MOST = { hottest: 'max', coldest: 'min', longest: 'max', shortest: 'min', highest: 'max', lowest: 'min' };
  const TREND = { warmer: 'up', cooler: 'down', longer: 'up', shorter: 'down', higher: 'up', lower: 'down' };
  const seasons = [...new Set(MONTHS.map((m) => m.season))];
  const average = (season, k) => {
    const ms = MONTHS.filter((m) => m.season === season);
    return ms.reduce((sum, m) => sum + m[k], 0) / ms.length;
  };
  for (let i = 0; i < 12; i++) {
    slider.value = String(i);
    slider.dispatchEvent(new win.Event('input', { bubbles: true }));
    const M = MONTHS[i], next = MONTHS[(i + 1) % 12];
    for (const [id, k] of Object.entries(GAUGES)) {
      const line = doc.getElementById(id).textContent.toLowerCase();
      assert.ok(line.trim(), `${M.name}: #${id} is empty`);
      const where = `${M.name}, ${k} ${M[k]}, "${line}"`;
      for (const [word, end] of Object.entries(MOST)) {
        if (!new RegExp(`\\b${word}\\b`).test(line)) continue;
        const better = (a, b) => (end === 'max' ? b > a : b < a);
        if (/\bseason\b/.test(line)) {
          const top = seasons.reduce((a, b) => (better(average(a, k), average(b, k)) ? b : a));
          assert.equal(top, M.season, `${where}: ${M.season} is not the ${word} season`);
        } else {
          const top = MONTHS.reduce((a, b) => (better(a[k], b[k]) ? b : a));
          assert.equal(top.name, M.name, `${where}: ${top.name} is the ${word} month, not ${M.name}`);
        }
      }
      for (const [word, dir] of Object.entries(TREND)) {
        if (!new RegExp(`\\b${word}\\b`).test(line)) continue;
        assert.ok(dir === 'up' ? next[k] > M[k] : next[k] < M[k], `${where}: ${next.name} (${next[k]}) is not ${word}`);
      }
    }
  }
});

test('Sky Watch: "Play a whole year" plays twelve months and stops', { skip }, () => {
  // It used to loop forever, beeping and announcing a month every second.
  const win = openPage('skyWatch');
  const doc = win.document;
  const ticks = [];
  let cleared = 0;
  win.setInterval = (fn) => { ticks.push(fn); return ticks.length; };
  win.clearInterval = () => { cleared++; };
  const play = doc.querySelector('#playYear'), slider = doc.querySelector('#month');
  const start = slider.value;
  click(win, play);
  assert.equal(ticks.length, 1, 'playing starts one timer');
  for (let n = 0; n < 11; n++) ticks[0]();
  assert.equal(play.getAttribute('aria-pressed'), 'true', 'still playing after 11 months');
  ticks[0]();
  assert.equal(slider.value, start, 'a whole year ends on the month it started from');
  assert.equal(play.getAttribute('aria-pressed'), 'false', 'and then it stops');
  assert.match(play.textContent, /Play a whole year/);
  assert.equal(cleared, 1, 'the timer is cleared');
});

test('Sky Watch: dragging the Year Wheel slider says the month once', { skip }, () => {
  // The slider's aria-valuetext already says "August, Summer". A live region
  // that starts "August is in summer" made a screen reader say it twice.
  const win = openPage('skyWatch');
  const doc = win.document;
  const slider = doc.querySelector('#month'), say = doc.querySelector('#wSay');
  slider.value = '7';
  slider.dispatchEvent(new win.Event('input', { bubbles: true }));
  assert.match(slider.getAttribute('aria-valuetext'), /August/);
  assert.doesNotMatch(say.textContent, /August/, say.textContent);
  assert.match(say.textContent, /97 degrees/, 'it still reads out the gauges');
  // A season button moves the slider without the slider speaking, so there
  // the live region is what names the month.
  click(win, doc.querySelector('.seasonjump button[data-s="winter"]'));
  assert.match(say.textContent, /January/, say.textContent);
});

test('Sky Watch: a wrong tap in the season sorter does not say there is one other choice', { skip }, () => {
  // The sorter has four seasons to pick from; "try the other choice" is the
  // engine's line for a two-way sorter.
  const SKY = siteModules.get('assets/js/sky-watch-content.js');
  const win = openPage('skyWatch');
  const doc = win.document;
  const sorter = doc.querySelector('[data-sorter="clues"]');
  const buttons = [...sorter.querySelectorAll('.sbig')];
  assert.equal(buttons.length, 4);
  const shown = sorter.querySelector('.sorter-item').textContent;
  const it = SKY.sorters.clues.items.find((x) => shown.includes(x.t));
  click(win, buttons.find((_, j) => j !== it.a));
  const fb = sorter.querySelector('.sorter-fb');
  assert.match(fb.className, /oops/);
  assert.doesNotMatch(fb.textContent, /the other choice/, fb.textContent);
});

test('Sky Watch: the Moon Lab says how much is lit in words that agree with the phase', { skip }, () => {
  // Night 7 is a first quarter, "The right half is lit", and it read
  // "46% of the face we see is lit" right under it.
  const win = openPage('skyWatch');
  const doc = win.document;
  const WORDS = { 'New Moon': /^(None|Almost none) /, 'Full Moon': /^(All|Almost all) /, Quarter: /^About half /, Crescent: /^Less than half /, Gibbous: /^More than half / };
  for (let night = 0; night < 30; night++) {
    const name = doc.querySelector('#labName').textContent, amount = doc.querySelector('#labPct').textContent;
    const key = Object.keys(WORDS).find((k) => name.includes(k));
    assert.match(amount, WORDS[key], `night ${night}, ${name}: "${amount}"`);
    click(win, doc.querySelector('#nightNext'));
  }
});

test('Sky Watch: Name that Moon describes its moon to a screen reader', { skip }, () => {
  // The picture was labeled only "Which phase is this moon?".
  const win = openPage('skyWatch');
  const label = win.document.querySelector('#nameMoon .nmmoon svg').getAttribute('aria-label');
  assert.match(label, /lit on the (right|left)|Dark|Fully lit/, label);
});

/*
  Nova's Night Flight (games/science/night-flight.html): the engine driven
  through a real DOM, in real time (jsdom runs requestAnimationFrame at 60 fps).
  Math.random is pinned to 0, so the first stop is the tilt fact and its
  question is q-tilt1. Its choices are shuffled, so the tests find the right
  one by its words.
*/
const { VOICE } = await import('../assets/js/night-flight-voice.js');
const NF_KEY = 'night-flight-v1';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 7000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await wait(25); }
  return fn();
}
const nfSave = (over = {}) => ({ v: 1, best: 0, runs: 0, muted: true, progress: { missed: [], lastSeen: {}, tick: 0 }, lastQ: { tilt: 's2' }, run: null, ...over });
// The window closes when the test ends, pass or fail: an open one keeps its
// animation loop, and the test process, running.
function openFlight(t, { save = nfSave(), setup = null } = {}) {
  const win = openPage('nightFlight', {
    url: 'http://localhost/games/science/night-flight',
    setup(win) {
      win.Math.random = () => 0;
      if (save) win.localStorage.setItem(NF_KEY, JSON.stringify(save));
      if (setup) setup(win);
    },
  });
  t.after(() => win.close());
  return win;
}
// Land now, wait for the glide down, and go on to the question.
async function landAndAsk(win) {
  const doc = win.document;
  click(win, doc.querySelector('#landBtn'));
  assert.ok(await until(() => !doc.querySelector('#stop').hidden && doc.querySelector('#toQ')), 'the stop never opened');
  click(win, doc.querySelector('#toQ'));
}
const picks = (doc) => [...doc.querySelectorAll('#stop .opt .pick')];
const TILT1_RIGHT = /imaginary line through the North and South Poles/;
const rightPick = (doc) => picks(doc).find((b) => TILT1_RIGHT.test(b.textContent));
const wrongPick = (doc) => picks(doc).find((b) => !b.disabled && !TILT1_RIGHT.test(b.textContent));
const key = (win, target, k, init = {}) => { const e = new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }); target.dispatchEvent(e); return e; };

test('Night Flight: on a phone, Nova rests above the Pause and Land now buttons', { skip }, async (t) => {
  // A 375-wide phone: the stage is 339 x 320 and the buttons sit in its bottom
  // right, reaching left past Nova. Gliding with nothing held, she sinks to her
  // lowest spot; none of her may be under the buttons.
  const STAGE = { left: 18, top: 80, width: 339, height: 320 }, CTRLS = { left: 111, top: 341, width: 231, height: 44 };
  const rect = (b) => ({ ...b, x: b.left, y: b.top, right: b.left + b.width, bottom: b.top + b.height });
  const win = openFlight(t, { setup(w) {
    const orig = w.Element.prototype.getBoundingClientRect;
    w.Element.prototype.getBoundingClientRect = function () {
      if (this.id === 'stage') return rect(STAGE);
      if (this.classList && this.classList.contains('ctrls')) return rect(CTRLS);
      return orig.call(this);
    };
  } });
  const doc = win.document;
  click(win, doc.querySelector('#go'));
  await wait(3500);
  const nova = doc.querySelector('#sky .nova-fly').parentNode;
  const y = Number(/translate\([\d.]+ ([\d.]+)\)/.exec(nova.getAttribute('transform'))[1]);
  const scale = STAGE.height / 450;                       // the sky is 450 tall, shown at the stage's height
  const ctrlsTop = (CTRLS.top - STAGE.top) / scale;
  assert.ok(y + 47 <= ctrlsTop, `Nova's lowest point is at ${(y + 47).toFixed(0)}, under the buttons' top at ${ctrlsTop.toFixed(0)}`);
});

test('Night Flight: on a touch screen, sound wakes up on the tap that ends, not only the touch that starts it', { skip }, async (t) => {
  // Safari on an iPad lets audio start only from a gesture that ends (pointerup,
  // touchend, click) or a key. The stand-in AudioContext obeys the same rule.
  const OK = new Set(['pointerup', 'touchend', 'click', 'mouseup', 'keydown']);
  const win = openFlight(t, { save: nfSave({ muted: false }), setup(w) {
    w.fetch = () => Promise.reject(new Error('offline'));
    w.AudioContext = class {
      constructor() { this.state = 'suspended'; this.currentTime = 0; this.destination = {}; w.__ac = this; }
      resume() { if (w.event && OK.has(w.event.type)) this.state = 'running'; return Promise.resolve(); }
      suspend() { this.state = 'suspended'; return Promise.resolve(); }
      decodeAudioData() { return Promise.reject(new Error('no audio')); }
    };
  } });
  const doc = win.document, stage = doc.querySelector('#stage');
  stage.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
  stage.dispatchEvent(new win.PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
  assert.ok(win.__ac, 'no AudioContext was made after the first tap');
  assert.equal(win.__ac.state, 'running');
});

test('Night Flight: every line Nova says is on screen, and focus stays in the question after a wrong pick', { skip }, async (t) => {
  const win = openFlight(t);
  const doc = win.document, cap = doc.querySelector('#novaSay');
  const shown = () => (cap && !cap.hidden ? cap.textContent.trim() : '');
  click(win, doc.querySelector('#go'));
  assert.equal(shown(), VOICE.n_welcome.text, 'the welcome line');
  await landAndAsk(win);
  assert.match(doc.querySelector('#stopTitle').textContent, /axis/, 'expected q-tilt1');
  click(win, wrongPick(doc));
  const fb = () => doc.querySelector('#fb').textContent.replace(/\s+/g, ' ');
  assert.ok(fb().includes(VOICE.n_tryagain1.text), `the try-again line is not shown: "${fb()}"`);
  const f = doc.activeElement;
  assert.ok(f && f.classList.contains('pick') && !f.disabled && doc.querySelector('#stop').contains(f),
    `focus went to ${f && (f.id || f.tagName)}, not an answer still open`);
  click(win, rightPick(doc));                                  // right on the second try
  assert.ok(fb().includes(VOICE.n_right1.text), `the got-it line is not shown: "${fb()}"`);
  click(win, doc.querySelector('#takeoffBtn'));
  assert.equal(shown(), VOICE.n_takeoff1.text, 'the take-off line');
});

test('Night Flight: a mouse click on Sound mid-flight hands Space back to the sky', { skip }, (t) => {
  const win = openFlight(t);
  const doc = win.document;
  click(win, doc.querySelector('#go'));
  doc.querySelector('#mute').focus();
  doc.querySelector('#mute').dispatchEvent(new win.MouseEvent('click', { bubbles: true, detail: 1 }));
  assert.equal(doc.activeElement, doc.querySelector('#stage'));
});

test('Night Flight: odd saved progress (a fact id that no longer exists, missing fields) still lands and asks', { skip }, async (t) => {
  const win = openFlight(t, { save: nfSave({
    runs: 1, lastQ: null,
    progress: { missed: ['gone', 'tilt'], lastSeen: { gone: 3 } },
    run: { leg: 1, score: 'x', firsts: 0, log: [{ id: 'gone', ok: false }] },
  }) });
  const doc = win.document;
  click(win, doc.querySelector('#cont'));
  assert.match(doc.querySelector('#score').textContent, /^\d+$/);
  await landAndAsk(win);
  assert.ok(doc.querySelector('#stop .qtext')?.textContent.trim(), 'no question was asked');
});

test('Night Flight: Space never scrolls the page once a flight is on, and the sky comes back into view at take-off', { skip }, async (t) => {
  // She is often still holding Space when the moonlight runs out. Left alone,
  // the browser scrolls the page on Space, and the next leg starts with the
  // moonlight bar and the top of the sky above the screen.
  const win = openFlight(t);
  const doc = win.document, stage = doc.querySelector('#stage');
  let shown = 0;
  stage.scrollIntoView = () => { shown++; };
  assert.equal(key(win, doc.body, ' ').defaultPrevented, false, 'before the flight, Space is the browser\u2019s');
  click(win, doc.querySelector('#go'));
  assert.ok(key(win, stage, ' ').defaultPrevented, 'flying');
  click(win, doc.querySelector('#landBtn'));
  assert.ok(key(win, stage, ' ').defaultPrevented, 'gliding down to the landing');
  assert.ok(await until(() => !doc.querySelector('#stop').hidden && doc.querySelector('#toQ')), 'the stop never opened');
  assert.ok(key(win, doc.querySelector('#stopTitle'), ' ').defaultPrevented, 'on the fact card');
  assert.equal(key(win, doc.querySelector('#toQ'), ' ').defaultPrevented, false, 'Space on a button still presses it');
  click(win, doc.querySelector('#toQ'));
  click(win, rightPick(doc));
  const go = doc.querySelector('#takeoffBtn');
  assert.ok(key(win, go, 'Enter', { repeat: true }).defaultPrevented, 'a held Enter must not skip the explanation');
  assert.equal(key(win, go, 'Enter').defaultPrevented, false, 'a fresh Enter presses Take off');
  const before = shown;
  click(win, go);
  assert.ok(shown > before, 'the sky was not brought back into view at take-off');
  click(win, doc.querySelector('#pauseBtn'));
  assert.ok(key(win, doc.querySelector('#pauseTitle'), ' ').defaultPrevented, 'paused');
});

test('Night Flight: Gus waits for Nova to finish her landing line, then a beat of quiet', { skip }, async (t) => {
  // A stand-in for Web Audio that records what starts and stops (by file name,
  // without the build's hash). A line ends only when the test says so, the way
  // a real one ends only when it has played.
  const log = [], live = new Map();
  const win = openFlight(t, { save: nfSave({ muted: false }), setup(w) {
    w.fetch = (url) => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({ name: String(url).split('/').pop().replace(/(-[\w-]{8})?\.mp3$/, '') }) });
    w.AudioContext = class {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
      resume() { return Promise.resolve(); }
      suspend() { return Promise.resolve(); }
      decodeAudioData(b, res) { res(b); return Promise.resolve(b); }
      createGain() { return { gain: { value: 1 }, connect: (d) => d }; }
      createBufferSource() {
        const src = { buffer: null, onended: null, connect: (d) => d,
          start() { log.push(src.buffer.name); live.set(src.buffer.name, src); },
          stop() { log.push('cut ' + src.buffer.name); } };
        return src;
      }
    };
  } });
  const doc = win.document;
  click(win, doc.querySelector('#go'));
  await until(() => log.includes('n_welcome'));
  click(win, doc.querySelector('#landBtn'));
  assert.ok(await until(() => log.includes('n_land2')), `the landing line never started: ${log.join(', ')}`);
  assert.ok(await until(() => !doc.querySelector('#stop').hidden && doc.querySelector('#toQ')), 'the stop never opened');
  // The card is open and Nova is still talking: well past the old 450 ms, Gus has not cut in.
  await wait(1200);
  assert.ok(!log.includes('g_tilt') && !log.includes('cut n_land2'), `Gus talked over Nova: ${log.join(', ')}`);
  live.get('n_land2').onended();
  await wait(400);
  assert.ok(!log.includes('g_tilt'), 'no pause between Nova\u2019s landing line and Gus');
  assert.ok(await until(() => log.includes('g_tilt'), 2000), 'Gus never spoke');
});

const nfRun = (leg, score = 0) => nfSave({ runs: 1, run: { leg, score, firsts: 0, log: [] } });
const pops = (doc) => [...doc.querySelectorAll('#sky .pop')].map((p) => p.textContent);

test('Night Flight: the third leg warns about shooting stars, then one costs moonlight and never the run', { skip }, async (t) => {
  const win = openFlight(t, { save: nfRun(2) });
  const doc = win.document;
  click(win, doc.querySelector('#cont'));
  const hint = doc.querySelector('#dangerHint');
  assert.equal(hint.hidden, false);
  assert.match(hint.textContent, /shooting stars/i);
  assert.ok(await until(() => doc.querySelector('#sky .cometwarn'), 9000), 'no warning glow');
  assert.equal(hint.hidden, true, 'a warning came while the heads-up still covered part of the sky');
  assert.ok(await until(() => pops(doc).some((p) => /−8/.test(p)), 6000), 'the shooting star never hit a gliding Nova');
  assert.equal(doc.querySelector('#stop').hidden, true, 'a hit must not end the leg');
  assert.equal(doc.querySelector('#landBtn').disabled, false);
});

test('Night Flight: the first two legs have no shooting stars and no heads-up', { skip }, async (t) => {
  const win = openFlight(t, { save: nfRun(1) });
  const doc = win.document;
  click(win, doc.querySelector('#cont'));
  assert.equal(doc.querySelector('#dangerHint').hidden, true);
  await wait(5500);
  assert.equal(doc.querySelector('#sky .cometwarn, #sky .comet, #sky .storm'), null);
});

test('Night Flight: from the fifth leg a storm cloud steals stars, never below zero, and costs no moonlight', { skip }, async (t) => {
  const win = openFlight(t, { save: nfRun(4, 3) });
  const doc = win.document;
  click(win, doc.querySelector('#cont'));
  assert.match(doc.querySelector('#dangerHint').textContent, /storm cloud/i);
  assert.ok(await until(() => doc.querySelector('#sky .storm'), 8000), 'no storm cloud');
  assert.ok(await until(() => pops(doc).some((p) => /−3 ⭐/.test(p)), 15000), 'the storm cloud never caught a gliding Nova');
  assert.equal(doc.querySelector('#score').textContent, '0');
  assert.equal(doc.querySelectorAll('#sky .storm').length, 1, 'one storm cloud at a time');
});

test('Night Flight: nothing new hits during the glide down, and a warning is called off at landing', { skip }, async (t) => {
  const win = openFlight(t, { save: nfRun(2) });
  const doc = win.document;
  click(win, doc.querySelector('#cont'));
  assert.ok(await until(() => doc.querySelector('#sky .cometwarn'), 9000));
  click(win, doc.querySelector('#landBtn'));
  assert.equal(doc.querySelector('#sky .cometwarn'), null);
  assert.ok(await until(() => !doc.querySelector('#stop').hidden, 7000));
  assert.ok(!pops(doc).some((p) => /−/.test(p)));
});

test('Night Flight: under reduced motion a hit never shakes the sky', { skip }, async (t) => {
  const win = openFlight(t, { save: nfRun(2), setup(w) { w.matchMedia = () => ({ matches: true, addEventListener() {} }); } });
  const doc = win.document;
  click(win, doc.querySelector('#cont'));
  assert.ok(await until(() => pops(doc).some((p) => /−8/.test(p)), 14000), 'no hit');
  assert.equal(doc.querySelector('#stage').classList.contains('bumped'), false);
});

test('Night Flight: How to play is open on a first visit', { skip }, (t) => {
  const win = openFlight(t);                                    // runs: 0, no run in progress
  const howto = win.document.querySelector('#howto');
  assert.equal(howto.tagName, 'DETAILS');
  assert.equal(howto.open, true);
  assert.match(howto.querySelector('summary').textContent, /How to play/);
});

test('Night Flight: How to play is folded once she has flown, and opens with one tap', { skip }, (t) => {
  for (const save of [nfSave({ runs: 1 }), nfSave({ run: { leg: 2, score: 0, firsts: 0, log: [] } })]) {
    const win = openFlight(t, { save });
    const howto = win.document.querySelector('#howto');
    assert.equal(howto.open, false, JSON.stringify(save.run));
  }
});

const big = (win) => win.document.documentElement.classList.contains('bigsky');
const fsBtn = (doc) => doc.querySelector('#fsBtn');

test('Night Flight: the Full screen button fills the screen and leaves it, even with no browser full screen', { skip }, (t) => {
  const win = openFlight(t);                                    // jsdom has no requestFullscreen
  const doc = win.document;
  assert.equal(fsBtn(doc).getAttribute('aria-label'), 'Full screen');
  click(win, fsBtn(doc));                                       // on the start screen
  assert.equal(big(win), true);
  assert.equal(fsBtn(doc).getAttribute('aria-label'), 'Leave full screen');
  click(win, doc.querySelector('#go'));
  click(win, fsBtn(doc));
  assert.equal(big(win), false);
  assert.equal(fsBtn(doc).getAttribute('aria-label'), 'Full screen');
});

test('Night Flight: a browser that refuses full screen still gets the big sky', { skip }, async (t) => {
  // setup runs before the page is parsed, when there is no <html> yet: the stand-in goes on every element.
  let asked = null;
  const win = openFlight(t, { setup(w) { w.Element.prototype.requestFullscreen = function () { asked = this; return Promise.reject(new Error('no')); }; } });
  click(win, fsBtn(win.document));
  await wait(20);
  assert.equal(asked, win.document.documentElement, 'the whole page asks for full screen');
  assert.equal(big(win), true);
});

test('Night Flight: leaving the browser’s full screen another way (Esc, a swipe) leaves the big sky too', { skip }, async (t) => {
  let exits = 0;
  const win = openFlight(t, { setup(w) {
    const d = w.document;
    w.Element.prototype.requestFullscreen = () => { Object.defineProperty(d, 'fullscreenElement', { value: d.documentElement, configurable: true }); return Promise.resolve(); };
    d.exitFullscreen = () => { exits++; Object.defineProperty(d, 'fullscreenElement', { value: null, configurable: true }); return Promise.resolve(); };
  } });
  const doc = win.document;
  click(win, fsBtn(doc));
  assert.equal(big(win), true);
  Object.defineProperty(doc, 'fullscreenElement', { value: null, configurable: true });   // the browser left on its own
  doc.dispatchEvent(new win.Event('fullscreenchange'));
  assert.equal(big(win), false);
  assert.equal(fsBtn(doc).getAttribute('aria-label'), 'Full screen');
  assert.equal(exits, 0, 'it was already out; nothing to exit');
  click(win, fsBtn(doc)); click(win, fsBtn(doc));               // on, then off with the button
  assert.equal(exits, 1);
});

test('Night Flight: in full screen a stop still opens and is answered', { skip }, async (t) => {
  const win = openFlight(t);
  const doc = win.document;
  click(win, doc.querySelector('#go'));
  click(win, fsBtn(doc));
  await landAndAsk(win);
  click(win, rightPick(doc));
  assert.ok(doc.querySelector('#takeoffBtn'), 'no Take off after a right answer');
  assert.equal(big(win), true, 'a stop must not drop her out of full screen');
});

test('Night Flight: a mouse click on Full screen mid-flight hands Space back to the sky', { skip }, (t) => {
  const win = openFlight(t);
  const doc = win.document;
  click(win, doc.querySelector('#go'));
  fsBtn(doc).focus();
  fsBtn(doc).dispatchEvent(new win.MouseEvent('click', { bubbles: true, detail: 1 }));
  assert.equal(doc.activeElement, doc.querySelector('#stage'));
});

/*
  Biscuit's Bake Sale Stand (games/math/bake-sale-stand.html). The page's
  start() call gets window.__testOpts here (see BONUS_DOM in load-game.js):
  every wait is zero, and each problem is handed to the test as it is made, so
  a test can answer it right or wrong without reading the answer off the page.
*/
const BSS_KEY = 'bake-sale-stand-v1';
const { PIECES, dec: bssDec } = await import('../assets/js/bake-sale-stand-problems.js');
function openStand(t, { save, setup } = {}) {
  const win = openPage('bakeSaleStand', {
    url: 'http://localhost/games/math/bake-sale-stand',
    setup(w) {
      w.__testOpts = { timeScale: 0, onProblem: (p) => { w.__p = p; } };
      if (save !== undefined) w.localStorage.setItem(BSS_KEY, typeof save === 'string' ? save : JSON.stringify(save));
      if (setup) setup(w);
    },
  });
  t.after(() => win.close());
  return win;
}
const bssSave = (over = {}) => ({ v: 1, tips: 0, owned: [], worn: { hat: 'chef-hat' }, days: 1, missed: [], receipts: [], today: null, muted: true, ...over });
const typeOn = (win, text) => { for (const ch of text) key(win, win.document.body, ch); };
const tipsShown = (doc) => doc.querySelector('#tips').textContent.trim();
// Wait for the customer's job to be on the counter, ready for an answer.
const jobReady = (win) => until(() => win.__p && win.document.querySelector('#answer') && win.document.querySelector('#jobTitle'));
// Fewest bills and coins worth `c` cents.
const piecesFor = (c) => Object.entries(PIECES).flatMap(([k, v]) => { const n = Math.floor(c / v); c -= n * v; return Array(n).fill(k); });
/*
  Answer the problem on the counter, right or wrong, the way a kid would. After
  a miss her answer stays up, so each answer starts by taking the old one back;
  and a second wrong answer is a different one, because the same answer again
  is not a second try.
*/
function answer(win, right) {
  const doc = win.document, p = win.__p;
  const check = () => click(win, doc.querySelector('#checkBtn'));
  const picks = () => [...doc.querySelectorAll('#answer .opt .pick')];
  const nth = right ? 0 : (p.__wrongs = (p.__wrongs || 0) + 1);       // 1 for the first wrong answer, 2 for the second
  if (p.kind === 'typed') {
    typeOn(win, String((right ? p.answer : p.answer + nth) / 100));
    key(win, doc.body, 'Enter');
  } else if (p.kind === 'mc') {
    click(win, right ? picks()[p.answer] : picks().find((b, i) => i !== p.answer && !b.disabled));
  } else if (p.kind === 'multi') {
    for (const b of picks()) if (b.getAttribute('aria-pressed') === 'true') click(win, b);
    const wrong = picks().findIndex((b, i) => !p.answers.includes(i));
    for (const i of right ? p.answers : [p.answers[nth === 1 ? 0 : 1], wrong]) click(win, picks()[i]);
    check();
  } else if (p.kind === 'change') {
    click(win, doc.querySelector('#emptyBtn'));
    for (const k of piecesFor(p.answer + nth)) click(win, doc.querySelector(`#answer .piece[data-k="${k}"]`));
    check();
  } else if (p.kind === 'order') {
    for (let b = doc.querySelector('#slots .placed'); b; b = doc.querySelector('#slots .placed')) click(win, b);
    const wrong = nth === 1 ? [...p.answer].reverse() : [...p.answer.slice(1), p.answer[0]];
    for (const i of right ? p.answer : wrong) click(win, doc.querySelector(`#pool .card-chip[data-i="${i}"]`));
    check();
  } else throw new Error(`no way to answer a ${p.kind}`);
}
async function nextCustomer(win) {
  const doc = win.document;
  const go = await until(() => { const b = doc.querySelector('#nextBtn'); return b && !b.disabled && b; });
  assert.ok(go, 'the Next button never woke up');
  win.__p = null;
  click(win, go);
}

test('Bake Sale Stand: a day opens with the gentle ring-up, and the real keyboard rings it up', { skip }, async (t) => {
  const win = openStand(t);
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  assert.ok(await jobReady(win), 'no customer came');
  const p = win.__p;
  assert.equal(p.job, 'ringUp');
  assert.equal(p.lines.length, 2, 'a gentle two-item order');
  const typed = String(p.answer / 100);                       // 3.5, not 3.50: the register reads both
  typeOn(win, typed);
  assert.ok(doc.querySelector('#regShow').textContent.includes(typed), 'the register shows what was typed');
  key(win, doc.body, 'Enter');
  assert.match(doc.querySelector('#fb').className, /good/);
  assert.equal(tipsShown(doc), '$0.85');
  assert.equal(JSON.parse(win.localStorage.getItem(BSS_KEY)).today.log.length, 1, 'the day in progress is saved');
});

test('Bake Sale Stand: a wrong answer gets Biscuit’s hint, then a second-try tip', { skip }, async (t) => {
  const win = openStand(t);
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await jobReady(win);
  const p = win.__p;
  answer(win, false);
  const fb = doc.querySelector('#fb');
  assert.match(fb.className, /oops/);
  assert.ok(fb.textContent.includes(stripTags(p.hint).slice(0, 40)), `the hint is not shown: ${fb.textContent}`);
  assert.ok(doc.querySelector('#worked').hidden, 'one miss does not give the answer away');
  assert.equal(tipsShown(doc), '$0.00');
  answer(win, true);
  assert.match(fb.className, /good/);
  assert.equal(tipsShown(doc), '$0.45');
});

test('Bake Sale Stand: two wrong answers show the worked answer, focus its heading, and a held Enter can’t skip it', { skip }, async (t) => {
  const win = openStand(t);
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await jobReady(win);
  answer(win, false);
  answer(win, false);
  const worked = doc.querySelector('#worked');
  assert.ok(!worked.hidden, 'no worked answer');
  assert.match(worked.textContent, /Line up the decimal points/, 'the column work for a sum');
  assert.equal(doc.activeElement, doc.querySelector('#workedTitle'));
  assert.equal(tipsShown(doc), '$0.20', 'a little tip even when the answer was shown');
  assert.ok(key(win, doc.activeElement, 'Enter', { repeat: true }).defaultPrevented, 'held Enter on the heading');
  const go = await until(() => { const b = doc.querySelector('#nextBtn'); return b && !b.disabled && b; });
  assert.ok(key(win, go, 'Enter', { repeat: true }).defaultPrevented, 'held Enter on Next');
  assert.equal(key(win, go, 'Enter').defaultPrevented, false, 'a fresh Enter presses Next');
  assert.deepEqual(JSON.parse(win.localStorage.getItem(BSS_KEY)).missed, ['ringUp'], 'the missed job comes back tomorrow');
});

test('Bake Sale Stand: Space never scrolls the page during a day, but still presses buttons', { skip }, async (t) => {
  const win = openStand(t);
  const doc = win.document;
  assert.equal(key(win, doc.body, ' ').defaultPrevented, false, 'before the day, Space is the browser’s');
  click(win, doc.querySelector('#openBtn'));
  await jobReady(win);
  assert.ok(key(win, doc.body, ' ').defaultPrevented, 'on the page');
  assert.ok(key(win, doc.querySelector('#jobTitle'), ' ').defaultPrevented, 'on the question');
  assert.equal(key(win, doc.querySelector('#answer button'), ' ').defaultPrevented, false, 'on a button');
  assert.ok(key(win, doc.querySelector('#answer button'), ' ', { repeat: true }).defaultPrevented, 'a held Space on a button');
});

test('Bake Sale Stand: eight customers end in a receipt, and "every one first try" only when it is true', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave() });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  const kinds = new Set();
  for (let i = 0; i < 8; i++) {
    assert.ok(await jobReady(win), `customer ${i + 1} never came`);
    kinds.add(win.__p.kind);
    answer(win, true);
    assert.match(doc.querySelector('#fb').className, /good/, `customer ${i + 1} (${win.__p.job}) was not marked right`);
    await nextCustomer(win);
  }
  const rc = await until(() => doc.querySelector('#receipt'));
  assert.ok(rc, 'no receipt');
  assert.equal(rc.querySelectorAll('tbody tr').length, 8);
  assert.match(rc.textContent, /every one first try/i);
  assert.equal(tipsShown(doc), '$7.80', '8 first tries and the thank-you bonus');
  const saved = JSON.parse(win.localStorage.getItem(BSS_KEY));
  assert.equal(saved.days, 2);
  assert.equal(saved.today, null);
  assert.equal(saved.receipts.length, 1);
  assert.ok(kinds.size >= 3, `a day mixes the jobs: ${[...kinds]}`);

  // A day with one second try says nothing of the sort.
  const plan = Array.from({ length: 8 }, () => ({ job: 'stockShelf', why: 'base' }));
  const log = Array.from({ length: 7 }, (x, i) => ({ job: 'stockShelf', how: i === 3 ? 'second' : 'first', who: 'Pip' }));
  const win2 = openStand(t, { save: bssSave({ today: { plan, log, tips: 640, sold: 0 } }) });
  const doc2 = win2.document;
  assert.match(doc2.querySelector('#openBtn').textContent, /customer 8 of 8/, 'a reload picks up at the next customer');
  click(win2, doc2.querySelector('#openBtn'));
  await jobReady(win2);
  answer(win2, true);
  await nextCustomer(win2);
  const rc2 = await until(() => doc2.querySelector('#receipt'));
  assert.doesNotMatch(rc2.textContent, /every one first try/i);
  assert.match(rc2.textContent, /second try/i);
});

test('Bake Sale Stand: buying and wearing changes Biscuit and the stall, and survives a reload', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave({ tips: 1000 }) });
  const doc = win.document;
  click(win, doc.querySelector('#shopBtn'));
  assert.ok(doc.querySelector('#shop'), 'no shop');
  click(win, doc.querySelector('.item[data-id="beret"] .buy'));
  assert.match(doc.querySelector('#tape').textContent, /\$10\.00\s*−\s*\$2\.35\s*=\s*\$7\.65/, 'the register tape');
  assert.ok(doc.querySelector('#stallArt [data-worn="beret"]'), 'Biscuit puts the beret on');
  assert.ok(!doc.querySelector('#stallArt [data-worn="chef-hat"]'), 'one hat at a time');
  click(win, doc.querySelector('.item[data-id="glitter-sign"] .buy'));
  assert.match(doc.querySelector('#tape').textContent, /\$7\.65\s*−\s*\$7\.25\s*=\s*\$0\.40/);
  assert.ok(doc.querySelector('#stallArt [data-part="glitter-sign"]'), 'the sign is up');
  click(win, doc.querySelector('.item[data-id="hearts"] .buy'));
  assert.match(doc.querySelector('#tape').textContent, /\$2\.40 more/, 'too little: how much more she needs');
  assert.ok(doc.querySelector('.item[data-id="hearts"] .buy'), 'the hearts were not bought');
  assert.equal(tipsShown(doc), '$0.40');
  const saved = win.localStorage.getItem(BSS_KEY);

  const win2 = openStand(t, { save: saved });
  const doc2 = win2.document;
  assert.ok(doc2.querySelector('#stallArt [data-part="glitter-sign"]'), 'the sign is gone after a reload');
  assert.ok(doc2.querySelector('#stallArt [data-worn="beret"]'), 'the beret is gone after a reload');
  assert.equal(tipsShown(doc2), '$0.40');
  click(win2, doc2.querySelector('#shopBtn'));
  const wear = doc2.querySelector('.item[data-id="glitter-sign"] .wear');
  assert.equal(wear.getAttribute('aria-pressed'), 'true');
  click(win2, wear);
  assert.ok(!doc2.querySelector('#stallArt [data-part="glitter-sign"]'), 'taking the sign down');
});

test('Bake Sale Stand: a broken save still opens the stall', { skip }, async (t) => {
  for (const raw of ['garbage', '{"v":1,"today":{"plan":"x"},"tips":"lots","worn":{"hat":"nope"}}']) {
    const win = openStand(t, { save: raw });
    const doc = win.document;
    assert.equal(tipsShown(doc), '$0.00', raw);
    click(win, doc.querySelector('#openBtn'));
    assert.ok(await jobReady(win), `no customer with save ${raw}`);
  }
});

test('Bake Sale Stand: Start over asks first', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave({ tips: 500 }) });
  const doc = win.document;
  click(win, doc.querySelector('#overBtn'));
  assert.equal(JSON.parse(win.localStorage.getItem(BSS_KEY)).tips, 500, 'one tap clears nothing');
  assert.equal(doc.activeElement, doc.querySelector('#overNo'), 'the safe answer has focus');
  click(win, doc.querySelector('#overNo'));
  assert.equal(tipsShown(doc), '$5.00');
  click(win, doc.querySelector('#overBtn'));
  click(win, doc.querySelector('#overYes'));
  assert.equal(tipsShown(doc), '$0.00');
  assert.equal(JSON.parse(win.localStorage.getItem(BSS_KEY)).tips, 0);
});

test('Bake Sale page: one link to the stand, under the quiz start', { skip }, () => {
  const html = fs.readFileSync(path.join(import.meta.dirname, '..', 'games/math/decimal-bake-sale.html'), 'utf8');
  assert.equal((html.match(/href="\.\/bake-sale-stand"/g) || []).length, 1);
  assert.ok(html.indexOf('href="./bake-sale-stand"') > html.indexOf('class="start-quiz"'));
});

test('Bake Sale Stand: nothing plays before the first tap, and one line ends (then a quiet beat) before the next', { skip }, async (t) => {
  // A stand-in for Web Audio that records what starts (by file name, without
  // the build's hash). A line ends only when the test says so.
  const log = [], live = new Map();
  const win = openStand(t, { save: bssSave({ muted: false }), setup(w) {
    w.__testOpts.timeScale = 0.5;
    w.fetch = (url) => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({ name: String(url).split('/').pop().replace(/(-[\w-]{8})?\.mp3$/, '') }) });
    w.AudioContext = class {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; w.__ac = this; }
      resume() { return Promise.resolve(); }
      suspend() { return Promise.resolve(); }
      decodeAudioData(b, res) { res(b); return Promise.resolve(b); }
      createGain() { return { gain: { value: 1 }, connect: (d) => d }; }
      createBufferSource() {
        const src = { buffer: null, onended: null, connect: (d) => d,
          start() { log.push(src.buffer.name); live.set(src.buffer.name, src); },
          stop() { log.push('cut ' + src.buffer.name); } };
        return src;
      }
    };
  } });
  const doc = win.document;
  const lines = () => log.filter((n) => /^[bd]_/.test(n));
  await wait(300);
  assert.equal(win.__ac, undefined, 'no sound before the first tap');
  const open = doc.querySelector('#openBtn');
  open.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true }));
  open.dispatchEvent(new win.PointerEvent('pointerup', { bubbles: true }));
  click(win, open);
  assert.ok(await until(() => lines().includes('b_open'), 2000), `Biscuit's opening line never played: ${log}`);
  assert.ok(await jobReady(win));
  answer(win, false);                                   // Biscuit's hint, while he's still talking
  await wait(600);
  assert.deepEqual(lines(), ['b_open'], `a line talked over another: ${log}`);
  const ended = Date.now();
  live.get('b_open').onended();
  assert.ok(await until(() => lines().length === 2, 2000), 'the hint line never played');
  assert.ok(Date.now() - ended >= 0.5 * 350 - 20, 'no quiet beat between the lines');
  assert.match(lines()[1], /^b_try\d$/);
  assert.ok(!log.some((n) => n.startsWith('cut ')), `a line was cut off: ${log}`);
});

test('Bake Sale Stand: on a phone, the next customer’s order is brought back into view', { skip }, async (t) => {
  // Played in the preview at 375 x 812: after "Next customer" the page stayed
  // scrolled down at the old Next button, and the new order and question were
  // above the screen. Here the counter's top is 400px above the screen.
  let shown = 0;
  const win = openStand(t, { save: bssSave(), setup(w) {
    const orig = w.Element.prototype.getBoundingClientRect;
    w.Element.prototype.getBoundingClientRect = function () {
      if (this.id === 'counter') return { top: -400, bottom: 900, left: 0, right: 375, width: 375, height: 1300, x: 0, y: -400 };
      return orig.call(this);
    };
  } });
  const doc = win.document;
  doc.querySelector('#counter').scrollIntoView = () => { shown++; };
  click(win, doc.querySelector('#openBtn'));
  await jobReady(win);
  answer(win, true);
  const before = shown;
  await nextCustomer(win);
  assert.ok(await jobReady(win));
  assert.ok(shown > before, 'the counter was not scrolled back into view');
});

/* Found in the final review. A day in progress that starts on a given job. */
const dayOf = (first, log = [], more = {}) => ({ plan: [first, 'ringUp', 'checkTape', 'countPayment', 'biggerOrder', 'stockShelf', 'fillTrays', 'makeChange'].map((job) => ({ job, why: 'base' })), log, tips: 0, sold: 0, ...more });

test('Bake Sale Stand: pressing Check again on the same wrong answer doesn’t use up the second try', { skip }, async (t) => {
  for (const first of ['ringUp', 'makeChange']) {
    const win = openStand(t, { save: bssSave({ today: dayOf(first) }) });
    const doc = win.document;
    click(win, doc.querySelector('#openBtn'));
    await jobReady(win);
    answer(win, false);
    assert.match(doc.querySelector('#fb').className, /oops/, first);
    if (first === 'ringUp') key(win, doc.body, 'Enter'); else click(win, doc.querySelector('#checkBtn'));
    assert.ok(doc.querySelector('#worked').hidden, `${first}: the same answer again showed the worked answer`);
    assert.equal(tipsShown(doc), '$0.00', first);
    assert.match(doc.querySelector('#answer').closest('article').textContent, /Change your answer/, `${first}: no nudge to change it`);
    if (first === 'makeChange') click(win, doc.querySelector('#emptyBtn'));
    answer(win, true);
    assert.equal(tipsShown(doc), '$0.45', `${first}: the real second try counts`);
  }
});

test('Bake Sale Stand: Biscuit’s hint stays up while she works on her second try', { skip }, async (t) => {
  for (const first of ['makeChange', 'ringUp', 'checkTape', 'stockShelf']) {
    const win = openStand(t, { save: bssSave({ today: dayOf(first) }) });
    const doc = win.document;
    click(win, doc.querySelector('#openBtn'));
    await jobReady(win);
    const p = win.__p;
    answer(win, false);
    const hint = stripTags(p.hint).slice(0, 40);
    const page = () => doc.querySelector('#counter').textContent;
    assert.ok(page().includes(hint), `${first}: no hint`);
    if (first === 'makeChange') click(win, doc.querySelector('#answer .piece'));
    else if (first === 'ringUp') key(win, doc.body, '1');
    else if (first === 'checkTape') click(win, doc.querySelector('#answer .opt .pick'));
    else click(win, doc.querySelector('#slots .placed'));            // her cards stay on the shelf: she takes one back
    assert.ok(page().includes(hint), `${first}: the hint went away at the first tap`);
    if (first === 'checkTape' || first === 'stockShelf') {   // one pick of two, one card of four: a “pick first” note, not a try
      click(win, doc.querySelector('#checkBtn'));
      assert.match(doc.querySelector('#note').textContent, /first|before/, `${first}: no “pick first” note`);
      assert.ok(page().includes(hint), `${first}: the hint went away for a “pick first” note`);
    }
  }
});

test('Bake Sale Stand: the change hand lists its coins but never adds them up', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave({ today: dayOf('makeChange') }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await jobReady(win);
  for (const k of ['d', 'd', 'p']) click(win, doc.querySelector(`#answer .piece[data-k="${k}"]`));
  const drawer = doc.querySelector('.drawer');
  assert.ok(!doc.querySelector('#handSum'), 'a running total');
  assert.doesNotMatch(drawer.textContent, /\$0\.21|21¢/, 'the hand shows its total');
  assert.match(drawer.textContent, /2 dimes/, 'the hand says what is in it');
});

test('Bake Sale Stand: Enter on a focused register key rings it up, and doesn’t type the key again', { skip }, async (t) => {
  const win = openStand(t);
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await jobReady(win);
  const p = win.__p;
  let last;
  for (const ch of String(p.answer / 100)) { last = doc.querySelector(`#answer .key[data-k="${ch}"]`); click(win, last); }
  last.focus();
  assert.ok(key(win, last, 'Enter').defaultPrevented, 'Enter would press the key');
  assert.equal(tipsShown(doc), '$0.85', 'Enter rang it up');
});

test('Bake Sale Stand: after the last customer, a reload offers to close up, not customer 9 of 8', { skip }, async (t) => {
  const log = Array.from({ length: 8 }, () => ({ job: 'ringUp', how: 'first', who: 'Fig' }));
  const win = openStand(t, { save: bssSave({ today: dayOf('ringUp', log) }) });
  const doc = win.document;
  const open = doc.querySelector('#openBtn');
  assert.doesNotMatch(open.textContent, /9 of 8/);
  assert.match(open.textContent, /Close up day 2/);
  click(win, open);
  assert.ok(await until(() => doc.querySelector('#receipt')), 'no receipt');
});

test('Bake Sale Stand: a broken receipt in the save doesn’t break Past days', { skip }, async (t) => {
  const win = openStand(t, { save: JSON.stringify({ ...bssSave(), receipts: [null, { day: 1, rows: [null, { job: 'ringUp', how: 'first', who: 'Fig' }] }] }) });
  const doc = win.document;
  click(win, doc.querySelector('#pastBtn'));
  assert.ok(doc.querySelector('#pastTitle'), 'Past days did not open');
});

test('Bake Sale Stand: a held Enter in the shop doesn’t flip an item on and off', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave({ tips: 1000 }) });
  const doc = win.document;
  click(win, doc.querySelector('#shopBtn'));
  click(win, doc.querySelector('.item[data-id="beret"] .buy'));
  const wear = doc.querySelector('.item[data-id="beret"] .wear');
  assert.ok(key(win, wear, 'Enter', { repeat: true }).defaultPrevented, 'a held Enter');
  assert.ok(key(win, wear, ' ', { repeat: true }).defaultPrevented, 'a held Space');
});

/* Found in the review of the first build. */

test('Bake Sale Stand: the same amount typed another way is not her second try', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave({ today: dayOf('ringUp') }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await jobReady(win);
  const p = win.__p;
  const wrong = p.answer - (p.answer % 10) + 20;            // ends in a zero: 3.8 and 3.80 are one amount
  typeOn(win, String(wrong / 100));
  key(win, doc.body, 'Enter');
  assert.match(doc.querySelector('#fb').className, /oops/);
  typeOn(win, (wrong / 100).toFixed(2));
  key(win, doc.body, 'Enter');
  assert.ok(doc.querySelector('#worked').hidden, 'the same amount, typed with its zero, showed the worked answer');
  assert.match(doc.querySelector('#note').textContent, /same amount/);
  assert.equal(tipsShown(doc), '$0.00');
  // After the nudge the next digits start a new amount: no leftover digits in front of them.
  answer(win, true);
  assert.equal(tipsShown(doc), '$0.45', 'the real second try counts');
});

test('Bake Sale Stand: after a miss her picks, her cards and her hand stay where she left them', { skip }, async (t) => {
  const swap = { f: ['b', 'b', 'b', 'b', 'b'], b: ['q', 'q', 'q', 'q'], q: ['d', 'd', 'n'], d: ['n', 'n'], n: ['p', 'p', 'p', 'p', 'p'] };
  for (const first of ['checkTape', 'stockShelf', 'makeChange']) {
    const win = openStand(t, { save: bssSave({ today: dayOf(first) }) });
    const doc = win.document;
    click(win, doc.querySelector('#openBtn'));
    await jobReady(win);
    const p = win.__p;
    answer(win, false);
    assert.match(doc.querySelector('#fb').className, /oops/, first);
    if (first === 'checkTape') assert.equal(doc.querySelectorAll('#answer .opt.on').length, 2, 'her two picks are still picked');
    if (first === 'stockShelf') {
      assert.equal(doc.querySelectorAll('#slots .placed').length, p.items.length, 'her cards are still on the shelf');
      // A card on the shelf can't be put there twice.
      click(win, doc.querySelector('#pool .card-chip'));
      assert.equal(doc.querySelectorAll('#slots .placed').length, p.items.length);
    }
    if (first === 'makeChange') assert.ok(doc.querySelectorAll('#hand .inhand').length > 0, 'her hand was emptied');
    // Checked again just as it is: a nudge, not her second try.
    click(win, doc.querySelector('#checkBtn'));
    assert.match(doc.querySelector('#note').textContent, /same (answer|amount)/, first);
    assert.ok(doc.querySelector('#worked').hidden, first);
    if (first === 'makeChange') {
      // Other coins worth the same are the same amount.
      const hand = piecesFor(p.answer + 1), k = hand.findIndex((x) => swap[x]);
      hand.splice(k, 1, ...swap[hand[k]]);
      click(win, doc.querySelector('#emptyBtn'));
      for (const x of hand) click(win, doc.querySelector(`#answer .piece[data-k="${x}"]`));
      click(win, doc.querySelector('#checkBtn'));
      assert.match(doc.querySelector('#note').textContent, /same amount/, 'different coins, same amount');
      assert.ok(doc.querySelector('#worked').hidden);
    }
    answer(win, true);
    assert.equal(tipsShown(doc), '$0.45', `${first}: the second try`);
  }
});

test('Bake Sale Stand: a reload mid-job brings back the same customer, the same numbers and the same try', { skip }, async (t) => {
  const who = (doc) => doc.querySelector('.bubble b').textContent;
  const w1 = openStand(t, { save: bssSave({ today: dayOf('ringUp', [], { seed: 20261214 }) }) });
  click(w1, w1.document.querySelector('#openBtn'));
  await jobReady(w1);
  const p1 = w1.__p, name = who(w1.document);

  // Reloaded before she answers: no new numbers to shop for.
  const w2 = openStand(t, { save: w1.localStorage.getItem(BSS_KEY) });
  click(w2, w2.document.querySelector('#openBtn'));
  await jobReady(w2);
  assert.equal(w2.__p.answer, p1.answer);
  assert.equal(JSON.stringify(w2.__p.lines), JSON.stringify(p1.lines), 'the same order');
  assert.equal(who(w2.document), name);
  answer(w2, false);
  const saved = w2.localStorage.getItem(BSS_KEY);
  assert.equal(JSON.parse(saved).today.cur.tries, 1, 'the miss is in the save');

  // Reloaded after a miss: the second try, with the hint, not a fresh first try.
  const w3 = openStand(t, { save: saved });
  const doc = w3.document;
  click(w3, doc.querySelector('#openBtn'));
  await jobReady(w3);
  assert.equal(w3.__p.answer, p1.answer);
  assert.equal(who(doc), name);
  assert.match(doc.querySelector('#fb').className, /oops/);
  assert.ok(doc.querySelector('#fb').textContent.includes(stripTags(p1.hint).slice(0, 40)), 'the hint is back up');
  typeOn(w3, String((p1.answer + 1) / 100));                 // the amount she missed with, before the reload
  key(w3, doc.body, 'Enter');
  assert.match(doc.querySelector('#note').textContent, /same amount/);
  assert.ok(doc.querySelector('#worked').hidden);
  typeOn(w3, String((p1.answer + 2) / 100));
  key(w3, doc.body, 'Enter');
  assert.ok(!doc.querySelector('#worked').hidden, 'a second wrong answer after the reload was a new first try');
  assert.equal(tipsShown(doc), '$0.20');
  assert.equal(JSON.parse(w3.localStorage.getItem(BSS_KEY)).today.cur, undefined, 'the try is cleared with the job');
});

test('Bake Sale Stand: a day saved before days had a seed gets one, and a crossed-out choice stays crossed out after a reload', { skip }, async (t) => {
  const w0 = openStand(t, { save: bssSave({ today: dayOf('ringUp') }) });
  click(w0, w0.document.querySelector('#openBtn'));
  await jobReady(w0);
  assert.ok(Number.isInteger(JSON.parse(w0.localStorage.getItem(BSS_KEY)).today.seed));

  let found = false;
  for (let seed = 1; seed <= 40 && !found; seed++) {
    const w1 = openStand(t, { save: bssSave({ today: dayOf('countPayment', [], { seed }) }) });
    click(w1, w1.document.querySelector('#openBtn'));
    await jobReady(w1);
    if (w1.__p.kind !== 'mc') continue;
    found = true;
    answer(w1, false);
    const crossed = [...w1.document.querySelectorAll('#answer .opt')].findIndex((o) => o.querySelector('.pick').disabled);
    assert.ok(crossed >= 0 && crossed !== w1.__p.answer);
    const w2 = openStand(t, { save: w1.localStorage.getItem(BSS_KEY) });
    click(w2, w2.document.querySelector('#openBtn'));
    await jobReady(w2);
    const opts = [...w2.document.querySelectorAll('#answer .opt')];
    assert.deepEqual(opts.map((o) => o.querySelector('.pick').disabled), opts.map((_, i) => i === crossed), 'the choice she missed with is still crossed out');
    answer(w2, true);
    assert.equal(tipsShown(w2.document), '$0.45');
  }
  assert.ok(found, 'no tap-one job turned up');
});

test('Bake Sale Stand: one menu a day, a name is always the same animal, and the jar is full on the receipt', { skip }, async (t) => {
  const animal = new Map();
  let twice = 0;
  for (const seed of [7, 8, 9]) {
    const today = { plan: Array.from({ length: 8 }, () => ({ job: 'ringUp', why: 'base' })), log: [], tips: 0, sold: 0, seed };
    const win = openStand(t, { save: bssSave({ days: 3, today }) });
    const doc = win.document;
    assert.equal(doc.querySelector('main').dataset.mode, 'start');
    click(win, doc.querySelector('#openBtn'));
    const price = new Map();
    for (let i = 0; i < 8; i++) {
      assert.ok(await jobReady(win), `no customer ${i + 1}`);
      assert.equal(doc.querySelector('main').dataset.mode, 'day');
      for (const l of win.__p.lines) {
        if (price.has(l.id)) assert.equal(l.price, price.get(l.id), `the ${l.one} changed price during the day`);
        price.set(l.id, l.price);
      }
      const name = doc.querySelector('.bubble b').textContent, art = doc.querySelector('.bubble svg').outerHTML;
      if (animal.has(name)) { twice++; assert.equal(art, animal.get(name), `${name} came back as a different animal`); }
      animal.set(name, art);
      answer(win, true);
      await nextCustomer(win);
    }
    assert.ok(await until(() => doc.querySelector('#receipt')), 'no receipt');
    assert.equal(doc.querySelector('main').dataset.mode, 'receipt');
    assert.equal(doc.querySelector('#jar').getAttribute('aria-valuenow'), '8', 'the jar emptied on the receipt');
    assert.ok(await until(() => /closed/.test(doc.querySelector('#say').textContent)), 'the last customer is still announced as at the counter');
  }
  assert.ok(twice > 0, 'no name came back on another day');
});

test('Bake Sale Stand: the change hand holds 30 pieces, and says so when it is full', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave({ today: dayOf('makeChange') }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await jobReady(win);
  for (let i = 0; i < 40; i++) click(win, doc.querySelector('#answer .piece[data-k="p"]'));
  assert.equal(doc.querySelectorAll('#hand .inhand').length, 30);
  assert.match(doc.querySelector('#note').textContent, /full/);
});

test('Bake Sale Stand: the stall, the jar and the caption sit in one panel, feedback is announced, and Buy says what it buys', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave({ tips: 100, today: dayOf('ringUp') }) });
  const doc = win.document;
  const side = doc.querySelector('#stallSide');
  for (const id of ['stallArt', 'jar', 'pupSay']) assert.ok(side.querySelector(`#${id}`), `#${id} is not in the stall panel`);
  click(win, doc.querySelector('#openBtn'));
  await jobReady(win);
  assert.equal(doc.querySelector('#fb').getAttribute('aria-live'), 'polite');
  // The shop: every Buy button names its item and its price for a screen reader.
  const w2 = openStand(t, { save: bssSave({ tips: 100 }) });
  click(w2, w2.document.querySelector('#shopBtn'));
  assert.equal(w2.document.querySelector('main').dataset.mode, 'shop');
  const buys = [...w2.document.querySelectorAll('#shop .buy')];
  assert.ok(buys.length >= 8);
  for (const b of buys) {
    const name = b.closest('.item').querySelector('.iname').textContent;
    assert.ok(b.getAttribute('aria-label').includes(name) && /\$\d+\.\d\d/.test(b.getAttribute('aria-label')), b.getAttribute('aria-label'));
  }
});

/* PR 2: gift days. opts.rollGift forces (or rules out) a mystery customer. */
const giftDay = (gift) => (w) => { w.__testOpts.rollGift = () => gift; };
async function serve(win, n, how = () => true) {
  for (let k = 0; k < n; k++) {
    assert.ok(await jobReady(win), `no customer ${k + 1}`);
    const right = how(k);
    answer(win, right);
    if (!right) answer(win, false);
    if (k < n - 1) await nextCustomer(win);
  }
}

test('Bake Sale Stand: a mystery customer leaves a gift box she opens and wears', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave({ days: 2 }), setup: giftDay({ at: 2, id: 'crown' }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await serve(win, 2, (k) => k !== 0);                 // the first customer's answer is shown: a comeback may land on the gift slot
  assert.ok(!doc.querySelector('#openGift'), 'no box before the mystery customer');
  await nextCustomer(win);
  await serve(win, 1);
  const open = doc.querySelector('#openGift');
  assert.ok(open, 'no gift box after the mystery customer');
  const go = await until(() => { const b = doc.querySelector('#nextBtn'); return b && !b.disabled && b; });
  assert.equal(doc.activeElement, go, 'Next keeps the focus; the box waits for its own button');
  assert.ok(key(win, go, 'Enter', { repeat: true }).defaultPrevented, 'a held Enter on Next');
  assert.ok(doc.querySelector('#openGift'), 'a held Enter neither opens nor skips the box');
  assert.match(doc.querySelector('#giftBox').textContent, /closing time/, 'the box says it will wait');
  click(win, open);
  assert.deepEqual(JSON.parse(win.localStorage.getItem(BSS_KEY)).owned, ['crown']);
  assert.match(doc.querySelector('#giftBox').textContent, /Golden crown/);
  assert.ok(!doc.querySelector('#openGift'), 'opened once');
  click(win, doc.querySelector('#wearGift'));
  assert.ok(doc.querySelector('#stallArt [data-worn="crown"]'), 'Biscuit wears the crown');
  await nextCustomer(win);
  await serve(win, 5);
  await nextCustomer(win);
  const rc = await until(() => doc.querySelector('#receipt'));
  assert.match(rc.textContent, /🎁 A mystery customer left a gift box: Golden crown/);
  const saved = JSON.parse(win.localStorage.getItem(BSS_KEY));
  assert.equal(saved.lastGiftDay, 3);
  assert.deepEqual(saved.owned, ['crown'], 'one crown');
});

test('Bake Sale Stand: an unopened gift box survives a reload, and an opened one isn’t given twice', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave(), setup: giftDay({ at: 1, id: 'medal' }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await serve(win, 1);
  await nextCustomer(win);
  await serve(win, 1);
  assert.ok(doc.querySelector('#openGift'));
  const before = win.localStorage.getItem(BSS_KEY);
  assert.deepEqual(JSON.parse(before).owned, [], 'not hers until she opens it');

  const win2 = openStand(t, { save: before, setup: giftDay(null) });
  const doc2 = win2.document;
  const open2 = doc2.querySelector('#openGift');
  assert.ok(open2, 'the start screen offers the box after a reload');
  click(win2, open2);
  assert.deepEqual(JSON.parse(win2.localStorage.getItem(BSS_KEY)).owned, ['medal']);

  const win3 = openStand(t, { save: win2.localStorage.getItem(BSS_KEY), setup: giftDay(null) });
  assert.ok(!win3.document.querySelector('#openGift'), 'opened: no second box');
  click(win3, win3.document.querySelector('#openBtn'));
  await serve(win3, 6);
  await nextCustomer(win3);
  await until(() => win3.document.querySelector('#receipt'));
  assert.deepEqual(JSON.parse(win3.localStorage.getItem(BSS_KEY)).owned, ['medal'], 'still one medal');
});

test('Bake Sale Stand: a gift box left closed opens itself when the day closes', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave(), setup: giftDay({ at: 6, id: 'balloons' }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await serve(win, 8);
  await nextCustomer(win);
  const rc = await until(() => doc.querySelector('#receipt'));
  assert.match(rc.textContent, /Balloon garland/);
  assert.deepEqual(JSON.parse(win.localStorage.getItem(BSS_KEY)).owned, ['balloons']);
  const box = doc.querySelector('#giftBox');
  assert.ok(box, 'closing time opens the box for her to see, not just a line on the receipt');
  assert.match(box.textContent, /Balloon garland/);
  click(win, doc.querySelector('#wearGift'));
  assert.ok(doc.querySelector('#stallArt [data-part="balloons"]'), 'she can hang it up from the reveal');
});

test('Bake Sale Stand: no gift day, no gift box all day', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave(), setup: giftDay(null) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  for (let k = 0; k < 8; k++) {
    await serve(win, 1);
    assert.ok(!doc.querySelector('#openGift'), `a box at customer ${k + 1}`);
    await nextCustomer(win);
  }
  const rc = await until(() => doc.querySelector('#receipt'));
  assert.doesNotMatch(rc.textContent, /gift box/);
});

test('Bake Sale Stand: the shop has 8 + 8 to buy and a Gifts shelf that sells nothing', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave({ tips: 2000, owned: ['sparkle-cloth'] }) });
  const doc = win.document;
  click(win, doc.querySelector('#shopBtn'));
  assert.equal(doc.querySelectorAll('#shop .buy').length, 16);
  const gifts = [...doc.querySelectorAll('#shop .item.gift')];
  assert.equal(gifts.length, 4);
  assert.ok(gifts.every((g) => !g.querySelector('.buy')), 'a gift has no Buy button');
  const found = doc.querySelector('.item.gift[data-id="sparkle-cloth"]');
  assert.match(found.textContent, /Sparkle tablecloth/);
  click(win, found.querySelector('.wear'));
  assert.ok(doc.querySelector('#stallArt [data-part="sparkle-cloth"]'), 'the found gift hangs up');
  const hidden = doc.querySelector('.item.gift[data-id="crown"]');
  assert.doesNotMatch(hidden.textContent, /crown/i, 'a gift not found yet stays a mystery');
  assert.ok(!hidden.querySelector('button'), 'nothing to press on a mystery');
  click(win, doc.querySelector('.item[data-id="gingham-cloth"] .buy'));
  assert.ok(doc.querySelector('#stallArt [data-part="gingham-cloth"]'), 'one tablecloth at a time');
  assert.ok(!doc.querySelector('#stallArt [data-part="sparkle-cloth"]'));
});

test('Bake Sale Stand: opening the gift box at once keeps the focus on “Put it on”', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave(), setup: giftDay({ at: 1, id: 'crown' }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await serve(win, 1);
  await nextCustomer(win);
  assert.ok(await jobReady(win));
  answer(win, true);
  click(win, doc.querySelector('#openGift'));           // before the tip has dropped into the jar
  await until(() => { const b = doc.querySelector('#nextBtn'); return b && !b.disabled; });
  assert.equal(doc.activeElement, doc.querySelector('#wearGift'), 'the cheer timer took the focus to Next');
});

test('Bake Sale Stand: the gift box still comes when the gift customer is a comeback', { skip }, async (t) => {
  const today = dayOf('ringUp', [{ job: 'ringUp', how: 'shown', who: 'Fig' }, { job: 'checkTape', how: 'first', who: 'Tofu' }]);
  today.plan[2] = { job: 'ringUp', why: 'comeback' };
  today.gift = { at: 2, id: 'medal', opened: false };
  const win = openStand(t, { save: bssSave({ today }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  assert.ok(await jobReady(win));
  assert.ok(doc.querySelector('.again'), 'the comeback line');
  answer(win, true);
  assert.ok(doc.querySelector('#openGift'), 'no box on a comeback slot');
  await nextCustomer(win);
  await serve(win, 5);
  await nextCustomer(win);
  assert.ok(await until(() => doc.querySelector('#receipt')), 'the day still ends');
});

test('Bake Sale Stand: after “Put it on” the focus moves on, and Biscuit’s pictures wear it', { skip }, async (t) => {
  // In a job: the focus goes to Next, not left on the button that just turned off.
  const win = openStand(t, { save: bssSave(), setup: giftDay({ at: 1, id: 'crown' }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await serve(win, 1);
  await nextCustomer(win);
  await serve(win, 1);
  await until(() => { const b = doc.querySelector('#nextBtn'); return b && !b.disabled; });
  click(win, doc.querySelector('#openGift'));
  click(win, doc.querySelector('#wearGift'));
  assert.equal(doc.activeElement, doc.querySelector('#nextBtn'), 'the focus stayed on the turned-off button');
  assert.ok(doc.querySelector('#fb .biscuit-svg [data-worn="crown"]'), 'the Biscuit in the feedback row still wears the old hat');

  // On the start screen: the focus goes to the stall door's main button, and the portrait changes too.
  const today = dayOf('ringUp', [{ job: 'ringUp', how: 'first', who: 'Fig' }, { job: 'ringUp', how: 'first', who: 'Tofu' }]);
  today.gift = { at: 1, id: 'medal', opened: false };
  const w2 = openStand(t, { save: bssSave({ today }) });
  const d2 = w2.document;
  click(w2, d2.querySelector('#openGift'));
  click(w2, d2.querySelector('#wearGift'));
  assert.equal(d2.activeElement, d2.querySelector('#openBtn'));
  assert.ok(d2.querySelector('#startBox .biscuit-svg [data-worn="medal"]'), 'the start screen’s Biscuit still wears the old outfit');
});

test('Bake Sale Stand: a screen reader hears about the gift box and what was in it', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave(), setup: giftDay({ at: 1, id: 'crown' }) });
  const doc = win.document, said = () => doc.querySelector('#say').textContent;
  click(win, doc.querySelector('#openBtn'));
  await serve(win, 1);
  await nextCustomer(win);
  await serve(win, 1);
  assert.ok(await until(() => /gift box/i.test(said())), `the box appeared silently: “${said()}”`);
  click(win, doc.querySelector('#openGift'));
  assert.ok(await until(() => /Golden crown/.test(said())), `what was in the box is not announced: “${said()}”`);

  // A gift not found yet reads as a mystery gift, not as “question mark”.
  const w2 = openStand(t, { save: bssSave() });
  click(w2, w2.document.querySelector('#shopBtn'));
  const card = w2.document.querySelector('.item.gift.mystery');
  assert.equal(card.querySelector('.iname').getAttribute('aria-hidden'), 'true', 'the “?” is read out');
  assert.match(card.textContent, /mystery gift/i);
});

test('Bake Sale Stand: “Put it on” before Next wakes up still hands the focus to Next, even after a shown answer', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave(), setup: giftDay({ at: 1, id: 'crown' }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await serve(win, 1);
  await nextCustomer(win);
  assert.ok(await jobReady(win));
  answer(win, false); answer(win, false);                // shown: the worked answer takes the focus
  click(win, doc.querySelector('#openGift'));            // both before the tip has dropped into the jar
  click(win, doc.querySelector('#wearGift'));
  const go = await until(() => { const b = doc.querySelector('#nextBtn'); return b && !b.disabled && b; });
  await until(() => doc.activeElement === go, 500);
  assert.equal(doc.activeElement, go, `the focus was left on ${doc.activeElement.id || doc.activeElement.tagName}`);
});

test('Bake Sale Stand: “Hang it up” at closing time hands the focus to the receipt’s main button, not the next day', { skip }, async (t) => {
  const win = openStand(t, { save: bssSave(), setup: giftDay({ at: 6, id: 'balloons' }) });
  const doc = win.document;
  click(win, doc.querySelector('#openBtn'));
  await serve(win, 8);
  await nextCustomer(win);
  await until(() => doc.querySelector('#receipt'));
  click(win, doc.querySelector('#wearGift'));
  assert.equal(doc.activeElement, doc.querySelector('#shopBtn'), `the focus went to ${doc.activeElement.id}`);
});
