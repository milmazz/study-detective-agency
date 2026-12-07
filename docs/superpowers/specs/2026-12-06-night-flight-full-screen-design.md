# Nova's Night Flight: full screen

A small change to Nova's Night Flight
(`docs/superpowers/specs/2026-12-04-night-flight-design.md`). Draft
2026-12-06, waiting for approval.

## Why

My kid mostly plays on an iPad, and sometimes on an iPhone held sideways.
On a phone the sky is only 320 pixels tall, and the header and "How to
play" take the rest of the screen. The instructions help on the first
flight; after that they're in the way.

## Goals

- A **Full screen** button in the sky. The sky fills the screen and
  everything she needs stays in it: moonlight, the Moon, the phase tracker,
  her stars, sound, Pause and Land now. The same button leaves full screen.
- On iPad and desktop it uses the browser's real full screen, so Safari's
  bars go away too. Where that isn't offered (Safari on iPhone), the sky
  fills everything Safari shows, with the header and "How to play" hidden.
  From the home-screen icon, that is the whole screen.
- Sideways is the shape it's built for. Held upright, the sky fills the
  width at its widest square shape, and a small tip says "Turn sideways for
  a bigger sky".
- "How to play" is open until she has finished her first flight, and closed
  ("How to play ▸") after that, one tap to open.

## Non-goals

- A taller sky when held upright. The sky's height is fixed through the
  whole engine; changing it is a much bigger job.
- Remembering full screen between visits. Real full screen needs a tap each
  time anyway.
- Any change to the flying, the dangers, the stops or the questions.

## Anti-goals

- Nova, the buttons or the HUD under the iPhone's notch or the home bar
  when sideways.
- A fact card or question that can't be seen or scrolled in full screen.
- Getting stuck: leaving full screen always works, with the button, Esc,
  or the system's own way out, and the page goes back to how it was.

## Approaches

- **A. A full-screen button, built for sideways (chosen).** The browser's
  full screen where it exists, a page mode that fills the screen where it
  doesn't. Small and low risk.
- **B. A, plus a taller sky held upright.** More room to climb on an
  upright phone, but every height in the engine would change. Not worth it
  when she plays sideways.
- **C. Only fold "How to play".** Frees the space under the sky but leaves
  the sky itself small. Done anyway, as part of A.

## The design

- One class on the page (`bigsky`) sets the full-screen layout, whichever
  way full screen happened. The button asks for the browser's full screen
  on the whole page, not only the sky, because the fact card and the
  celebration sit outside the sky. If the browser refuses or doesn't offer
  it, the class alone does the job. Leaving the browser's full screen any
  way (Esc, a swipe) also takes the class off.
- In `bigsky`: the header and "How to play" are hidden; the sky is fixed to
  the whole screen, inside the safe areas, with no rounded corners; the
  score (with the streak pill) and the Sound button show inside the sky's
  HUD. Held upright, the sky is as tall as it is wide and centred, the night
  colour fills the rest, and the tip shows.
- The button sits with Pause and Land now. It's an icon with a label for
  screen readers ("Full screen" / "Leave full screen"), and works on the
  start screen too.
- The fact card and celebration already cover the screen; they keep doing
  so in full screen and scroll when they're taller than it.
- "How to play" becomes a `<details>`: open when she has no finished run
  and no run in progress, closed otherwise.

## Calls I made (please check)

1. **The Sound button and the score move into the sky in full screen**, so
   she never has to leave it to mute or see her stars.
2. **Full screen isn't remembered**; she taps it each visit.
3. **Esc leaves full screen** (the browser does that); inside the game it
   still pauses when not in full screen.

## Done means

- Tests: the class goes on and off with the button, the page copes when the
  browser has no full screen or refuses it, leaving the browser's full screen
  takes the class off, and "How to play" is open on a first visit and closed
  after a finished run. The full `node --test` suite passes.
- In the browser preview: an iPhone-sized screen sideways and upright, an
  iPad-sized screen, a stop and its question in full screen, and leaving full
  screen, with a clean console and screenshots.
