// Run with: node --test
//
// Nova's Night Flight (games/science/night-flight.html): fly, land, learn one
// fact, answer one question. Two things here can be wrong without looking
// wrong. The questions it makes up from the sky math (name this moon, what
// comes next, which season is coming) render perfectly with the wrong answer
// marked right. And the logic that picks each landing's fact can quietly stop
// bringing back what she missed. This suite holds both to the study guide and
// to the design (docs/superpowers/specs/2026-12-04-night-flight-design.md).

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PHASES, PHASE_DAY, MONTHS, SEASONS, phaseIndex, seasonOf, describeMoon } from '../assets/js/sky-math.js';
import { journalGraph } from '../assets/js/sky-watch-art.js';
import SKY_WATCH from '../assets/js/sky-watch-content.js';
import TUNING from '../assets/js/night-flight-tuning.js';
import { legPlan, streakMult, stolen } from '../assets/js/night-flight-ramp.js';
import {
  FACTS, TEACH_ORDER, GEN, NEW_QUESTIONS, questionFor, resolveQuestion, pickFact, recordStop, newProgress,
} from '../assets/js/night-flight-content.js';

const ROOT = path.join(import.meta.dirname, '..');

/* A seeded random source, so a failure can be replayed. */
function rng(seed){
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const NEXT_SEASON = { spring: 'summer', summer: 'fall', fall: 'winter', winter: 'spring' };
const seasonName = (id) => SEASONS.find((s) => s.id === id).name;
const strip = (s) => String(s).replace(/<[^>]*>/g, '');

/* The checks every question of every kind must pass. */
function wellFormed(q, where){
  assert.ok(['mc', 'multi', 'sort'].includes(q.type), `${where}: type ${q.type}`);
  assert.ok(q.q && q.hint && q.explain, `${where}: needs a prompt, a hint and an explanation`);
  if (q.type === 'mc' || q.type === 'multi') {
    assert.equal(new Set(q.opts.map(strip)).size, q.opts.length, `${where}: two options read the same: ${q.opts}`);
  }
  if (q.type === 'mc') assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.opts.length, `${where}: answer out of range`);
  if (q.type === 'multi') assert.ok(q.answers.every((a) => a >= 0 && a < q.opts.length) && new Set(q.answers).size === q.answers.length, `${where}: bad answers`);
  if (q.type === 'sort') for (const it of q.items) assert.ok(it.a >= 0 && it.a < (it.labels || q.labels).length, `${where}: sort row points nowhere`);
  // Every Moon is drawn with moonSVG.
  for (const fig of [q.fig, q.scene]) if (fig && /moon/i.test(fig) && /<path/.test(fig)) assert.match(fig, /class="moon"/, `${where}: a moon not drawn by moonSVG`);
}

const DRAWS = 2000;
const draw = (name, opt) => { const r = rng(name.length * 7919 + JSON.stringify(opt || {}).length); return Array.from({ length: DRAWS }, () => GEN[name](r, opt)); };
const answerText = (q) => strip(q.opts[q.answer]);

test('generated: name the phase shown', () => {
  for (const q of draw('namePhase')) {
    wellFormed(q, 'namePhase');
    assert.equal(answerText(q), PHASES[phaseIndex(q.meta.day)].name);
    assert.equal(q.meta.phase, phaseIndex(q.meta.day), 'the drawing shows the phase it asks about');
  }
  for (const q of draw('namePhase', { only: [2, 6] })) assert.ok([2, 6].includes(q.meta.phase));
});

test('generated: what comes next, and what came before', () => {
  for (const q of draw('nextPhase')) {
    wellFormed(q, 'nextPhase');
    assert.equal(answerText(q), PHASES[(q.meta.phase + 1) % 8].name);
  }
  for (const q of draw('prevPhase')) {
    wellFormed(q, 'prevPhase');
    assert.equal(answerText(q), PHASES[(q.meta.phase + 7) % 8].name);
  }
  // The guide's two patterns, at the wrap-around too.
  assert.equal(answerText(GEN.nextPhase(rng(1), { only: [3] })), 'Full Moon');
  assert.equal(answerText(GEN.nextPhase(rng(1), { only: [7] })), 'New Moon');
  assert.equal(answerText(GEN.prevPhase(rng(1), { only: [0] })), 'Waning Crescent');
});

test('generated: waxing or waning, never asked of a new or full moon', () => {
  for (const q of draw('waxWane')) {
    wellFormed(q, 'waxWane');
    assert.ok(![0, 4].includes(q.meta.phase), 'new and full are neither');
    assert.match(answerText(q), PHASES[q.meta.phase].waxing ? /^Waxing/ : /^Waning/);
  }
  for (const q of draw('waxWane', { only: [1, 2, 3] })) assert.match(answerText(q), /^Waxing/);
});

test('generated: which side is lit', () => {
  const side = { 0: /none/i, 1: /right/i, 2: /right/i, 4: /whole/i, 6: /left/i, 7: /left/i };
  for (const q of draw('sideLit')) {
    wellFormed(q, 'sideLit');
    assert.ok(q.meta.phase in side, `no side question for ${PHASES[q.meta.phase].name}: a gibbous is lit on more than one side`);
    assert.match(answerText(q), side[q.meta.phase]);
  }
});

/* The months a season question shows: all in one season, every column going one way, no peak month. */
function trend(q){
  const { months, cols } = q.meta;
  assert.ok(months.length >= 2);
  assert.ok(!months.includes(0) && !months.includes(6), 'January and July break the up-or-down rule');
  assert.equal(new Set(months.map(seasonOf)).size, 1, 'the months are all in one season');
  for (let i = 1; i < months.length; i++) assert.equal(months[i], months[i - 1] + 1, 'months in a row');
  const dirs = cols.map((c) => Math.sign(MONTHS[months[1]][c] - MONTHS[months[0]][c]));
  for (const c of cols) for (let i = 1; i < months.length; i++) {
    const d = Math.sign(MONTHS[months[i]][c] - MONTHS[months[i - 1]][c]);
    assert.ok(d !== 0 && d === dirs[0], `${c} must go one way: ${months.map((m) => MONTHS[m][c])}`);
  }
  return seasonOf(months[0]);
}

test('generated: which season comes next, from a table or a graph', () => {
  for (const q of draw('seasonNext')) {
    wellFormed(q, 'seasonNext');
    assert.match(answerText(q), new RegExp(seasonName(NEXT_SEASON[trend(q)])));
  }
});

test('generated: which season these months are in', () => {
  for (const q of draw('seasonNow')) {
    wellFormed(q, 'seasonNow');
    assert.match(answerText(q), new RegExp(seasonName(trend(q))));
  }
  for (const q of draw('seasonNow', { season: 'fall' })) assert.match(answerText(q), /Fall/);
});

test('generated: longer or shorter days next month', () => {
  for (const q of draw('daysNext')) {
    wellFormed(q, 'daysNext');
    const { months } = q.meta;
    assert.ok(!months.includes(0) && !months.includes(6));
    for (let i = 1; i < months.length; i++) assert.equal(months[i], months[i - 1] + 1);
    const last = months[months.length - 1], next = MONTHS[last + 1].daylight - MONTHS[last].daylight;
    const dir = Math.sign(MONTHS[months[1]].daylight - MONTHS[months[0]].daylight);
    assert.equal(Math.sign(next), dir, 'next month keeps going the same way');
    assert.match(answerText(q), dir > 0 ? /Longer/ : /Shorter/);
  }
});

test('every fact has questions, and every question is a quick one', () => {
  assert.equal(FACTS.length, 20);
  assert.equal(new Set(FACTS.map((f) => f.id)).size, 20);
  const skyIds = new Set(SKY_WATCH.questions.map((q) => q.id));
  for (const f of FACTS) {
    assert.ok(['seasons', 'moon'].includes(f.topic));
    assert.ok(f.pool.length >= 1, `${f.id} has no questions`);
    for (const entry of f.pool) {
      if (typeof entry === 'string') assert.ok(skyIds.has(entry) || entry in NEW_QUESTIONS, `${f.id}: no question ${entry}`);
      assert.ok(!['s4', 's7', 'm5', 'w1'].includes(entry), `${f.id}: ${entry} is too long for a quick stop`);
      for (let i = 0; i < 20; i++) wellFormed(resolveQuestion(entry, rng(i)), `${f.id}/${JSON.stringify(entry)}`);
    }
    const pic = f.pic();
    assert.match(pic, /role="img"[^>]*aria-label="[^"]+"/, `${f.id}: its picture needs words for a screen reader`);
  }
  assert.equal(FACTS.filter((f) => f.topic === 'seasons').length, 10);
  for (const q of Object.values(NEW_QUESTIONS)) wellFormed(q, q.id);
});

test('generated: the picture shown is the one the answer is about', () => {
  // The answer keys above trust each question's meta; this holds the drawing to it too.
  for (const name of ['namePhase', 'waxWane']) for (const q of draw(name)) {
    assert.ok(q.fig.includes(describeMoon(q.meta.day)), `${name}: the moon drawn is not day ${q.meta.day}`);
  }
  for (const name of ['nextPhase', 'prevPhase']) for (const q of draw(name)) {
    if (q.fig) assert.ok(q.fig.includes(describeMoon(PHASE_DAY[q.meta.phase])), `${name}: the moon drawn is not a ${PHASES[q.meta.phase].name}`);
    else assert.ok(strip(q.q).includes(PHASES[q.meta.phase].name), `${name}: the question names another phase`);
  }
  const cell = { temp: (m) => `${m.temp}°F`, daylight: (m) => `${m.daylight} hours`, sun: (m) => `${m.sun}°` };
  for (const name of ['seasonNext', 'seasonNow']) for (const q of draw(name)) {
    const { months, cols } = q.meta;
    if (q.scene.includes('<table')) { for (const i of months) for (const c of cols) assert.ok(q.scene.includes(`<td>${cell[c](MONTHS[i])}</td>`), `${name}: the table is missing month ${i}'s ${c}`); }
    else assert.equal(q.scene, journalGraph(months, cols[0], { mystery: true }), `${name}: the graph is not of its months`);
  }
  for (const q of draw('daysNext')) assert.equal(q.scene, journalGraph(q.meta.months, 'daylight', { mystery: true }));
});

test('hand-written and Sky Watch questions: the choices are shuffled, and the answer follows them', () => {
  const SKY = Object.fromEntries(SKY_WATCH.questions.map((q) => [q.id, q]));
  const before = JSON.stringify(SKY_WATCH.questions.map((q) => [q.opts, q.answer, q.answers]));
  const ids = [...new Set(FACTS.flatMap((f) => f.pool.filter((e) => typeof e === 'string')))];
  for (const id of ids) {
    const src = SKY[id] || NEW_QUESTIONS[id];
    if (src.type === 'sort') continue;
    const right = (q) => (q.type === 'mc' ? [q.opts[q.answer]] : q.answers.map((a) => q.opts[a])).sort();
    const spots = new Set();
    for (let seed = 0; seed < 60; seed++) {
      const q = resolveQuestion(id, rng(seed));
      wellFormed(q, id);
      assert.deepEqual([...q.opts].sort(), [...src.opts].sort(), `${id}: the choices changed`);
      assert.deepEqual(right(q), right(src), `${id}: the answer key no longer points at the right choice`);
      spots.add(JSON.stringify(q.type === 'mc' ? q.answer : q.answers));
    }
    // A list of the four seasons stays in the order of the year; everything else moves around.
    if (src.fixed) assert.deepEqual(resolveQuestion(id, rng(1)).opts, src.opts, `${id}: the seasons should stay in order`);
    else assert.ok(spots.size > 1, `${id}: the right answer is always in the same spot`);
  }
  assert.equal(JSON.stringify(SKY_WATCH.questions.map((q) => [q.opts, q.answer, q.answers])), before, 'Sky Watch\u2019s own questions were changed');
});

test('a question never needs a card she has not had yet, or a Sky Watch tool the game does not have', () => {
  const pool = (id) => FACTS.find((f) => f.id === id).pool;
  // The first landing teaches only the tilt: "Earth orbits the Sun" comes two landings later.
  assert.ok(!pool('tilt').includes('s2'));
  // "Tilted toward the Sun means summer" is on no card.
  for (const f of FACTS) assert.ok(!f.pool.includes('s3'), `${f.id} asks s3`);
  // First against last quarter is the quarters card's fact, taught after the shapes card.
  assert.ok(!pool('shapes').includes('m4') && pool('quarters').includes('m4'));
  const r = rng(11);
  for (const entry of pool('shapes')) for (let i = 0; i < 200; i++) {
    const q = resolveQuestion(entry, r);
    if (q.meta) assert.ok(![2, 6].includes(q.meta.phase), 'the shapes card asked for a quarter by name');
  }
  for (const f of FACTS) for (const entry of f.pool) {
    const q = resolveQuestion(entry, rng(3));
    assert.doesNotMatch(strip(q.hint), /Year Wheel|Moon Lab|first fact/i, `${f.id}/${q.qid}: the hint points at something this game does not have`);
  }
});

test('the teaching order alternates seasons and Moon and covers every fact', () => {
  assert.deepEqual([...TEACH_ORDER].sort(), FACTS.map((f) => f.id).sort());
  const topic = Object.fromEntries(FACTS.map((f) => [f.id, f.topic]));
  for (let i = 1; i < TEACH_ORDER.length; i++) assert.notEqual(topic[TEACH_ORDER[i]], topic[TEACH_ORDER[i - 1]]);
});

test('questionFor never asks the same question of a fact twice in a row', () => {
  const r = rng(5);
  for (const f of FACTS.filter((x) => x.pool.length > 1)) {
    let last = null;
    for (let i = 0; i < 50; i++) { const q = questionFor(f, r, last); assert.notEqual(q.qid, last); last = q.qid; }
  }
});

/* Play n stops of one run; ok(i, id) says whether stop i was right on the first try. */
function playRun(progress, ok = () => true, n = TUNING.legs){
  const log = [];
  for (let i = 0; i < n; i++) {
    const id = pickFact(progress, log), good = ok(i, id);
    log.push({ id, ok: good });
    progress = recordStop(progress, id, good);
  }
  return { progress, ids: log.map((s) => s.id), log };
}

test('pickFact: new facts first, in the teaching order', () => {
  assert.equal(TUNING.legs, 8);
  const { ids } = playRun(newProgress());
  assert.deepEqual(ids, TEACH_ORDER.slice(0, 8));
});

test('pickFact: a missed fact comes back two or more stops later, once', () => {
  const first = TEACH_ORDER[0];
  const { ids } = playRun(newProgress(), (i) => i !== 0);
  assert.equal(ids[0], first);
  assert.notEqual(ids[1], first, 'not straight away');
  assert.equal(ids[2], first, 'back at the stop after next');
  assert.equal(ids.filter((x) => x === first).length, 2);
  // Missed both times: it still comes back only once in the run.
  const again = playRun(newProgress(), (i, id) => id !== first);
  assert.equal(again.ids.filter((x) => x === first).length, 2);
  assert.deepEqual(again.progress.missed, [first]);
});

test('pickFact: what she missed last run comes first in the next', () => {
  const missed = TEACH_ORDER[5];
  const one = playRun(newProgress(), (i, id) => id !== missed);
  assert.ok(one.progress.missed.includes(missed));
  const two = playRun(one.progress);
  assert.equal(two.ids[0], missed);
  assert.deepEqual(two.progress.missed, [], 'a right answer clears it');
  // Then the facts she hasn’t seen. Run one had room for only seven new ones:
  // the missed fact came back at its last stop.
  assert.deepEqual(two.ids.slice(1), TEACH_ORDER.slice(7, 14));
});

test('pickFact: once every fact is seen, the one seen longest ago', () => {
  let p = newProgress();
  for (let run = 0; run < 3; run++) p = playRun(p).progress;
  assert.equal(Object.keys(p.lastSeen).length, 20);
  const oldest = Object.entries(p.lastSeen).sort((a, b) => a[1] - b[1])[0][0];
  assert.equal(pickFact(p, []), oldest);
});

test('pickFact: no fact repeats in a run, except a missed one coming back', () => {
  const r = rng(11);
  let p = newProgress();
  for (let run = 0; run < 300; run++) {
    const res = playRun(p, () => r() < 0.6);
    p = res.progress;
    const seen = new Map();
    res.log.forEach((s, i) => {
      if (!seen.has(s.id)) { seen.set(s.id, i); return; }
      const j = seen.get(s.id);
      assert.equal(res.log[j].ok, false, `${s.id} repeated though it was right`);
      assert.ok(i - j >= 2, `${s.id} came back too soon`);
      assert.equal(res.log.filter((x) => x.id === s.id).length, 2, `${s.id} three times in a run`);
    });
  }
});

test('pickFact and recordStop leave their inputs alone', () => {
  const p = newProgress(), copy = JSON.stringify(p);
  const log = [];
  pickFact(p, log);
  recordStop(p, TEACH_ORDER[0], false);
  assert.equal(JSON.stringify(p), copy);
  assert.deepEqual(log, []);
});

test('ramp: the first leg is today\'s game, and no leg is easier than the one before', () => {
  const p0 = legPlan(0);
  assert.equal(p0.speed, 1);
  assert.equal(p0.cloudEvery, TUNING.cloudEvery);
  assert.equal(p0.cometEvery, null);
  assert.equal(p0.stormEvery, null);
  for (let leg = 1; leg < TUNING.legs; leg++) {
    const a = legPlan(leg - 1), b = legPlan(leg);
    assert.ok(b.speed > a.speed, `leg ${leg} speed`);
    assert.ok(b.cloudEvery <= a.cloudEvery, `leg ${leg} clouds`);
    if (a.cometEvery !== null) assert.ok(b.cometEvery !== null && b.cometEvery <= a.cometEvery, `leg ${leg} comets`);
    if (a.stormEvery !== null) assert.ok(b.stormEvery !== null && b.stormEvery <= a.stormEvery, `leg ${leg} storm`);
  }
});

test('ramp: shooting stars from the third leg, the storm cloud from the fifth', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((l) => legPlan(l).cometEvery !== null), [false, false, true, true, true, true, true, true]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((l) => legPlan(l).stormEvery !== null), [false, false, false, false, true, true, true, true]);
  assert.equal(legPlan(2).cometEvery, 9);
  assert.ok(Math.abs(legPlan(7).cometEvery - 5) < 1e-9);
  assert.equal(legPlan(4).stormEvery, 14);
  assert.ok(legPlan(7).stormEvery >= TUNING.stormEveryMin);
  assert.ok(legPlan(7).cloudEvery >= TUNING.cloudEveryMin);
  const top = legPlan(7).speed;
  assert.ok(top >= 1.4 && top <= 1.6, `leg 8 is about one and a half times leg 1, got ${top}`);
  assert.deepEqual(legPlan(-3), legPlan(0));
  assert.deepEqual(legPlan(99), legPlan(7));
});

test('ramp: streaks and stealing', () => {
  assert.deepEqual([0, 9, 10, 19, 20, 500].map(streakMult), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual([0, 3, 5, 40].map(stolen), [0, 3, 5, 5]);
});

test('tuning numbers all live in the tuning module', () => {
  for (const k of ['legs', 'legSeconds', 'bumpCost', 'starValue', 'goldStarValue', 'bonusValue', 'reducedMotionSpeed']) {
    assert.equal(typeof TUNING[k], 'number', `TUNING.${k}`);
  }
  assert.ok(TUNING.legSeconds >= 50 && TUNING.legSeconds <= 70, 'a leg lasts about a minute');
  const engine = fs.readFileSync(path.join(ROOT, 'assets/js/night-flight.js'), 'utf8');
  assert.match(engine, /night-flight-tuning\.js/);
  // How each leg gets harder comes from the ramp module, not a formula in the engine.
  assert.match(engine, /night-flight-ramp\.js/);
  assert.doesNotMatch(engine, /T\.cloudRamp/);
  // Every number that changes how a flight feels, read by the engine from TUNING.
  // (TOP/BOTTOM follow the HUD layout and the sound levels follow the files, so
  // those stay in the engine.)
  const FEEL = ['lift', 'gravity', 'maxRise', 'maxSink', 'scrollSpeed', 'bumpCost', 'bumpGrace', 'bumpKnock',
    'takeoffKick', 'firstStarDelay', 'firstCloudDelay', 'cloudJitter', 'cloudSpeed', 'cloudSpeedSpread',
    'laneWander', 'cloudLaneGap', 'starReach', 'cloudReach', 'farHills', 'nearHills',
    'cometWarn', 'cometWarnReduced', 'cometSpeed', 'cometReach', 'firstCometDelay', 'stormSpeed', 'stormTurn', 'stormReach', 'firstStormDelay'];
  for (const k of FEEL) {
    assert.equal(typeof TUNING[k], 'number', `TUNING.${k} is missing`);
    assert.match(engine, new RegExp(`\\bT\\.${k}\\b`), `the engine never reads TUNING.${k}`);
  }
  // The old hard-coded values are gone from the engine.
  for (const literal of [/\bvy = 140\b/, /\bvy = -120\b/, /starT = 0\.6\b/, /cloudT = 2\.2\b/, /\* 110\)/, /> 70\)/]) {
    assert.doesNotMatch(engine, literal);
  }
});

test('every spoken line has its file, its words and their timings', async () => {
  const { VOICE, SFX } = await import('../assets/js/night-flight-voice.js');
  const dir = path.join(ROOT, 'assets/audio/night-flight');
  for (const f of FACTS) {
    assert.ok(VOICE[f.gus] && VOICE[f.gus].who === 'gus', `${f.id}: Gus's line ${f.gus}`);
    assert.ok(VOICE[f.nova] && VOICE[f.nova].who === 'nova', `${f.id}: Nova's line ${f.nova}`);
  }
  for (const [id, v] of Object.entries(VOICE)) {
    assert.ok(fs.existsSync(path.join(dir, `${id}.mp3`)), `${id}.mp3`);
    assert.doesNotMatch(v.text, /\[/, `${id}: an audio tag would show on screen`);
    // What's highlighted word by word is exactly what's shown.
    assert.equal(v.words.map((w) => w[0]).join(' '), v.text.split(/\s+/).join(' '), `${id}: words and text disagree`);
    for (let i = 0; i < v.words.length; i++) {
      assert.ok(v.words[i][2] >= v.words[i][1], `${id}: a word ends before it starts`);
      if (i) assert.ok(v.words[i][1] >= v.words[i - 1][1], `${id}: words out of order`);
    }
  }
  for (const k of ['n_welcome', 'n_celebrate', 'g_celebrate', 'n_takeoff1', 'n_land1', 'n_right1', 'n_bonus1', 'n_tryagain1', 'n_explain1']) assert.ok(VOICE[k], k);
  for (const k of ['star', 'gold', 'bump', 'land', 'refill', 'takeoff', 'cheer', 'comet', 'storm']) {
    assert.ok(SFX[k], `sound ${k}`);
    assert.ok(fs.existsSync(path.join(dir, `sfx-${k}.mp3`)), `sfx-${k}.mp3`);
  }
  const bytes = fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
  assert.ok(bytes < 2.5 * 1024 * 1024, `the audio is ${Math.round(bytes / 1024)} KB; keep it small`);
});

test('the cards keep the science straight', async () => {
  const { VOICE } = await import('../assets/js/night-flight-voice.js');
  for (const f of FACTS) {
    const nova = VOICE[f.nova].text;
    if (f.topic === 'moon') {
      // The backdrop is the Moon, but its cycle has nothing to do with the seasons.
      for (const id of [f.gus, f.nova]) assert.doesNotMatch(VOICE[id].text, /spring|summer|fall\b|winter|season/i, `${id} ties the Moon to the seasons`);
      assert.doesNotMatch(nova, /makes? (its|his|her) own light|glows by itself/i, `${f.nova}: the Moon makes no light`);
    }
    // Distance is only ever Gus's mix-up.
    if (/closer|farther|distance/i.test(nova)) assert.match(nova, /not the distance/i, `${f.nova} must not teach distance`);
  }
  assert.match(VOICE.n_waxing.text, /right/);
  assert.match(VOICE.n_waning.text, /left/);
  assert.match(VOICE.n_cycle.text, /29 to 30 days/);
  assert.match(VOICE.n_reflect.text, /reflects sunlight/);
});

test('the game art draws without gaps', async () => {
  const art = await import('../assets/js/night-flight-art.js');
  const out = [art.flyingOwlSVG('idle', 0), art.flyingOwlSVG('happy', 1), art.flyingOwlSVG('think', 0.5), art.flyingOwlSVG('oops', 0),
    art.cloudSVG(0), art.cloudSVG(2), art.starSVG(false), art.starSVG(true), art.perchSVG(), art.skylineSVG(800, 450, 0), art.skylineSVG(450, 450, 1),
    art.cometSVG(), art.cometWarnSVG(), art.stormCloudSVG()];
  for (const s of out) {
    assert.equal(typeof s, 'string');
    assert.doesNotMatch(s, /undefined|NaN|null/);
  }
});

test('the new dangers are drawn, and the page has a place for the multiplier and the heads-up', async () => {
  const art = await import('../assets/js/night-flight-art.js');
  assert.match(art.cometSVG(), /class="comet"/);
  assert.match(art.cometWarnSVG(), /class="cometwarn"/);
  assert.match(art.stormCloudSVG(), /class="storm"/);
  const html = fs.readFileSync(path.join(ROOT, 'games/science/night-flight.html'), 'utf8');
  assert.match(html, /id="mult"[^>]*hidden/);
  assert.match(html, /id="dangerHint"[^>]*hidden/);
});

test('Sky Watch points to the Night Flight, and the flight points back', () => {
  // Sky Watch is the safety net for the test: a link to the game, nothing else changed there.
  const sky = fs.readFileSync(path.join(ROOT, 'games/science/sky-watch.html'), 'utf8');
  assert.match(sky, /<a [^>]*href="\.\/night-flight"/);
  const flight = fs.readFileSync(path.join(ROOT, 'games/science/night-flight.html'), 'utf8');
  assert.match(flight, /<a [^>]*href="\.\/sky-watch"/);
});

test('full screen: the big sky is never placed with transform, which the bump shake owns', () => {
  const css = fs.readFileSync(path.join(ROOT, 'assets/css/night-flight.css'), 'utf8');
  const rules = [...css.matchAll(/([^{}]*\.bigsky[^{}]*\.stage[^{}]*)\{([^}]*)\}/g)];
  assert.ok(rules.length, 'no .bigsky .stage rule');
  for (const [, sel, body] of rules) assert.doesNotMatch(body, /(^|;)\s*transform\s*:/, sel);
  assert.match(css, /safe-area-inset-left/);
  assert.match(css, /safe-area-inset-right/);
});
