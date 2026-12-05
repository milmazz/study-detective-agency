# Biscuit's Bake Sale Stand, PR 2 (more to chase) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fill both shop shelves to 8 items each (a tablecloth among the new ones), and add gift boxes: about one day in three, never two days in a row, a mystery customer leaves one of 4 items the shop doesn't sell.

**Architecture:** This plan builds on PR 1's modules and adds no new ones. Prices and gift odds go in `bake-sale-stand-tuning.js`. The catalogue, the gift roll and the save fields go in `bake-sale-stand-progress.js`, which stays pure. Drawings go in `bake-sale-stand-art.js`. The gift customer and the opening of the box go in the engine. Two new voice lines come from the same `gen.py`.

**Tech Stack:** As in PR 1: plain ES modules, Vite, `node --test`, jsdom page tests through `test-support/load-game.js`, ElevenLabs audio made ahead of time.

**Spec:** `docs/superpowers/specs/2026-12-05-bake-sale-stand-design.md` (the "PR 2" lines, plus a short "PR 2 details" section this plan's Task 1 adds with the calls below).

**Branch:** `bake-sale-stand-gifts`, cut from `bake-sale-stand` while PR 1 is open. Rebase it onto `main` once PR 1 merges.

## Global Constraints

Everything in PR 1's Global Constraints still holds. In particular:
- Whole cents everywhere.
- Every random choice takes `r = Math.random`.
- Never write the kid's name anywhere.
- The ElevenLabs key never enters the repo, the page or any output.
- One storage key, `bake-sale-stand-v1`.
- Touch targets ≥ 44 px.
- Every spoken line is also on screen.
- The game works fully muted.

In addition:
- A save from PR 1 loads unchanged. New fields default when missing; nothing a player owns is lost.
- Gift items are never for sale. `buy()` refuses them like an unknown id.
- Gift odds live in the tuning file: `gift: { chance: 0.34, items: [...] }`. The chance is applied per day, and never on the day after a gift day.

## The calls (my call; listed in the design doc's PR 2 details)

New shop items. The old shop's prices run from $2.35 to $7.25; the new ones fall in that range and add more prices with a zero in the tenths or the hundredths:

| Shelf | Slot | id | Name | Price |
|---|---|---|---|---|
| outfit | hat | cupcake-hat | Cupcake hat | $5.90 |
| outfit | neckwear | scarf | Striped scarf | $3.60 |
| outfit | glasses | round-specs | Round specs | $2.95 |
| outfit | apron | cherry-apron | Cherry apron | $4.05 |
| stall | tablecloth | gingham-cloth | Gingham tablecloth | $4.80 |
| stall | bunting | flag-bunting | Rainbow flag bunting | $3.35 |
| stall | lights | lanterns | Paper lanterns | $6.15 |
| stall | awning | lemon-awning | Lemon striped awning | $5.70 |

Gift-only items (the shop shows them on a third shelf, "Gifts", as "?" until found):

| Slot | id | Name |
|---|---|---|
| hat | crown | Golden crown |
| neckwear | medal | Best Helper medal |
| tablecloth | sparkle-cloth | Sparkle tablecloth |
| bunting | balloons | Balloon garland |

The gift day:
- At the start of each day, `rollGift(save, r)` decides whether the day has a gift. It returns `{ at, id }` or `null`.
- It returns `null` when the previous day was a gift day (`save.lastGiftDay === save.days`), when every gift is owned, or when `r() >= chance`.
- Otherwise `at` is a random customer slot from 2 to 7 (never the first or the last), and `id` is a random unowned gift.
- The gift customer is a normal customer with a normal job. After their job is done, whatever the result, a gift box appears under the tip line: "🎁 Ziggy left a gift box!" and a button "Open it".
- Opening shows the item and a "Put it on" button. The item is owned at once, so a reload can't lose it.
- The save gets `lastGiftDay` (days count when the gift came). `today.gift = { at, id, opened }` keeps a day in progress honest across a reload.

---

### Task 1: Design note, tuning and catalogue

**Files:** Modify `docs/superpowers/specs/2026-12-05-bake-sale-stand-design.md` (a "PR 2 details" section with the two tables and the gift-day rules above), `assets/js/bake-sale-stand-tuning.js`, `assets/js/bake-sale-stand-progress.js`; Test `test/bake-sale-stand.test.js`

**Interfaces:**
- Produces: `TUNING.prices` with 16 entries. `TUNING.gift = { chance: 0.34 }`. `CATALOG` entries gain `gift: boolean`. `GIFTS: string[]` (the 4 gift ids). `buy()` refuses a gift id with `reason: 'unknown'`. `wear()` accepts an owned gift.

- [ ] Step 1: tests.
  - Each shelf has 8 priced, non-gift items.
  - The stall shelf has a tablecloth.
  - Every price is whole cents between 200 and 800, and no two prices are the same.
  - `GIFTS` has 4 ids, none with a price.
  - `buy(save, 'crown')` refuses and leaves the save unchanged.
  - `wear` of an owned `crown` puts it in the hat slot.
- [ ] Step 2: run `node --test test/bake-sale-stand.test.js`, expect failures.
- [ ] Step 3: implement.
- [ ] Step 4: tests pass.
- [ ] Step 5: commit.

### Task 2: The gift roll and the save

**Files:** Modify `assets/js/bake-sale-stand-progress.js`; Test `test/bake-sale-stand.test.js`

**Interfaces:**
- Produces:
  - `rollGift(save, r) -> { at, id } | null`
  - `takeGift(save, id) -> save` (adds to owned; never touches tips)
  - `newSave()` gains `lastGiftDay: -1`
  - `loadSave` keeps a valid `lastGiftDay` (an integer ≥ -1, else -1) and a valid `today.gift` (`at` 0–7, `id` in `GIFTS`, `opened` boolean, else dropped)
  - `finishDay` sets `lastGiftDay` when `today.gift` was set

- [ ] Step 1: tests.
  - Seeded 3000 days, simulated with `finishDay`: the gift-day share is between 0.22 and 0.34. The share sits below `chance` because a day after a gift day can't roll.
  - No two gift days in a row.
  - `at` is always 1 to 6 (0-based), never the first or last customer.
  - Never a gift the save already owns. `null` once all 4 are owned.
  - `takeGift` twice keeps one copy.
  - A PR 1 save (no `lastGiftDay`, no `today.gift`) loads with `lastGiftDay: -1` and its items intact.
  - A save with `today.gift.id = 'nope'` drops the gift and keeps the day.
- [ ] Step 2: run and watch them fail.
- [ ] Step 3: implement.
- [ ] Step 4: pass.
- [ ] Step 5: commit.

### Task 3: Art for 8 new shop items and 4 gifts

**Files:** Modify `assets/js/bake-sale-stand-art.js`; Test `test/bake-sale-stand.test.js`

**Interfaces:**
- Produces:
  - `biscuitG` draws the new outfit pieces as `<g data-worn="id">`.
  - `stallSVG` draws the new decorations as `<g data-part="id">`. A worn tablecloth replaces `plain-cloth`.
  - `itemSVG(id)` has an `ICON_BOX` for all 21 ids.
  - `giftBoxSVG()`

- [ ] Step 1: tests.
  - For every CATALOG id with a slot on Biscuit, `biscuitSVG({[slot]: id})` contains `data-worn="id"`.
  - For every stall id, `stallSVG({[slot]: id})` contains `data-part="id"`, and a worn tablecloth leaves no `plain-cloth`.
  - `itemSVG(id)` is a non-empty `<svg` with a 4-number viewBox for every id.
- [ ] Step 2: fail.
- [ ] Step 3: draw.
- [ ] Step 4: pass.
- [ ] Step 5: check every new icon and worn piece in the preview, light and dark, at phone size. The icon box must not cut the drawing.
- [ ] Step 6: commit.

### Task 4: The shop's third shelf and the gift customer in the engine

**Files:** Modify `assets/js/bake-sale-stand.js`, `assets/css/bake-sale-stand.css`; Test `test/dom.test.js`

**Interfaces:**
- Consumes: `rollGift`, `takeGift`, `GIFTS`, `giftBoxSVG`
- Produces:
  - `#giftBox` with `#openGift` after the gift customer's job
  - `.item.gift` cards on a "Gifts" shelf ("?" and "Found on a gift day" until owned)
  - `opts.rollGift` test hook (forces a gift day)

- [ ] Step 1: page tests.
  - With a forced gift at customer 3: after customer 3's job, whether right or shown, `#openGift` appears. Opening it adds the gift to the save and shows a wear button.
  - Wearing it shows it on the stall art.
  - A reload before opening still offers the box.
  - A reload after opening doesn't offer it again.
  - The receipt has one line "🎁 A mystery customer left a gift box."
  - With no gift day, there's no `#openGift` all day.
  - The shop lists 8 + 8 buyable items and 4 gift cards. A gift card has no Buy button.
- [ ] Step 2: fail.
- [ ] Step 3: implement.
  - `openDay` calls `rollGift` (or `opts.rollGift`) once and stores the result in `today.gift`.
  - `finish()` shows the box when `i === today.gift.at`.
  - The Next button stays usable; the box is optional, and an unopened box is still offered on the start screen and the receipt.
- [ ] Step 4: pass.
- [ ] Step 5: commit.

### Task 5: Gift voice lines, docs, full checks and PR

**Files:**
- Modify `tools/game-audio/bake-sale-stand/lines.py`
- Run `gen.py`. It writes `assets/audio/bake-sale-stand/*.mp3` and `assets/js/bake-sale-stand-voice.js`
- Modify `README.md` and `tools/game-audio/README.md`
- Test `test/bake-sale-stand.test.js` (the existing check that every named line has its file)

- [ ] Step 1: add `d_gift` (Dottie: "Ooh, a mystery customer left a gift box!") and `b_gift` (Biscuit: "Woof! Is that for me? Let's open it!").
  - The engine names them. The test fails until the files exist.
- [ ] Step 2: run `fish -c 'python3 tools/game-audio/bake-sale-stand/gen.py'`, then `--trim`. If the key is missing, ask the user to run it.
- [ ] Step 3: tests pass.
- [ ] Step 4: update the README: the shop's 8 + 8 and gift boxes.
- [ ] Step 5: run the full suite (`npm test`) and `npm run build`, both green.
- [ ] Step 6: play in the preview:
  - a forced gift day
  - buying one new item from each shelf
  - wearing the gift
  - a reload
  - phone size, and iPad both ways
- [ ] Step 7: commit, push, open PR 2 against `bake-sale-stand` (or `main` if PR 1 has merged). Do not merge.

## Review Focus

1. A PR 1 save that has a day in progress: it must load and finish that day with no gift and no error. Tested in Task 2 (loadSave) and Task 4 (reload).
2. The gift customer is also a missed-job comeback (the comeback rewrites that slot's job): the box still appears and the day still ends. Task 4 forces `at` on a comeback slot.
3. Every gift is owned: `rollGift` returns null forever and the Gifts shelf shows all four. Tested in Task 2.
4. A held Enter on the Next button right after the gift customer's job must not open the box or skip it. The box keeps its focus rules: Next stays focused, and the box is opened by its own button. Tested in Task 4.
5. A reload between the gift customer's job and opening the box must not lose the gift or give it twice. Tested in Task 4.
