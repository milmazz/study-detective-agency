# Biscuit's Bake Sale Stand, PR 1 (the playable game) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A decimal practice game at `games/math/bake-sale-stand.html` where a fourth grader runs a bake sale stall: 8 customers a day, seven generated jobs, hints and worked answers, tips, a receipt, a 4 + 4 shop, saving and sound.

**Architecture:** Night Flight's layout: a pure problems module (generators, grading, day planner), a pure progress module (catalogue, tips, shop, saves), an art module (SVG strings), one tuning file, and an engine that owns the DOM, input and audio. The page has one inline module script that calls `BakeSaleStand.start(STAND)`.

**Tech Stack:** Plain ES modules, Vite build, `node --test`, jsdom page tests through `test-support/load-game.js`, ElevenLabs audio made ahead of time by a Python script.

**Spec:** `docs/superpowers/specs/2026-12-05-bake-sale-stand-design.md`

## Global Constraints

- All money and decimal arithmetic in whole hundredths (integers). A float may appear only when handing a value to `columnWork`, which rounds it back.
- Every generator: `gen(r = Math.random, opt = {})`, no other source of randomness.
- Choices shuffled with the key remapped; ordered lists (trays A to E, slots) stay in order.
- Typed answers accept `4.5`, `4.50`, `$4.50`, `.75`, `4,50`.
- No generated given number is a non-whole amount printed in the study guide or the Bake Sale quiz.
- Never write the kid's name anywhere (files, comments, keys, customer names, commits, PR text).
- Storage key `bake-sale-stand-v1`; the voice key never enters the repo, the page or any output.
- The Bake Sale page looks and behaves as now; its only change is one link, and `H` becomes an export.
- Space never scrolls the page during a day; a repeated Enter or Space keydown is cancelled; nothing plays before the first tap; voice lines never overlap; every spoken line is on screen.
- Touch targets ≥ 44 px; works at 375×812 and iPad both ways; `prefers-reduced-motion` honoured.

## Review Focus

1. A saved game from a bad or older state (unknown item id, missing fields, a day in progress whose plan names a job that no longer exists) must load and play: tested in Task 6 (`loadSave`) and Task 8 (page opens with a broken save).
2. Typing on a real keyboard while a register job is open, including Backspace, `$` and Enter, without a text box: tested in Task 8.
3. Making change with more pieces than needed, or with a value right but in a strange mix (5 dimes for 50¢): `gradeChange` counts value only, tested in Task 3.
4. A miss on customer 7 or 8: no later slot exists, so the comeback waits for the next day without breaking the day: tested in Task 5.
5. Buying with not enough tips, or buying the same thing twice: refused with tips untouched, tested in Task 6.

---

### Task 1: Shared helpers, tuning and exports

**Files:**
- Modify: `assets/js/decimal-bake-sale-content.js:44` (`const H` → `export const H`)
- Create: `assets/js/bake-sale-stand-tuning.js`
- Create: `assets/js/bake-sale-stand-problems.js` (helpers only in this task)
- Test: `test/bake-sale-stand.test.js`

**Interfaces:**
- Produces (problems module): `rng(seed) -> () => number` (exported for tests), `money(h) -> "$12.34"`, `dec(h, places?) -> "3.7" | "3.70" | "8"` (places omitted = fewest needed), `readCents(text) -> { cents } | { need }`, `FORBIDDEN: Set<number>` (hundredths), `SKILLS`, `JOB_IDS`.
- Produces (tuning default export `TUNING`): `customersPerDay: 8`, `tips: { first: 85, second: 45, shown: 20 }`, `dayBonus: 100`, `receiptsKept: 5`, `prices: { [itemId]: cents }`, `waits: { lineGap, arrive, cheer, nextCustomer }` (ms).

- [ ] Step 1: tests: `readCents` reads `4.5`, `4.50`, `$4.50`, `.75`, `4,50`, `12`, `4.500` as 450/450/450/75/450/1200/450; refuses `''`, `abc`, `4.5.1`, `-2`; `4.505` reads as `{ cents: null }` (graded wrong, not refused). `money(5)` is `$0.05`, `dec(370)` is `3.7`, `dec(370, 2)` is `3.70`, `dec(800)` is `8`. `FORBIDDEN` has 14287, 538, 77, 371 and not 500.
- [ ] Step 2: run `node --test test/bake-sale-stand.test.js`, expect failures.
- [ ] Step 3: implement. `FORBIDDEN` is every non-whole amount in the guide (s1 to s15) and the Bake Sale quiz (s1 to s18), thresholds included, written out as a literal list.
- [ ] Step 4: tests pass; `node --test test/bonus-pages.test.js` still passes.
- [ ] Step 5: commit.

### Task 2: Add-and-subtract jobs (Ring it up, Check Biscuit's tape)

**Files:** Modify `assets/js/bake-sale-stand-problems.js`; Test `test/bake-sale-stand.test.js`

**Interfaces:**
- Produces: `makeMenu(r, lvl) -> [{ id, name, emoji, price }]` (6 items); `JOBS[id] = { id, name, skill, shapes, gen }`; a problem is
  `{ job, kind: 'typed'|'mc'|'multi'|'change'|'order', say, q, fig?, opts?, answer?, answers?, unit?, items?, hint, worked, nums: number[], sale }`; `kind: 'typed'` has `answer` in hundredths and `unit` (`'$'`, `'L'`, `''`).
- `JOBS.ringUp.gen(r, { lvl, menu })`, `JOBS.checkTape.gen(r, { lvl })`. `lvl` 0 = gentle (day 1, customer 1), 1 = day 1, 2 = test level.
- `workedColumns(hundredths[], op) -> html` built on `columnWork`.

- [ ] Step 1: tests, 400 seeded draws each: ring-up answer equals the cents sum of the listed items; lvl 0 has two items, both ≤ $3.00; lvl 2 needs a regroup; every menu has ≥ 2 prices ending in 0 and ≥ 2 that don't; no given in `FORBIDDEN`. Tape: four distinct slips, exactly two right by re-working each in cents, each wrong slip matches one of the two slips (misaligned or no-regroup) recomputed independently in the test; `answers` point at the right two (or the wrong two when the prompt says fix).
- [ ] Step 2: run, fail. Step 3: implement. Step 4: pass. Step 5: commit.

### Task 3: Money jobs (Make change, Count the payment)

**Interfaces:** `JOBS.makeChange.gen(r, { lvl })` → `kind: 'change'`, `answer` (cents), `cost`, `paid`; `gradeChange(p, pieces: string[]) -> { ok, diff }` where pieces are `'f' | 'b' | 'q' | 'd' | 'n' | 'p'`; `PIECES = { f: 500, b: 100, q: 25, d: 10, n: 5, p: 1 }`. `JOBS.countPayment.gen(r, { lvl })` variants `pile` (typed), `most` (mc of three names), `left` (typed), `spent` (typed, from $20).

- [ ] Step 1: tests: change = paid − cost, 1 ≤ change ≤ 999, paid ∈ {500, 1000, 2000}; `gradeChange` accepts five dimes for 50¢, refuses 49¢ (`diff` −1) and an extra penny (`diff` 1). Count: pile answer equals the pile re-counted in cents; `most` has one strict winner and the winner does not have the most coins in at least some draws; `left` and `spent` re-worked in cents and ≥ 0.
- [ ] Step 2–5: fail, implement, pass, commit.

### Task 4: Bigger orders

**Interfaces:** `JOBS.biggerOrder.gen(r, { lvl })` variants `tip` (typed), `earned` (typed), `pitcher` (mc, unit L, three choices), `statements` (multi, five statements, two true).

- [ ] Step 1: tests: tip change = paid − (bill + tip) ≥ 0 with paid a $20, $50, $100 or $200 bill; earned ≥ 0; pitcher answer = total − a − b > 0, the three choices distinct and include a + b; statements: re-evaluate each statement from its structured form (`meta.statements: [{ kind: 'total'|'pair'|'more', ... , claim }]`) in cents and find exactly two true, matching `answers`.
- [ ] Step 2–5: fail, implement, pass, commit.

### Task 5: Compare and models jobs

**Interfaces:** `JOBS.stockShelf.gen(r, { lvl })` → `kind: 'order'`, `items: string[]` (shown labels, in the shown shuffled order), `values: number[]`, `dir: 'up'|'down'`, `answer: number[]` (indices in the right order); `gradeOrder(p, idx[]) -> { ok, inPlace }`. `JOBS.fillTrays.gen(r, { lvl })` variants `atLeast` (multi), `between` (multi), `wrong` (mc), with `meta.values` per tray/option.

- [ ] Step 1: tests: shelf values distinct, `answer` sorts them in `dir`; at least two values share a whole part. Trays: `atLeast` exactly two values ≥ threshold, threshold never 0.6 or 0.48; `between` exactly two options strictly between the gap's neighbours; `wrong` exactly one model not less than its target.
- [ ] Step 2–5: fail, implement, pass, commit.

### Task 6: The day planner and the missed list

**Interfaces:** `planDay(missed: string[], day: number, r) -> [{ job, why: 'base'|'free'|'missed' }]` (8 slots); `comeback(plan, log, i) -> plan` (log = `[{ job, how }]` for customers 0..i); `noteJob(missed, job, how) -> missed` (`how`: `'first'|'second'|'shown'`); `levelFor(day, i) -> 0|1|2`; `makeProblem(job, r, { lvl, menu }) -> problem`.

- [ ] Step 1: tests: with no misses the plan has 2 add, 2 money, 1 multi, 1 compare, 1 models + 1 free; for every ordered subset of up to 4 missed types all five skills are present and the first three missed types are in slots 0–3; day 1 slot 0 is `ringUp` at lvl 0; a miss at customer 2 puts the job in a slot ≥ 4 and the day still has every skill; a miss at customer 7 changes nothing; `noteJob` adds once and a first try removes.
- [ ] Step 2–5: fail, implement, pass, commit.

### Task 7: Progress: catalogue, tips, shop, receipts, saves

**Files:** Create `assets/js/bake-sale-stand-progress.js`; Test `test/bake-sale-stand.test.js`

**Interfaces:** `CATALOG: [{ id, shelf: 'outfit'|'stall', slot, name, price }]` (PR 1: beret, bowtie, stars, rainbow-apron, hearts, twinkle, mint-awning, glitter-sign; defaults `chef-hat` worn free); `SLOTS`; `newSave()`; `loadSave(raw) -> save` (never throws); `tipFor(how) -> cents`; `buy(save, id) -> { save, tape: { before, price, after } } | { need }`; `wear(save, id) -> save` and `takeOff(save, slot)`; `finishDay(save, receipt) -> save` (adds `dayBonus`, keeps last `receiptsKept`, `days + 1`).

- [ ] Step 1: tests: tips 85/45/20; buying the beret with 300 leaves 65 and tape 300 − 235 = 65; buying with too little or twice returns `need` and the same tips; `loadSave(JSON.stringify(save))` round-trips; `loadSave('garbage')`, `loadSave('{"v":1,"owned":["nope"],"tips":"x"}')` give a usable save; six days keep five receipts; the cheapest item ≤ the worst first day (8 × shown + bonus).
- [ ] Step 2–5: fail, implement, pass, commit.

### Task 8: Art, engine, page and page tests

**Files:** Create `assets/js/bake-sale-stand-art.js`, `assets/js/bake-sale-stand.js`, `assets/js/bake-sale-stand-content.js`, `games/math/bake-sale-stand.html`, `assets/css/bake-sale-stand.css`; Modify `test-support/load-game.js` (BONUS_DOM entry; entries with `startOpts: true` get `, window.__testOpts` added to their `start(...)` call), `test/dom.test.js`.

**Interfaces:** art: `biscuitSVG(worn, mood)`, `stallSVG(worn, parts)`, `customerSVG(kind)`, `itemSVG(id)`, `jarSVG(filled, total)`. Engine: `start(C, opts = {})`, `opts.timeScale` multiplies every wait (0 in tests). Content default export `{ key, TUNING, JOBS, ... }` from problems and progress.

- [ ] Step 1: page tests (each well under a second): a day opens with the gentle ring-up; typing `3`, `.`, `5` on the real keyboard and Enter rings it up; a wrong then right answer shows Biscuit's hint then a second-try tip; two wrong shows the worked answer, focuses its heading and a repeated Enter is cancelled; Space on the page is cancelled during a day; eight customers end in a receipt listing eight jobs with "every one first try" only when true; buying and wearing changes the stall and Biscuit and survives reopening the page; a broken save still opens; Start over asks first; the Bake Sale page has exactly one link to `./bake-sale-stand`.
- [ ] Step 2: fail. Step 3: implement. Step 4: pass (`node --test test/dom.test.js`). Step 5: commit.

### Task 9: Wiring and docs

**Files:** `index.html` (GAMES_DATA card, dateAdded 2026-12-05), `games/math/decimal-bake-sale.html` (link under the quiz start), `test/bonus-pages.test.js` (BONUS entry with its own engine), `README.md` (divisions, testing, structure).

- [ ] Steps: add, run `node --test test/bonus-pages.test.js test/rss-feed.test.js`, commit.

### Task 10: Sound

**Files:** Create `tools/game-audio/bake-sale-stand/{lines.py,gen.py}`, `assets/audio/bake-sale-stand/*`, `assets/js/bake-sale-stand-voice.js`; Modify `tools/game-audio/README.md`, the engine.

- [ ] Step 1: test: every id the engine names has a VOICE entry with text, words and an existing MP3; every SFX file exists; page test: with a stand-in AudioContext, no line starts before the previous one ends plus `waits.lineGap`, and nothing starts before the first tap.
- [ ] Step 2: run `fish -c 'python3 tools/game-audio/bake-sale-stand/gen.py'` (about 25 lines, 4 effects), then `--trim`.
- [ ] Step 3–5: wire the engine's voice queue, pass, commit.

### Task 11: Verify and open PR 1

- [ ] `node --test` (about four minutes) and `npm run build` pass.
- [ ] Play in the preview: a full day, a wrong then right answer, a twice-wrong answer, a purchase, a reload; 375×812 and iPad both ways; dark theme; console clean.
- [ ] Push, open the PR (not merged), say what was played and what wasn't (a real iPad).
