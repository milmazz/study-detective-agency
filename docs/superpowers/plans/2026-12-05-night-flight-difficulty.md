# Night Flight Difficulty Ramp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make each leg of Nova's Night Flight harder than the last (faster sky, shooting stars from leg 3, a chasing storm cloud from leg 5, star streaks) without ever ending a run early.

**Architecture:** A new pure module, `night-flight-ramp.js`, turns a leg number into a plan (speed, gaps, which dangers) and holds the streak and star-stealing arithmetic, so the rules are tested without a DOM. The engine (`night-flight.js`) reads the plan at takeoff and gains two item kinds, `comet` and `storm`, in its existing `items` list. Every number lives in `night-flight-tuning.js`.

**Tech Stack:** Plain ES modules, inline SVG, `node --test`, jsdom for `test/dom.test.js`, Vite for the build. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-05-night-flight-difficulty-design.md` (and the game's first design, `docs/superpowers/specs/2026-12-04-night-flight-design.md`).

## Global Constraints

- A run is always exactly 8 legs and ends in the celebration. Nothing new may end a leg, a run, or reset progress.
- A leg still lasts about `legSeconds` (60). The speed ramp changes scroll speed only, never the moonlight drain.
- Every new number is in `assets/js/night-flight-tuning.js`; the engine hard-codes none.
- Every danger shows a warning she can see before it can hit, and `bumpGrace` after any hit covers all three dangers.
- The star lane stays reachable: ordinary clouds keep `cloudLaneGap` from it, as today.
- Works fully muted. Under `prefers-reduced-motion` nothing shakes and the comet warning lasts longer.
- No stops, fact cards, questions, fact picker or voice lines change.
- Dangers are sky things. No game over wording anywhere.
- Never write the kid's name in any file, commit or PR text.
- In code, legs are 0-based (`run.leg` is 0 to 7); the spec's "leg 3" is `leg === 2`.
- Leave the uncommitted edits to `assets/js/bake-sale-stand-art.js` and `test/bake-sale-stand.test.js` alone; they are not part of this work.

## Review Focus

1. **A danger hits during the calm takeoff or the glide down to a landing.** Nothing should hit when `state !== 'fly'`; comets and storms already on screen at landing just drift off. Test in Task 3.
2. **A reload mid-run on a late leg.** A saved run at leg 4 or later must start with that leg's dangers and speed, and a streak of 0. Test in Task 3.
3. **The storm cloud steals from a score of 0 to 4.** The score never goes below zero and the pop shows what was really taken; at 0 it takes nothing and shows no "−0". Test in Task 1.
4. **Reduced motion.** The warning is `cometWarnReduced` long and the stage never gets the `bumped` shake class from a comet or storm hit. Test in Task 3.
5. **Sound files missing or muted.** A missing `sfx-comet.mp3` or `sfx-storm.mp3` must not throw or stall the loop (the existing `buffer()` already resolves `null`). Covered by every DOM test running muted; the file-exists test in `test/night-flight.test.js` pins the files in Task 4.

---

### Task 1: The ramp rules (pure module and tuning numbers)

**Files:**
- Create: `assets/js/night-flight-ramp.js`
- Modify: `assets/js/night-flight-tuning.js`
- Test: `test/night-flight.test.js`

**Interfaces:**
- Produces, from `night-flight-ramp.js` (imports `TUNING`, no side effects):
  - `legPlan(leg: number) -> { speed: number, cloudEvery: number, cometEvery: number|null, stormEvery: number|null }`. Seconds between spawns; `null` means that danger is not in this leg. `leg` outside 0..7 is clamped.
  - `streakMult(streak: number) -> 1|2|3`
  - `stolen(score: number) -> number` (how many stars the storm cloud takes)
- Adds to `TUNING` (exact values):

```js
  /* The ramp: each leg (0 to 7) is faster, and new dangers arrive partway. */
  speedRamp: 0.07,         // the sky is this much faster each leg: leg 8 is about 1.5 times leg 1

  /* Shooting stars: a glow warns at Nova's height, then the star streaks across. */
  cometFromLeg: 2,         // 0-based: the third leg
  cometEvery: 9,           // seconds between them on their first leg...
  cometRamp: 0.8,          // ...this much less each leg after...
  cometEveryMin: 5,        // ...and never less than this
  cometWarn: 1,            // seconds the warning glows before the star flies
  cometWarnReduced: 1.6,   // and under reduced motion
  cometSpeed: 3.2,         // times the sky's speed
  cometReach: 18,          // how near counts as a hit (added to its size)
  firstCometDelay: 3,      // seconds into a leg before the first warning

  /* The storm cloud: it drifts toward Nova's height, and steals stars if it catches her. */
  stormFromLeg: 4,         // 0-based: the fifth leg
  stormEvery: 14,
  stormRamp: 1.3,
  stormEveryMin: 10,
  stormSpeed: 0.8,         // times the sky's speed: slower than the other clouds
  stormTurn: 70,           // how fast it can change height (units per second); Nova sinks at 150
  stormReach: 22,
  stormSteal: 5,           // stars it takes, never more than she has
  firstStormDelay: 4,

  /* Star streaks: stars caught in a row without a hit. */
  streakStep: 10,          // every this many raises the multiplier by one
  streakMax: 3,
```

- [ ] **Step 1: Write the failing tests** in `test/night-flight.test.js` (add `import { legPlan, streakMult, stolen } from '../assets/js/night-flight-ramp.js';`)

```js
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
```

- [ ] **Step 2: Run** `node --test test/night-flight.test.js`. Expected: FAIL, cannot find `night-flight-ramp.js`.

- [ ] **Step 3: Add the tuning numbers above to `TUNING`, and write `night-flight-ramp.js`.**
  - `speed = 1 + speedRamp * leg`.
  - `cloudEvery = max(cloudEveryMin, cloudEvery - cloudRamp * leg)` (the formula now in `night-flight.js:294`, moved here).
  - `cometEvery = leg < cometFromLeg ? null : max(cometEveryMin, cometEvery - cometRamp * (leg - cometFromLeg))`; the storm the same way with its own numbers.
  - `streakMult = min(streakMax, 1 + floor(streak / streakStep))`; `stolen = min(max(0, score), stormSteal)`.
  - Start the file with a header comment in the style of the other `night-flight-*.js` files.

- [ ] **Step 4: Run** `node --test test/night-flight.test.js`. Expected: PASS.

- [ ] **Step 5: Commit** `git add assets/js/night-flight-ramp.js assets/js/night-flight-tuning.js test/night-flight.test.js && git commit -m "Night Flight: the rules for a flight that gets harder"`

---

### Task 2: Drawings, HUD and banner markup

**Files:**
- Modify: `assets/js/night-flight-art.js`, `assets/css/night-flight.css`, `games/science/night-flight.html`
- Test: `test/night-flight.test.js`

**Interfaces:**
- Produces, from `night-flight-art.js` (strings of SVG, centered on (0, 0), same style as `cloudSVG`):
  - `cometSVG()`: a shooting star flying left: a bright head about 14 in radius at (0, 0) with a tapering tail trailing to the right, about 90 long. Root `<g class="comet">`.
  - `cometWarnSVG()`: a soft pulsing glow with a "!" in it, about 22 in radius. Root `<g class="cometwarn">`.
  - `stormCloudSVG()`: a dark, grumpy cloud, about 100 wide and 56 tall: `cloudSVG`'s puff technique in a darker fill, angled eyebrows, a frown, and one small lightning bolt underneath. Root `<g class="storm">`. Mischievous, not frightening.
- Produces in the page:
  - `<span class="mult" id="mult" hidden></span>` right after the `#score` span's `<b>`, inside `.stars`.
  - `<p class="dangerhint" id="dangerHint" hidden></p>` next to `#holdHint`, styled like `.holdhint`.
- CSS: `.cometwarn` pulses (opacity keyframes) and is steady under `prefers-reduced-motion: reduce`; `.mult` is a small pill in the `--pop` color.

- [ ] **Step 1: Write the failing test**

```js
test('the new dangers are drawn, and the page has a place for the multiplier and the heads-up', async () => {
  const art = await import('../assets/js/night-flight-art.js');
  assert.match(art.cometSVG(), /class="comet"/);
  assert.match(art.cometWarnSVG(), /class="cometwarn"/);
  assert.match(art.stormCloudSVG(), /class="storm"/);
  const html = fs.readFileSync(path.join(ROOT, 'games/science/night-flight.html'), 'utf8');
  assert.match(html, /id="mult"[^>]*hidden/);
  assert.match(html, /id="dangerHint"[^>]*hidden/);
});
```

- [ ] **Step 2: Run** `node --test test/night-flight.test.js`. Expected: FAIL, `art.cometSVG is not a function`.
- [ ] **Step 3: Add the three drawings, the two elements and their CSS.**
- [ ] **Step 4: Run** `node --test`. Expected: PASS (whole suite, since the page changed).
- [ ] **Step 5: Commit** `git commit -am "Night Flight: a shooting star, a storm cloud and a place for the multiplier"`

---

### Task 3: The engine: speed, shooting stars, the storm cloud, streaks, the heads-up

**Files:**
- Modify: `assets/js/night-flight.js` (the game state block near line 195, `step` 246-300, `spawn*` 302-316, `moveItems` 318-340, `takeOff` near 432)
- Test: `test/dom.test.js` (after the existing Night Flight tests), `test/night-flight.test.js` (the `FEEL` list in "tuning numbers all live in the tuning module")

**Interfaces:**
- Consumes: `legPlan`, `streakMult`, `stolen` (Task 1); `cometSVG`, `cometWarnSVG`, `stormCloudSVG`, `#mult`, `#dangerHint` (Task 2).

**Behaviour to build:**

1. **Plan and speed.** `takeOff` sets `plan = legPlan(run.leg)`. `speedK()` becomes `(reduce ? T.reducedMotionSpeed : 1) * plan.speed`. The cloud timer uses `plan.cloudEvery` in place of the inline formula. Before the first takeoff `plan = legPlan(0)`.
2. **Timers.** `takeOff` sets `cometT = T.firstCometDelay`, `stormT = T.firstStormDelay`. In the `fly` branch of `step`, each counts down only when its `plan.*Every` is not `null`, and resets to that value (comets with the same `cloudJitter` spread as clouds).
3. **Shooting star.** Spawning adds an item `{ kind: 'warn', y: ny, t: reduce ? T.cometWarnReduced : T.cometWarn }` drawn with `cometWarnSVG()` at `x = W - 34`; it does not scroll. When its time is up it is removed and replaced by `{ kind: 'comet', x: W + 60, y: <the warn's y>, r: 14, vx: T.cometSpeed }` drawn with `cometSVG()`. A hit (circle test with `T.cometReach`, `grace <= 0`, colliding state) does exactly what a cloud bump does: `bumpCost` moonlight, `bumpKnock`, `grace`, `oops` mood, the "−8 🌙" pop, the shake unless `reduce`.
4. **Storm cloud.** At most one on screen: skip the spawn if one exists. `{ kind: 'storm', x: W + 80, y: <random between top and bottom>, r: 26, rx: 44, vx: T.stormSpeed }` drawn with `stormCloudSVG()`. Each frame its `y` moves toward `ny` by at most `T.stormTurn * dt`. A hit (the cloud's ellipse test with `T.stormReach`): `const n = stolen(score)`; `score -= n`; if `n > 0` pop `−${n} ⭐`; set `grace`, `oops` mood, the shake unless `reduce`; mark it `hit` so it steals once. It costs no moonlight and gives no knock.
5. **Streak.** `streak` starts at 0 at the start of a run and on a reload; it carries from leg to leg. Catching a star adds `value * streakMult(streak)` to the score and shows that number in the pop, then `streak++`. Any hit (cloud, comet, storm) sets `streak = 0`. `drawScore` also updates `#mult`: hidden at ×1, otherwise text `×2` or `×3`. When the multiplier goes up, `say('Star streak! Stars count double.')` (or `triple`).
6. **Heads-up.** In `takeOff`, when `run.leg === T.cometFromLeg` show `#dangerHint` with "Watch out: shooting stars! Dodge the glow." and when `run.leg === T.stormFromLeg` "Watch out: a storm cloud! Shake it off or it grabs your stars." Hide it after 5 seconds and at landing. Append the same sentence to that takeoff's `say(...)` text.
7. **Not flying.** `moveItems(…, collide)` already gates hits on `collide`; warns, comets and storms must honour it too. `beginLanding` removes any `warn` item so a star is never launched at a landing owl. `clearItems` removes everything as today.

- [ ] **Step 1: Write the failing DOM tests** (same helpers as the existing Night Flight tests: `openFlight`, `nfSave`, `until`, `click`; `Math.random` is pinned to 0, so ordinary clouds spawn at the top and the star lane climbs to the top, and a Nova left to glide sits at her lowest spot untouched by them)

```js
const nfRun = (leg, score = 0) => nfSave({ runs: 1, run: { leg, score, firsts: 0, log: [] } });
const pops = (doc) => [...doc.querySelectorAll('#sky .pop')].map((p) => p.textContent);

test('Night Flight: the third leg warns about shooting stars, then one costs moonlight and never the run', { skip }, async (t) => {
  const win = openFlight(t, { save: nfRun(2) });
  const doc = win.document;
  click(win, doc.querySelector('#cont'));
  const hint = doc.querySelector('#dangerHint');
  assert.equal(hint.hidden, false);
  assert.match(hint.textContent, /shooting stars/i);
  assert.ok(await until(() => doc.querySelector('#sky .cometwarn'), 6000), 'no warning glow');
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
  assert.ok(await until(() => doc.querySelector('#sky .cometwarn'), 6000));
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
```

If the comet's grace time hides the storm's catch in the storm test and makes it flaky, fix the game rule, not the test: a storm cloud that overlaps Nova while `grace > 0` stays un-`hit` and steals as soon as the grace ends if it still overlaps.

Also in `test/night-flight.test.js`, add to the `FEEL` list: `'cometWarn', 'cometWarnReduced', 'cometSpeed', 'cometReach', 'firstCometDelay', 'stormSpeed', 'stormTurn', 'stormReach', 'firstStormDelay'`, and add an assertion that the engine imports `night-flight-ramp.js` and no longer contains `T.cloudRamp`.

- [ ] **Step 2: Run** `node --test test/dom.test.js test/night-flight.test.js`. Expected: the new tests FAIL (no `#dangerHint` text, no `.cometwarn`).
- [ ] **Step 3: Build the seven behaviours above in `night-flight.js`**, and update the file's header comment to mention the ramp.
- [ ] **Step 4: Run** `node --test`. Expected: PASS, whole suite, three times in a row (the real-time tests must not be flaky).
- [ ] **Step 5: Commit** `git commit -am "Night Flight: a faster sky, shooting stars, a storm cloud and star streaks"`

---

### Task 4: Two sound effects

**Files:**
- Modify: `tools/game-audio/night-flight/lines.py` (the `SFX` list), `assets/js/night-flight.js` (`SFX_GAIN` and the `sfx(...)` calls)
- Create (generated): `assets/audio/night-flight/sfx-comet.mp3`, `sfx-storm.mp3`; `assets/js/night-flight-voice.js` is rewritten by the script

**Interfaces:**
- Produces: `SFX.comet`, `SFX.storm` in `night-flight-voice.js`.

- [ ] **Step 1:** Read `tools/game-audio/README.md` and `tools/game-audio/night-flight/gen.py` for how to generate only what's missing.
- [ ] **Step 2:** Add to `SFX` in `lines.py`: `("comet", "a quick soft magical whoosh of a shooting star passing, gentle, sparkly tail, cartoon", 1.0)` and `("storm", "a short grumpy cartoon thunder rumble, small and comical, not scary", 1.2)`.
- [ ] **Step 3:** Run the script from the user's fish shell so it has the key (`fish -c '…'`); never print or write the key. If the key isn't available, stop and ask the user to run it.
- [ ] **Step 4:** In the engine add `comet: 0.5, storm: 0.5` to `SFX_GAIN`; play `comet` when the star launches (not on the warning) and `storm` when the storm cloud steals; add both to the `prefetch` in `takeOff` when the leg has them.
- [ ] **Step 5: Run** `node --test`. Expected: PASS, including "every spoken line has its file, its words and their timings".
- [ ] **Step 6: Commit** the two MP3s, `lines.py`, `night-flight-voice.js` and the engine: `"Night Flight: a whoosh and a grumble"`

---

### Task 5: Play it

- [ ] **Step 1:** `npm run build`. Expected: builds with no errors.
- [ ] **Step 2:** In the browser preview, open `/games/science/night-flight`, and play from a saved run on leg 3 and on leg 5 (set `night-flight-v1` in localStorage, as the tests do). Confirm by eye: the warning glow is readable and the star dodgeable with one button; the storm cloud can be shaken off by a late change of height; the ×2 pill appears after 10 stars; the heads-up banner doesn't cover Nova; the console is clean.
- [ ] **Step 3:** Repeat on a phone-sized screen (375 wide) and with reduced motion. Take a screenshot of leg 5 or later with a storm cloud on screen.
- [ ] **Step 4:** If a danger feels unfair or too easy, change only numbers in `night-flight-tuning.js`, rerun `node --test`, and commit.
