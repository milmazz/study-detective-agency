# Game audio

Voice lines and sound effects for games that talk, made ahead of time with
ElevenLabs and saved as small static files. Run by hand; the site build never
touches this folder.

- `night-flight/` — Nova's Night Flight (`games/science/night-flight.html`).
  `lines.py` holds every line Nova and Gus say and the sound-effect prompts;
  `gen.py` makes them, reusing the lesson-video pipeline's text-to-speech
  (`tools/video/pipeline/gen_audio.py`) and the Sky Watch video's voices, so
  the characters sound the same in both.

```bash
python3 tools/game-audio/night-flight/gen.py
```

- `bake-sale-stand/` — Biscuit's Bake Sale Stand (`games/math/bake-sale-stand.html`).
  The same tool, copied: `lines.py` holds the fixed lines Dottie and Biscuit
  say (the welcome, Biscuit's hints and cheers, the shop, the gift box, the end of the day)
  and four sound effects (the door bell, the register, coins in the jar, a
  cheer). The voices are the Decimal Bake Sale video's, from
  `tools/video/videos/dottie-bake-sale/lines.py`. Customers' orders are made
  up fresh each time, so they are speech bubbles, not audio.

```bash
python3 tools/game-audio/bake-sale-stand/gen.py
```

It writes `assets/audio/bake-sale-stand/*.mp3` and
`assets/js/bake-sale-stand-voice.js`. Everything below works the same for
both games; swap the folder name.

It writes `assets/audio/night-flight/*.mp3` (mono, 32 kbps for speech) and
`assets/js/night-flight-voice.js` (each line's text, word timings and file).
The word timings come back with the speech, so the page can light up each
word as it's read. `timing/` keeps them in the repo, so a re-run only makes
lines whose text changed: edit a line, re-run, and only that line costs
anything.

A voice line can come back with a second or two of silence after its last
word. `gen.py` cuts each new line's tail to a fifth of a second and moves the
last word's end to match. To tidy lines that are already made, with no key
and no cost:

```bash
python3 tools/game-audio/night-flight/gen.py --trim
```

Needs `ELEVENLABS_API_KEY` with *Text to Speech* and *Sound Effects*, Python 3
with numpy (`tools/video/requirements.txt`), and ffmpeg. In fish, a variable
set there may not reach other shells; run it as
`fish -c 'python3 tools/game-audio/night-flight/gen.py'`.
