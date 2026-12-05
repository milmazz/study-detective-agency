"""Biscuit's Bake Sale Stand: every line Dottie and Biscuit say, and the sound effects.

Each LINES entry is (id, speaker, text). A leading [tag] steers the delivery
(an eleven_v3 audio tag): it is spoken-only and left out of the text shown on
screen. Everything else is shown word for word, so the screen and the voice
always agree.

Customers' orders are speech bubbles, not audio: they are made up fresh for
every customer. These are the fixed lines only: the welcome, Biscuit's hints
and cheers, the shop, the gift box, and the end of the day. assets/js/bake-sale-stand.js
names them by id, and test/bake-sale-stand.test.js checks every id it names
is here, with its sound file.

The voices are Dottie's and Biscuit's from the Bake Sale's lesson video
(tools/video/videos/dottie-bake-sale/lines.py), so they sound the same.
"""

D, B = "dottie", "biscuit"

LINES = [
    # ---------- Dottie: the stall door, the receipt and the shop ----------
    ("d_welcome", D, "[warmly] Welcome to the bake sale stand! Biscuit runs the counter, and you’re his helper."),
    ("d_back", D, "[cheerfully] Welcome back! Biscuit saved your place in line."),
    ("d_dayend", D, "That’s the last customer! Let’s read today’s receipt."),
    ("d_allfirst", D, "[excited] Every customer, first try! What a day!"),
    ("d_shop", D, "[cheerfully] Welcome to the shop! Spend your tips on something fun."),
    ("d_bought", D, "Great pick! The register tape shows what’s left."),
    ("d_short", D, "[gently] Not quite enough tips yet. Keep selling, and you’ll get there!"),
    ("d_gift", D, "[excited] Ooh, a mystery customer left a gift box!"),

    # ---------- Biscuit: the counter ----------
    ("b_open", B, "[excited] Woof! The stall is open. Here comes our first customer!"),
    ("b_next1", B, "[cheerfully] Next customer, please!"),
    ("b_next2", B, "Who’s next in line?"),
    ("b_again", B, "This kind of order is back. Let’s try it again!"),
    ("b_try1", B, "[thoughtfully] Hmm, not quite. Here’s a hint."),
    ("b_try2", B, "Close! Let’s look at it another way."),
    ("b_try3", B, "[playfully] Oops! Try once more with this hint."),
    ("b_right1", B, "[excited] Yes! That’s right!"),
    ("b_right2", B, "[cheerfully] You got it!"),
    ("b_right3", B, "Perfect! The customer is happy!"),
    ("b_right4", B, "[excited] Woof! Great job!"),
    ("b_second1", B, "There it is! You got it on try two."),
    ("b_second2", B, "[cheerfully] Nice fix! Second try, and you got it."),
    ("b_shown1", B, "[warmly] Let’s work it out together. Here’s how."),
    ("b_shown2", B, "[gently] No worries! Here’s how I’d do it."),
    ("b_wear", B, "[playfully] How do I look?"),
    ("b_gift", B, "[excited] Woof! The shop doesn’t even sell this one!"),
    ("b_closed", B, "[warmly] Time to close up the stall. Thanks for helping!"),
]

# Sound effects from ElevenLabs sound generation: (id, prompt, seconds).
SFX = [
    ("bell", "a small brass shop door bell jingling twice as a door opens, friendly bakery, clean, short", 1.0),
    ("register", "old cash register cha-ching with a drawer sliding open, cartoon, cheerful, short", 1.0),
    ("coins", "a few coins dropping into a glass jar, bright clinks, short", 0.8),
    ("cheer", "short cheerful celebration fanfare with twinkling sparkles, kids game victory jingle", 2.5),
]
