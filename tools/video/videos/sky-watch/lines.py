"""Nova's Sky Watch video: spoken lines and pauses, in order (see script.md).

Each entry is ("pause", seconds, scene) or (id, speaker, text, scene).
A leading [tag] is an eleven_v3 audio tag: spoken-only, stripped from captions.
Numbers are written out the way a 4th grader reads them aloud, so the
narration and the captions say the same thing. video.html keys its animation
to these words with W(id, word, n), so rewording a line can mean updating a
W() call there.
"""

N, G = "nova", "gus"

SCRIPT = [
    # 1: Good evening, sky watchers
    ("pause", 1.6, 1),
    ("n1", N, "[warmly] Hoo-hoo! Good evening, sky watchers! I'm Nova, and this is my observatory, right here in my tree.", 1),
    ("pause", 0.6, 1),
    ("g1", G, "[excited] And I'm Gus! I'm a groundhog, so predicting the seasons is my job!", 1),
    ("n2", N, "[playful] Then let's make sure your predictions are right, Gus. Tonight we're looking for patterns in nature: the seasons, and the Moon.", 1),
    ("pause", 1.4, 1),

    # 2: Why seasons happen
    ("n3", N, "Big idea number one: why do we have seasons?", 2),
    ("g2", G, "[confidently] Easy! In summer, Earth gets super close to the Sun. In winter, it zooms far away.", 2),
    ("n4", N, "[gently] That's a really common mix-up, Gus, but it isn't distance. It's the tilt!", 2),
    ("pause", 0.4, 2),
    ("n5", N, "Earth is tilted on its axis. That's an imaginary line through the North and South Poles. As Earth orbits the Sun, the tilt always points the same way.", 2),
    ("pause", 0.6, 2),
    ("n6", N, "So for part of the year, our half of Earth leans toward the Sun. We get more sunlight, and it's summer. Half a year later, we lean away. Less sunlight, and it's winter.", 2),
    ("pause", 0.6, 2),
    ("g3", G, "[surprised] So it's the lean, not the distance?", 2),
    ("n7", N, "Exactly! Different parts of Earth get different amounts of sunlight.", 2),
    ("pause", 1.4, 2),

    # 3: Season patterns
    ("n8", N, "Big idea number two: every season has its own pattern of temperature and daylight.", 3),
    ("n9", N, "Spring: temperatures get warmer, and days get longer.", 3),
    ("n10", N, "Summer: the hottest temperatures, the longest days, and the Sun climbs highest in the sky.", 3),
    ("n11", N, "Fall: temperatures get cooler, and days get shorter.", 3),
    ("n12", N, "Winter: the coldest temperatures, the shortest days, and the Sun stays low in the sky.", 3),
    ("pause", 0.6, 3),
    ("g4", G, "[thoughtfully] So in winter, the Sun is way up high, right over my burrow?", 3),
    ("n13", N, "Nope! In winter, the Sun is lowest. Look at the shadows: a low Sun makes long shadows, and a high Sun makes short ones.", 3),
    ("pause", 1.4, 3),

    # 4: Predicting from data
    ("n14", N, "Big idea number three: predicting. Patterns repeat, so we can use them to predict what comes next.", 4),
    ("n15", N, "Here's my weather journal. Seventy-three degrees, then eighty, then eighty-seven. And the days get longer: twelve hours, thirteen, almost fourteen.", 4),
    ("pause", 0.4, 4),
    ("g5", G, "[excited] The numbers are going up! So it's getting colder. Winter's next!", 4),
    ("n16", N, "[laughing] Up means warmer, Gus! Warmer temperatures and longer days are the pattern of spring. So what comes after spring?", 4),
    ("g6", G, "[proudly] Summer!", 4),
    ("n17", N, "Yes! And when the numbers go down, cooler and shorter, that's fall. So winter comes next.", 4),
    ("pause", 1.4, 4),

    # 5: The Moon's light
    ("n18", N, "Big idea number four: the Moon.", 5),
    ("g7", G, "[dreamily] Ooh, the Moon. Nature's night-light. It glows all by itself!", 5),
    ("n19", N, "Actually, the Moon doesn't make any light of its own. We see it because it reflects sunlight, like a mirror.", 5),
    ("pause", 0.6, 5),
    ("n20", N, "The Sun always lights up half of the Moon. And here's something cool: the same side of the Moon always faces Earth. That's why its face always looks the same.", 5),
    ("pause", 1.4, 5),

    # 6: The phases
    ("n21", N, "Big idea number five: the phases. As the Moon orbits Earth, we see different parts of its lit side, so its shape seems to change.", 6),
    ("g8", G, "[confidently] I know! That's Earth's shadow covering it up.", 6),
    ("n22", N, "[gently] Good guess, but no. It's all about how much of the sunny side we can see. Watch!", 6),
    ("pause", 0.4, 6),
    ("n23", N, "New moon: it's dark, because the lit side faces away from us. Waxing crescent: a small sliver on the right.", 6),
    ("n24", N, "First quarter: the right half is lit. Waxing gibbous: mostly lit, and still growing. Then the full moon: the whole face is lit!", 6),
    ("pause", 0.6, 6),
    ("g9", G, "[thoughtfully] So waxing means shrinking?", 6),
    ("n25", N, "Waxing means growing! Waning means shrinking. After the full moon comes the waning gibbous, then the last quarter, with the left half lit, then the waning crescent, a sliver on the left.", 6),
    ("pause", 1.4, 6),

    # 7: The Moon's patterns
    ("n26", N, "Big idea number six: the Moon's patterns. The whole lunar cycle takes about twenty-nine and a half days, and then it starts again.", 7),
    ("n27", N, "The right side grows, and then the left side shrinks. A full moon always comes after a waxing gibbous. And a new moon always comes after a waning crescent.", 7),
    ("pause", 0.6, 7),
    ("n28", N, "Here's a trick: D, O, C. A growing Moon is lit on the right, like a D. Full is an O. And a shrinking Moon is lit on the left, like a C.", 7),
    ("g10", G, "[excited] D, O, C! Doc! Like a moon doctor!", 7),
    ("pause", 1.4, 7),

    # 8: Pop quiz
    ("n29", N, "[excited] Pop quiz time! Say your answer out loud before I do.", 8),
    ("pause", 0.8, 8),
    ("n30", N, "One. Why does Earth have seasons?", 8),
    ("pause", 3.5, 8),
    ("n31", N, "Earth is tilted on its axis as it orbits the Sun, so different places get different amounts of sunlight.", 8),
    ("pause", 1.0, 8),
    ("n32", N, "Two. The temperatures go down: ninety-one, eighty-two, seventy-one degrees. Which season is coming next?", 8),
    ("pause", 0.6, 8),  # the recording of n32 already ends in 3 s of quiet
    ("n33", N, "Winter! Getting cooler means fall, and winter comes after fall.", 8),
    ("pause", 1.0, 8),
    ("n34", N, "Three. Where does moonlight come from?", 8),
    ("pause", 3.5, 8),
    ("n35", N, "The Sun! The Moon reflects sunlight.", 8),
    ("pause", 1.0, 8),
    ("n36", N, "Four. Tonight's moon is a waxing gibbous. Which phase comes next?", 8),
    ("pause", 3.5, 8),
    ("n37", N, "A full moon!", 8),
    ("pause", 1.2, 8),

    # 9: Goodnight
    ("n38", N, "[cheerful] You're a super sky watcher! Now try the quiz on my Sky Watch page to earn some stars.", 9),
    ("g11", G, "[excited] And remember: it's the tilt, not the distance!", 9),
    ("n39", N, "[surprised] Gus... you were listening!", 9),
    ("g12", G, "[sleepy] Now if you'll excuse me, it's winter. Time to hibernate.", 9),
    ("pause", 3.6, 9),
]

# From the ElevenLabs voice library, picked from samples (see script.md):
# "Emma - Bright Kids Educator" for Nova, "Gus - Natural Goofy Best Friend"
# for Gus.
VOICES = {N: "oClOrzqamOXmtcB8iqTj", G: "wGkprrTXgBM5EC3Znt6U"}

# Second at which `make.sh <dir> install` grabs the poster frame.
POSTER_AT = 9
