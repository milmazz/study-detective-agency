# Biscuit's Bake Sale Stand: design

A practice game for my kid's 4th-grade Decimal Test 2, Monday, December 14,
2026. Dottie's Decimal Bake Sale (`games/math/decimal-bake-sale.html`) stays the
study page: a lesson, a video and 18 fixed questions. This is the second page,
where the maths is the play. She runs the bake sale stall with Biscuit the
puppy, and every customer brings one job. Tips buy outfits for Biscuit and
decorations for the stall, which is what she chases in games like this.
Written 2026-12-05 from a settled brief.

## Why

She learns best from games where the maths is the play, and rewards keep her
coming back. The reward here is dressing Biscuit and decorating the stall. The
test is nine days away, so it ships in two pull requests: a playable game
first, then more to chase.

## Goals

- **A sale day is 8 customers.** Each brings one job. No timer, no lives, no
  game over: customers wait happily.
- **Seven jobs in five skills.** Every question shape in the study guide
  (s1 to s15 in `decimal-bake-sale-content.js`) can be reached through at
  least one job:

  | Job | Skill | What she does | Guide shapes |
  |---|---|---|---|
  | Ring it up | add and subtract | Types the total of 2 or 3 menu items on the register | s2, s3, s7 |
  | Check Biscuit's tape | add and subtract | Picks the two right (or the two wrong) sums on his tape | s5, s17, s18 |
  | Make change | money | Taps bills and coins into the customer's hand | s13, s15 |
  | Count the payment | money | Types what a pile of money is worth, or picks who has the most | s11, s13 |
  | Bigger orders | multi-step | Two-step stories: tip then change, earned minus spent, the pitcher, two true statements | s1, s4, s6, s14 |
  | Stock the shelf | compare and order | Puts price tags or cookie weights in order | s9, s16 |
  | Fill the trays | models | Grids, strips and blocks as trays of treats | s8, s10, s12 |

- **A planned mix.** 2 add and subtract, 2 money, 1 multi-step, 1 compare and
  order, 1 models, and 1 free slot. The free slot goes to a job type she
  missed, or to any job. More missed types replace the second add-and-subtract
  job, then the second money job. A day never loses its only job of a skill.
  What doesn't fit waits for the next day.
- **Gentle start.** Day 1's first customer is a small two-item order.
  Everything is at test level by day 2.
- **Wrong answers.** A first wrong answer gets a hint from Biscuit and a second
  try. A second wrong answer shows the worked answer (column work with the
  points lined up, for sums), then the day goes on. A missed job type comes
  back later the same day and early the next day.
- **Rewards.** Each sale goes into the fundraiser jar, the day's progress bar.
  Each customer leaves a tip: most for a first try, some for a second try, a
  little even when the answer was shown. Tips are never taken away. The day
  ends with a receipt that doubles as a parent's report; the last five are kept
  under "Past days". Between days she visits the shop: outfits for Biscuit
  (hat, neckwear, glasses, apron) and stall decorations (awning, bunting,
  lights, tablecloth, sign), one per slot, shown on Biscuit and the stall
  during play. Prices are decimals; each purchase prints a small register tape
  (tips − price = left) that she doesn't have to solve.
- **Saving.** Tips, items owned and worn, days done, missed job types, the
  last five receipts and the day in progress save in `localStorage` under one
  key, `bake-sale-stand-v1`. A "Start over" button asks first.

## Non-goals

- Any change to how the Bake Sale page works or looks. Its only change is one
  link under the quiz start, and two helpers it already has become exports.
- Accounts, a timer, a leaderboard, free placement of decorations.
- New runtime dependencies.

## Anti-goals (failure even if it works)

- Wrong maths. A float slip (0.1 + 0.2) marking a right total wrong, an answer
  missing from its choices, a pick-two with three right answers, a "wrong"
  slip on Biscuit's tape that happens to be right.
- Punishment: losing tips, a game over, a customer who leaves angry.
- A hint that sends her to another page, or a job that needs something the
  game hasn't shown.
- Voices talking over each other, sound before the first tap, or a line that
  is only heard and never shown.
- The iPad keyboard covering the stall, Space scrolling the page, or a held
  Enter skipping a worked answer.
- Anything copied from an existing game: names, characters, art or look.

## Constraints

- All money and decimal arithmetic is done in whole hundredths (cents), never
  floats.
- Every generator takes a random function (`r = Math.random`) so tests can
  seed it.
- Choices are shuffled each time with the answer key remapped, as `mixed()`
  does in `night-flight-content.js`. Lists with a natural order (sizes of an
  ordered list, the trays A to E) stay in order.
- Typed answers accept `4.5`, `4.50`, `$4.50`, `.75` and `4,50`.
- No problem repeats a study-guide or Bake Sale quiz number: none of a
  generated problem's given numbers is a non-whole amount printed in the guide
  or the quiz (thresholds included).
- Never the kid's name: not in files, storage keys, customer names or text.
- The key for the voice service never goes into the repo, the page or any
  output. Audio is made ahead of time, like Night Flight's.

## Approaches

- **A. Its own engine, in Night Flight's layout (chosen).** An engine module
  for the screens, input, audio and saving; a pure problems module for the
  generators and the day planner; a pure progress module for tips, shop and
  saves; an art module; one tuning file. The job panel borrows the quiz
  engine's option, sort and order styles, so it looks like the rest of the
  site, and the problems module can be tested without a DOM.
- **B. Run the jobs on `bonus-quiz.js`.** It has the pick-one, pick-two,
  order and typed widgets already, but it is built around a numbered fixed
  quiz with one save key, has no keypad, no make-change tray and no hint loop
  that hands out tips. Bending it risks the five pages that use it.
- **C. A canvas scene.** Nothing here moves fast enough to need it, and the
  site's art is SVG strings that read in both themes.

## How it's built

- `games/math/bake-sale-stand.html`: one inline module script,
  `BakeSaleStand.start(STAND)`.
- `assets/css/bake-sale-stand.css`: `@import`s `bonus.css`, uses the Bake Sale
  palette in light and dark. The stall scene keeps fixed daytime colours in
  both themes (as Night Flight's sky is always night).
- `assets/js/bake-sale-stand-tuning.js`: every number that sets the feel:
  customers per day, the day's mix, tips, the day-end bonus, shop prices,
  receipts kept, waits between lines, gift odds (PR 2).
- `assets/js/bake-sale-stand-problems.js`: the seven jobs, their generators,
  answer reading and grading, the worked answers, and the day planner. Pure.
- `assets/js/bake-sale-stand-progress.js`: the shop catalogue, tips, buying,
  wearing, the receipt, and reading a save safely. Pure.
- `assets/js/bake-sale-stand-art.js`: Biscuit with four outfit layers, the
  stall with five decoration slots, customers, the jar and the shop items.
- `assets/js/bake-sale-stand.js`: the engine. `start(content, opts)`;
  `opts.timeScale` scales every wait, so page tests run in milliseconds.
- `assets/js/bake-sale-stand-content.js`: what the page hands the engine (the
  problems, progress and tuning bundled, plus the storage key).
- `assets/js/bake-sale-stand-voice.js` and `assets/audio/bake-sale-stand/`:
  written by `tools/game-audio/bake-sale-stand/gen.py` from `lines.py`.

Reused, not copied: `bunSVG` and `G` from `decimal-bakery-content.js`; `H`
(grids, strips, blocks, bills, purses) and `columnWork` from
`decimal-bake-sale-content.js`, where `H` becomes an export. `pupSVG` stays as
it is; the game draws its own Biscuit from the same shapes, with the chef hat
as the default hat.

### The jobs in detail

Numbers follow the guide's sizes. "Given" numbers avoid the guide's and the
quiz's.

- **Ring it up.** The day's menu board has six treats; at least two prices end
  in a zero ($2.50) and at least two don't ($0.75). A customer orders two or
  three things, sometimes two of the same. At test level the total needs at
  least one regroup. She types the total on the register's keypad.
- **Check Biscuit's tape.** Four sums and differences, each mixing a number
  with one decimal place (or none) and one with two. Two are right; two carry
  one of his slips: lining up the last digits (2.7 + 1.35 = 1.62) or not
  regrouping (adding without carrying, or taking the smaller digit from the
  bigger). Each wrong slip is checked to really be wrong. She picks the two
  right ones or the two to fix.
- **Make change.** An order of $0.26 to $19.74, paid with a $5, $10 or $20
  bill, with change under $10. She taps $5, $1, 25¢, 10¢, 5¢ and 1¢ into the
  customer's hand; any combination worth the change is right. The hand lists
  what is in it but never the total.
- **Count the payment.** Type the value of a pile of bills and coins; or pick
  which of three customers has the most (the one with the fewest coins may
  win); or count a pile, then what is left after a purchase (s13); or what was
  spent from $20 (s15).
- **Bigger orders.** Order plus tip, then change from the bill they pay with
  (s1); earned minus two costs; the pitcher (s4, three choices: the answer,
  the first step only, and a regrouping slip); two true statements about four
  prices (s6: totals, pair sums, and "more than A and B combined").
- **Stock the shelf.** Four price tags (two tie until the tenths) or four
  cookie weights of the 3.07, 3.17, 3.7, 3.71 kind; least to greatest or
  greatest to least, tapped in order.
- **Fill the trays.** Pick the two trays that hold at least a given amount
  (strips and grids, one sitting just below); pick two numbers that fit the
  gap in a row of ordered grids; pick the block model that is wrong (not less
  than the target).

Hints name what to do on this job only. The worked answer for a sum or
difference is the column work (the points lined up, zeros filled, each
regroup said), built from `columnWork`.

### The day planner

`planDay(missed, day, r, owed)` builds eight slots: the seven jobs plus the
free slot. `missed` is the list of job types she missed, oldest first. Up to
three missed types open the day. The last of them takes the free slot (it is
on twice); each one before it uses that job's own slot, moved to the front. So
a day with missed types still has all seven jobs. The rest wait. Day 1's first
slot is the gentle Ring it up. The day's one doubled job has its second turn
last.

A miss today (anything but a first-try answer) brings that job type back at
least two customers later. It takes the slot of a job that is on twice that
day; with none left, a later slot whose skill is on twice and that isn't
already a comeback. So one miss in a day costs no job, and a second one can
cost one. A job the day never got to is `owed`: it comes first the next day,
and that day's comebacks leave it alone. A job is taken off the missed list by
a first-try answer.

(Changed after the review of the first build: before, a second and third
missed type replaced Check Biscuit's tape and Count the payment, and a
comeback could push out Make change, so days with mistakes lost those jobs.)

### Rewards and numbers (tuning, my call)

- Tips: 85¢ first try, 45¢ second try, 20¢ shown; a $1.00 day-end bonus.
  The worst day is $2.60 and a typical one about $6.
- Shop, PR 1 (4 + 4): strawberry beret $2.35, polka-dot bow tie $3.10, star
  sunglasses $4.65, rainbow apron $6.80; heart bunting $2.80, twinkle lights
  $3.95, mint striped awning $5.45, glitter sign $7.25. The beret is
  affordable after any first day.
- PR 2 brings each shelf to 8 (a tablecloth among them) and adds 4 gift-only
  items.

### Screens

The stall scene is on top: the awning, sign, bunting, lights and tablecloth,
Biscuit behind the counter in his outfit, the customer in front, the
fundraiser jar to one side. Under it, the counter panel holds the job:
the customer's speech bubble, the prompt, the figure and the answer widget.
The start, receipt, shop and past-days screens replace the counter panel. The
top bar holds a link back to the Bake Sale, the tip jar and Sound.

### Sound

About 25 fixed lines from Dottie (`FGY2WhTYpPnrIDTdsKH5`) and Biscuit
(`mdzEgLpu0FjTwYs5oot0`), the Bake Sale video's voices: welcome, hints,
cheers, shop and end of day. Customers' orders change each time, so they are
speech bubbles, not audio. Sound effects: door bell, register, coins, cheer.
Lines play one at a time with a short pause between them, nothing plays
before the first tap, every line is also on screen, and it all works muted.
iPad: `navigator.audioSession.type = 'playback'` and resume from any
non-running state, as `night-flight.js` does.

## Two pull requests

- **PR 1, the playable game (by Tuesday, December 8).** All seven jobs with
  generators and tests, the hint and worked-answer loop, the jar, tips, the
  receipt, saving, a 4 + 4 shop, sound last, and the wiring: a homepage card,
  the link from the Bake Sale page, the README.
- **PR 2, more to chase.** The shop at 8 + 8, gift boxes (about one day in
  three, never two days running, numbers in the tuning file) with 4 items the
  shop doesn't sell, and the voices if they slipped from PR 1.

## PR 2 details (my calls, please check)

**Eight more shop items.** Their prices sit in the old range ($2.35 to $7.25), and every price in the shop differs from the others:

| Shelf | Slot | Item | Price |
|---|---|---|---|
| Biscuit | hat | Cupcake hat | $5.90 |
| Biscuit | neckwear | Striped scarf | $3.60 |
| Biscuit | glasses | Round specs | $2.95 |
| Biscuit | apron | Cherry apron | $4.05 |
| Stall | tablecloth | Gingham tablecloth | $4.80 |
| Stall | bunting | Rainbow flag bunting | $3.35 |
| Stall | lights | Paper lanterns | $6.15 |
| Stall | awning | Lemon striped awning | $5.70 |

**Four gifts the shop never sells:**
- Golden crown (hat)
- Best Helper medal (neckwear)
- Sparkle tablecloth (tablecloth)
- Balloon garland (bunting)

The shop shows them on a third shelf, "Gifts", as a "?" until she finds each one.

**Gift days.**
- At the start of each day there is a 34% chance (`TUNING.gift.chance`) that a mystery customer comes.
- It never happens on the day right after a gift day, and never once every gift is hers.
- The mystery customer is one of customers 2 to 7, with a normal job.
- After the job, however it went, they leave a gift box. She opens it with its own button, and the item is hers at once. A reload can neither lose it nor give it twice.
- Because a gift day blocks the next day, gift days come out at a bit over one in four. That fits "about one day in three, never two days in a row".

## Done means

- Generators run a few hundred seeded times each with the answer re-worked in
  whole cents: the answer is among the choices exactly once, pick-two jobs have
  exactly two right answers, numbers stay in range, no given number is a guide
  or quiz number.
- Day plans have the mix, every skill present however many types were missed,
  and a missed type comes back.
- Tips, shop arithmetic and save round-trips are tested.
- Page tests (through `test-support/load-game.js`) run in well under a second
  each.
- Played in the preview before each PR: a full day, a wrong then right answer,
  a twice-wrong answer, a purchase and a reload that keeps progress; phone and
  iPad sizes checked.

## Calls I made (please check)

1. **"Missed" means anything but a first try**, as in Night Flight.
2. **Tips and prices** as listed above, all in the tuning file.
3. **The day in progress is saved** after each customer, so a reload picks up
   at the next customer. The day keeps a seed, so a reload mid-job brings back
   the same customer with the same numbers, and a first miss is saved, so it
   comes back as the second try (changed after the review: a reload used to
   deal a new job with two fresh tries).
4. **The register reads the real keyboard** anywhere on the page while a
   register job is open, so no text box pulls up the iPad keyboard.
5. **A shown worked answer moves focus to its heading**, not to the Next
   button, so a held key can't skip it.
6. **"Start over" asks with a second button on the page** rather than the
   browser's `confirm()`.
7. **Customers are animals** (a fox, a bear, a frog...) with ordinary pet
   names; none is a person's name from the guide.
