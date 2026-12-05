# Nova's Night Flight: a flight that gets harder

A small change to Nova's Night Flight
(`docs/superpowers/specs/2026-12-04-night-flight-design.md`). Draft
2026-12-05, waiting for approval.

## Why

My kid enjoys the game but got bored about halfway through a run: every leg
feels the same. Today the only thing that changes across the eight legs is
that clouds come a little more often. She asked for something that goes after
the owl.

## Goals

- Each leg is noticeably harder than the one before, and new things appear
  partway through the run, so the second half has surprises.
- There's something to protect: flying cleanly earns more, and getting caught
  costs something she cares about.
- She can lose stars and moonlight, but never the run. A run is still exactly
  eight legs and always ends in the celebration.

## Non-goals

- Any change to the stops, fact cards, questions or the fact picker.
- Difficulty settings or a menu. The ramp is the same for every run.
- New voice lines.

## Anti-goals

- A game over, a restart, or a leg cut so short that it feels like a
  punishment.
- An unfair hit: every new danger gives a warning she can see, and can always
  be dodged with the one button.
- A predator that doesn't belong in a night sky (a hawk or an eagle). The
  dangers are sky things.
- The flying getting hard enough to put her off reaching the questions.
  **Land now** stays.

## Approaches

- **A. A ramp plus new dangers by leg (chosen).** Speed climbs every leg, and
  two new dangers arrive in the second half. It answers the boredom directly:
  the game changes, not just the numbers.
- **B. Numbers only.** Faster scroll and more clouds, nothing new. Much less
  work, but leg 8 is still the same game as leg 1, only quicker.
- **C. A fail state.** Getting caught ends the leg or the run. It gives real
  stakes, but breaks the first design's promise that she's never sent back,
  and puts a wall between her and the questions.

## The design

Legs are numbered 1 to 8.

**1. The sky speeds up.** The scroll speed grows by about 7% a leg, so leg 8
is about one and a half times leg 1. A leg still lasts about a minute.

**2. Shooting stars, from leg 3.** A glow appears at the right edge at Nova's
height for about a second, then a shooting star streaks straight across at
that height. She dodges by moving up or down. A hit costs the same moonlight
as a cloud bump. They come about every 9 seconds on leg 3 and about every 5
seconds on leg 8.

**3. The storm cloud, from leg 5.** A small grumpy storm cloud comes in from
the right, slower than the other clouds, and drifts toward Nova's height as it
comes. It turns more slowly than she does, so a late change of height shakes
it off. If it catches her it steals up to 5 stars from her score (never below
zero) and shows "−5 ⭐". Only one is on screen at a time.

**4. Star streaks.** Every 10 stars caught in a row without being hit raises
a multiplier: ×2, then ×3 at most. Any hit (cloud, shooting star or storm
cloud) sets it back to ×1. The multiplier shows next to the score.

**5. A heads-up.** At takeoff on legs 3 and 5, a short banner names the new
danger ("Watch out: shooting stars!"). It's also announced to a screen
reader.

What a run looks like:

| Legs | What's in the sky |
|---|---|
| 1–2 | Stars and clouds, as today |
| 3–4 | Faster, plus shooting stars |
| 5–6 | Faster again, plus the storm cloud |
| 7–8 | Fastest, with everything, coming more often |

Fair play, kept from the first design: the star lane is always reachable; the
grace time after any hit covers all three dangers; a hit never ends a leg by
itself any faster than a cloud bump does today.

Reduced motion: the speed ramp still applies on top of the slower base speed,
the warning glow lasts longer, and nothing shakes.

## How it's built

- Every new number goes in `assets/js/night-flight-tuning.js`: the speed ramp,
  the leg each danger starts on, their timings, speeds and costs, and the
  streak sizes.
- A small pure function gives the plan for a leg (speed, cloud gap, which
  dangers, how often). The tests check that each leg is at least as hard as
  the one before, that legs 1–2 match today's game, and the streak and
  star-stealing arithmetic.
- New drawings in `night-flight-art.js`: the shooting star, its warning glow
  and the storm cloud.
- Two new sound effects (a whoosh and a grumble), made with the existing audio
  script. The game still works fully muted.

## Calls I made (please check)

1. **The storm cloud costs stars, the others cost moonlight.** That gives the
   chaser its own kind of sting without shortening the leg.
2. **The best score will run higher than before** because of the multiplier.
   Her saved best stays as it is and is simply easier to beat.
3. **No difficulty reset on a second run.** Every run ramps the same way.
4. **Two new ElevenLabs sound effects.** I'll need the key from your shell to
   run the audio script, or you can run it.

## Done means

- The full `node --test` suite passes with the new tests.
- A run played in the browser preview through leg 5 or later, showing a
  shooting star, the storm cloud, a streak and a steal, with a clean console,
  plus a check under reduced motion and on a phone-sized screen.
