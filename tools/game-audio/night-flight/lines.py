"""Nova's Night Flight: every line Nova and Gus say, and the sound effects.

Each LINES entry is (id, speaker, text). A leading [tag] steers the delivery
(an eleven_v3 audio tag): it is spoken-only and left out of the text shown on
screen. Everything else is shown word for word while it plays, so the screen
and the voice always agree.

Fact cards are a pair: g_<fact> (Gus's mix-up), then n_<fact> (Nova sets it
straight). The fact ids match FACTS in assets/js/night-flight-content.js, and
test/night-flight.test.js checks that every card has both lines.

Facts come only from the Patterns in the Natural World study guide.
"""

N, G = "nova", "gus"

LINES = [
    # ---------- fact cards: seasons ----------
    ("g_tilt", G, "[confidently] Earth stands up perfectly straight, like a flagpole!"),
    ("n_tilt", N, "[warmly] Not quite, Gus. Earth is tilted on its axis. The axis is an imaginary line through the North and South Poles, and it leans."),
    ("g_sunlight", G, "[excited] I know why we have seasons! In summer, Earth zooms closer to the Sun!"),
    ("n_sunlight", N, "That's a common mix-up. It's the tilt, not the distance! As Earth orbits the Sun, the tilt makes different parts of Earth get different amounts of sunlight."),
    ("g_spring", G, "[thoughtfully] In spring, the days get shorter, so I can nap more."),
    ("n_spring", N, "Other way around! In spring, temperatures get warmer, and days get longer."),
    ("g_summer", G, "[sleepily] Summer has the longest nights. Perfect for sleeping!"),
    ("n_summer", N, "Nope! Summer has the hottest temperatures and the longest daylight hours of the year."),
    ("g_summersun", G, "The Sun is the same height in the sky all year long."),
    ("n_summersun", N, "It changes, Gus! In summer, the Sun appears highest in the sky."),
    ("g_fall", G, "[cheerfully] In fall, it gets warmer and warmer!"),
    ("n_fall", N, "Brr, not quite. In fall, temperatures get cooler, and days get shorter."),
    ("g_winter", G, "Winter has the longest days, right?"),
    ("n_winter", N, "Winter has the shortest daylight hours, and the coldest temperatures of the year."),
    ("g_wintersun", G, "In winter, the Sun is way up high, right over my burrow!"),
    ("n_wintersun", N, "Look again! In winter, the Sun appears lowest in the sky."),
    ("g_predict", G, "[excited] The temperatures are going up, so it's getting colder. Winter's next!"),
    ("n_predict", N, "Up means warmer, Gus! Getting warmer is spring, so summer comes next. When temperatures go down, it's fall, so winter comes next."),
    ("g_daylen", G, "Days get longer in the fall."),
    ("n_daylen", N, "In fall, days get shorter. Days get longer on the way from winter to summer, and shorter on the way from summer to winter."),

    # ---------- fact cards: the Moon ----------
    ("g_reflect", G, "[dreamily] The Moon is nature's night-light. It glows all by itself!"),
    ("n_reflect", N, "The Moon doesn't make any light of its own. We see it because it reflects sunlight."),
    ("g_sameside", G, "Every night, the Moon shows us a different side."),
    ("n_sameside", N, "Actually, the same side of the Moon always faces Earth. We always see the same face."),
    ("g_orbit", G, "[confidently] The Moon changes shape because Earth's shadow covers it!"),
    ("n_orbit", N, "That's a mix-up! The Sun always lights half of the Moon. As the Moon orbits Earth, we see different parts of its lit side."),
    ("g_cycle", G, "The Moon takes a whole year to go through its phases."),
    ("n_cycle", N, "Much faster! The phases repeat about every 29 to 30 days. That repeating pattern is called the lunar cycle."),
    ("g_waxing", G, "Waxing means shrinking, like a melting candle!"),
    ("n_waxing", N, "Waxing means growing! A waxing moon grows on the right side."),
    ("g_waning", G, "A waning moon is lit on the right."),
    ("n_waning", N, "Waning means shrinking, and a waning moon is lit on the left. The left side shrinks until it's gone."),
    ("g_shapes", G, "A gibbous moon is a skinny little sliver."),
    ("n_shapes", N, "A sliver is a crescent. Half lit is a quarter. A gibbous is mostly lit: more than half, but not all."),
    ("g_quarters", G, "First quarter, last quarter. They're the same, right?"),
    ("n_quarters", N, "At first quarter, the right half is lit. At last quarter, also called third quarter, the left half is lit."),
    ("g_fullnext", G, "After a waxing gibbous comes a new moon!"),
    ("n_fullnext", N, "A full moon always follows a waxing gibbous. It keeps growing until the whole face is lit."),
    ("g_newnext", G, "After a waning crescent comes a full moon!"),
    ("n_newnext", N, "A new moon always follows a waning crescent. The last little sliver disappears, and the cycle starts again."),

    # ---------- the game ----------
    ("n_welcome", N, "[warmly] Hoo-hoo! Ready to fly, sky watcher? Hold to fly up, and let go to glide."),
    ("n_takeoff1", N, "[excited] Up we go!"),
    ("n_takeoff2", N, "Wings out! Let's fly!"),
    ("n_takeoff3", N, "Moonlight's full. Let's go!"),
    ("n_land1", N, "My moonlight's running low. Time to land!"),
    ("n_land2", N, "Let's rest on this branch for a moment."),
    ("n_right1", N, "[happy] Hoo-ray! That's right!"),
    ("n_right2", N, "Owl-standing!"),
    ("n_right3", N, "You've got it!"),
    ("n_right4", N, "Yes! My moonlight is full again!"),
    ("n_bonus1", N, "[excited] First try! Bonus stars!"),
    ("n_bonus2", N, "Wow, on the first try! That's a bonus!"),
    ("n_tryagain1", N, "[gently] Hmm, not quite. Here's a hint."),
    ("n_tryagain2", N, "Almost! Read the hint and try again."),
    ("n_tryagain3", N, "Good thinking. Let's try once more."),
    ("n_explain1", N, "[gently] Let's look at why, together."),
    ("n_explain2", N, "That's a tricky one. Here's how it works."),
    ("n_celebrate", N, "[excited] The Moon is new again! We flew a whole lunar cycle!"),
    ("g_celebrate", G, "[cheering] Woo-hoo! Eight phases! Can we fly again?"),
]

# Sound effects from ElevenLabs sound generation: (id, prompt, seconds).
SFX = [
    ("star", "a single bright magical twinkle chime, cartoon sparkle, very short, clean", 0.6),
    ("gold", "shimmering golden sparkle, quick rising three-note chime arpeggio, cartoon game pickup", 0.8),
    ("bump", "soft fluffy cartoon cloud puff, gentle cushioned poof, playful, no crash", 0.6),
    ("land", "small bird landing on a tree branch, soft flutter of wings and rustling leaves", 1.0),
    ("refill", "magical rising shimmer, glowing chimes swelling upward, gentle power up", 1.3),
    ("takeoff", "owl wings flapping and a soft whoosh taking off into the night air", 1.0),
    ("cheer", "short cheerful celebration fanfare with twinkling sparkles, kids game victory jingle", 3.0),
    ("comet", "a quick soft magical whoosh of a shooting star passing, gentle, sparkly tail, cartoon", 1.0),
    ("storm", "a short grumpy cartoon thunder rumble, small and comical, not scary", 1.2),
]
