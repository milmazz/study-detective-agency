# Night Flight Full Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Full screen button that makes Nova's Night Flight fill the screen (the browser's real full screen where it exists, a page mode where it doesn't), and a "How to play" that folds away after her first finished flight.

**Architecture:** One class, `bigsky`, on `<html>` sets the whole full-screen layout in CSS. The engine adds a small "full screen" section that puts the class on and off and, where the browser offers it, asks for real full screen on the whole page (the fact card and the celebration live outside the sky, so the sky alone can't be the full-screen element). The engine already re-lays the sky out on any size change (`ResizeObserver` at `night-flight.js:199`), so the game itself needs no change. "How to play" becomes a `<details>` the engine opens or closes at start.

**Tech Stack:** Plain ES modules, CSS, `node --test`, jsdom (`test/dom.test.js`), Vite. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-06-night-flight-full-screen-design.md`

## Global Constraints

- No change to flying, the dangers, the stops, the questions or saved progress (`night-flight-v1` keeps its shape; full screen is not saved).
- Leaving full screen always works: the button, Esc, or the system's own way out, and the page goes back exactly to how it was.
- Sideways is the shape it's built for. Upright, the sky is square across the width, never taller than wide (a taller sky crops Nova off the left edge).
- Nothing under the iPhone notch or home bar: every edge of the full-screen sky respects `env(safe-area-inset-*)` (the page already has `viewport-fit=cover`).
- Works with keyboard and screen reader: the button is a real `<button>` whose `aria-label` says what it will do ("Full screen" / "Leave full screen").
- Never write the kid's name in any file, commit or PR text.

## Review Focus

1. **The browser refuses real full screen, or has none (Safari on iPhone, jsdom).** The page mode alone must still turn on. Test in Task 2.
2. **She leaves real full screen with Esc or a system gesture, not the button.** `bigsky` must come off and the label go back to "Full screen". Test in Task 2.
3. **A stop opens while in full screen.** The fact card and question must show above the sky and scroll; the "Next" and answer buttons must be reachable. Test in Task 2 (lands and answers in `bigsky`); look in Task 3.
4. **The shake on a bump.** `.stage.bumped` animates `transform`; the full-screen sky must not be positioned with `transform`, or every bump jumps it. Pinned by a CSS test in Task 2.
5. **A Space or a tap on the new button mid-flight.** Space on the button presses it (it's a button) and a mouse click hands focus back to the sky, as Sound already does (`night-flight.js` mute handler). Test in Task 2.

---

### Task 1: "How to play" folds away after her first flight

**Files:**
- Modify: `games/science/night-flight.html` (the `<section class="nfabout" id="howto">` block), `assets/css/night-flight.css` (`.nfabout` rules near line 204), `assets/js/night-flight.js` (`start()`, near the other one-time setup such as `drawMute()`)
- Test: `test/dom.test.js` (after the existing Night Flight tests; use `openFlight`, `nfSave`)

**Interfaces:**
- Produces: `#howto` is a `<details class="nfabout" id="howto" open>` whose `<summary>` holds the existing `<h2>How to play</h2>`. The stage's `aria-describedby="howto"` stays.

- [ ] **Step 1: Write the failing tests**

```js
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
```

- [ ] **Step 2: Run** `node --test test/dom.test.js`. Expected: the two new tests FAIL (`tagName` is `SECTION`).
- [ ] **Step 3: Make it a `<details open>`, and in `start()` set `$('#howto').open = !(S.runs > 0 || S.run)`.** Style the summary so it reads as the heading it was, with a ▸ / ▾ marker, a 44px tap target, and the default marker hidden (`summary::-webkit-details-marker{display:none}` and `list-style:none`).
- [ ] **Step 4: Run** `node --test test/dom.test.js test/bonus-pages.test.js`. Expected: PASS.
- [ ] **Step 5: Commit** `"Night Flight: How to play folds away after her first flight"`

---

### Task 2: The Full screen button and the `bigsky` layout

**Files:**
- Modify: `games/science/night-flight.html`, `assets/css/night-flight.css`, `assets/js/night-flight.js` (a new "full screen" section after the "pause" section, near line 455)
- Test: `test/dom.test.js`, `test/night-flight.test.js`

**Interfaces:**
- Produces in the page:
  - `<button type="button" class="hudbtn fsbtn" id="fsBtn" aria-label="Full screen">` as the **first** child of `.ctrls` (before Pause). Its content is an inline SVG icon (four corner brackets pointing out; pointing in while full), `aria-hidden="true"`. Not an emoji or `⛶`: that glyph is missing from some iPad fonts.
  - `<p class="turntip" id="turnTip" aria-hidden="true">📱↻ Turn sideways for a bigger sky</p>` right after the stage, inside `<main>`. Shown by CSS only.
- Produces in the engine: `document.documentElement.classList` has `bigsky` exactly while full screen is on.

**Behaviour to build (engine):**

1. `toggleFull()`, on `#fsBtn` click:
   - Turning on: add `bigsky`, set the button's label to "Leave full screen" and its icon to "in". Then, if `documentElement.requestFullscreen || documentElement.webkitRequestFullscreen` exists, call it; a thrown error or a rejected promise is caught and ignored (the page mode stays on).
   - Turning off: if `document.fullscreenElement || document.webkitFullscreenElement`, call `document.exitFullscreen || document.webkitExitFullscreen`; either way remove `bigsky` and set the label back to "Full screen".
2. On `fullscreenchange` and `webkitfullscreenchange`: when no element is full screen any more and `bigsky` is on, take it off (same as turning off, without calling exit again). This is how Esc and the system gesture leave.
3. A mouse click on the button mid-flight (`e.detail > 0 && flying()`) gives focus back to the stage, as the Sound button's handler does.
4. Esc handling in the existing keydown listener is unchanged: it still pauses mid-flight. (In real full screen the browser takes Esc to leave; `fullscreenchange` covers that.)

**Behaviour to build (CSS, all under `html.bigsky`):**

- `body` doesn't scroll (`overflow:hidden`); `#howto` and the `.home-link` and `.nftitle` in the top bar are hidden.
- `.stage` is `position:fixed`, `z-index:10`, no border radius, no border, no margin, inside the safe areas: `left: env(safe-area-inset-left)`, `right: env(safe-area-inset-right)`, `top: env(safe-area-inset-top)`, `bottom: env(safe-area-inset-bottom)` (each `, 0px` fallback), `height:auto`. Page background behind it is the night colour (`--night2`).
- `@media (orientation: portrait)`: the stage is square across the width, centred vertically **without `transform`** (the bump animation owns `transform`): `bottom:auto; height: min(100vw, 100dvh); top: calc(50% - min(100vw, 100dvh) / 2)`. `.turntip` shows, fixed under the sky near the bottom of the screen, small, non-interactive. In landscape `.turntip` is never shown.
- The top bar becomes a small overlay inside the sky: `position:fixed`, `z-index:30` (above the sky at 10, below `.stop` at 40), top-centred (`top: calc(env(safe-area-inset-top, 0px) + 8px)`, `left:50%`, `transform:translateX(-50%)`), no background or border, so only the score pill (with the streak pill) and the Sound button show, as compact pills.
- `.stop` top padding drops to `calc(env(safe-area-inset-top, 0px) + 12px)`: there's no header to clear.
- `.fsbtn` is a square `.hudbtn` (44 × 44 minimum) and shows in and out of `bigsky`.

- [ ] **Step 1: Write the failing tests** in `test/dom.test.js`

```js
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
  const win = openFlight(t, { setup(w) { w.document.documentElement.requestFullscreen = () => Promise.reject(new Error('no')); } });
  click(win, fsBtn(win.document));
  await wait(20);
  assert.equal(big(win), true);
});

test('Night Flight: leaving the browser’s full screen another way (Esc, a swipe) leaves the big sky too', { skip }, async (t) => {
  let exits = 0;
  const win = openFlight(t, { setup(w) {
    const d = w.document;
    d.documentElement.requestFullscreen = () => { Object.defineProperty(d, 'fullscreenElement', { value: d.documentElement, configurable: true }); return Promise.resolve(); };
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
```

And in `test/night-flight.test.js`:

```js
test('full screen: the big sky is never placed with transform, which the bump shake owns', () => {
  const css = fs.readFileSync(path.join(ROOT, 'assets/css/night-flight.css'), 'utf8');
  const rules = [...css.matchAll(/([^{}]*\.bigsky[^{}]*\.stage[^{}]*)\{([^}]*)\}/g)];
  assert.ok(rules.length, 'no .bigsky .stage rule');
  for (const [, sel, body] of rules) assert.doesNotMatch(body, /(^|;)\s*transform\s*:/, sel);
  assert.match(css, /safe-area-inset-left/);
  assert.match(css, /safe-area-inset-right/);
});
```

- [ ] **Step 2: Run** `node --test test/dom.test.js test/night-flight.test.js`. Expected: the new tests FAIL (`#fsBtn` is null; no `.bigsky .stage` rule).
- [ ] **Step 3: Add the button, the tip and the engine section; then the CSS above.** Update the engine's header comment with one sentence on full screen, and the "How to play" list with one line: "**Full screen:** the corners button makes the sky fill the screen. On a phone, turn it sideways."
- [ ] **Step 4: Run** `node --test`. Expected: PASS, whole suite. Then `node --test test/dom.test.js` twice more: PASS both times.
- [ ] **Step 5: Commit** `"Night Flight: a Full screen button, built for playing sideways"`

---

### Task 3: Look at it (coordinator)

- [ ] **Step 1:** `npm run build`. Expected: no errors.
- [ ] **Step 2:** In the browser preview, at 844 × 390 (iPhone sideways), 390 × 844 (upright), 1180 × 820 and 820 × 1180 (iPad): turn full screen on from the start screen and mid-flight; check the HUD, score, Sound, the four buttons and Nova all show, nothing is cut off, the tip shows only upright, a stop and its question fit or scroll, and leaving puts the page back. Clean console. Screenshots of sideways and upright.
