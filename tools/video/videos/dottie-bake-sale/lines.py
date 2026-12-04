"""Dottie's Decimal Bake Sale video: spoken lines and pauses, in order (see script.md).

Each entry is ("pause", seconds, scene) or (id, speaker, text, scene).
A leading [tag] is an eleven_v3 audio tag: spoken-only, stripped from captions.
Decimals and prices are written out the way a 4th grader reads them aloud
("four point six zero", "sixteen eighty-seven"), so the narration and the
captions say the same thing. video.html keys its animation to these words
with W(id, word, n), so rewording a line can mean updating a W() call there.
"""

D, B = "dottie", "biscuit"

SCRIPT = [
    # 1: Welcome to the bake sale
    ("pause", 1.6, 1),
    ("d1", D, "[cheerful] Welcome back to my bakery! Today is our big bake sale. That means adding prices, subtracting, and making change.", 1),
    ("pause", 1.0, 1),
    ("b1", B, "[excited] And I'm in charge of the cash register! Ring, ring, ka-ching!", 1),
    ("d2", D, "[playful] Then let's make sure every penny adds up, Biscuit.", 1),
    ("pause", 1.4, 1),

    # 2: Line up the points (adding)
    ("d3", D, "Big idea number one: to add decimals, line up the decimal points. Then tenths sit on tenths, and hundredths sit on hundredths.", 2),
    ("pause", 0.8, 2),
    ("b2", B, "[confidently] Watch me! Four point six plus one point two five. I'll line up the last digits. Five point seven one!", 2),
    ("pause", 0.4, 2),
    ("d4", D, "[gently] Oops! You lined up the digits on the right, so the six tenths landed on top of five hundredths.", 2),
    ("d5", D, "Line up the points instead. Four point six has an empty hundredths place, so write a zero: four point six zero. That zero doesn't change the number.", 2),
    ("pause", 0.6, 2),
    ("d6", D, "Now add from right to left. Zero plus five is five hundredths. Six plus two is eight tenths. Four plus one is five. Five point eight five!", 2),
    ("pause", 1.2, 2),
    ("d7", D, "If a column makes ten or more, regroup. Three forty-seven plus three forty-seven: seven plus seven is fourteen hundredths. Write the four, and regroup one tenth. Four plus four plus one is nine. Three plus three is six. Six ninety-four!", 2),
    ("pause", 1.4, 2),

    # 3: Subtracting and regrouping
    ("d9", D, "Big idea number two: subtracting. The green ribbon is two point six meters. The blue ribbon is one point nine meters. How much longer is green?", 3),
    ("pause", 0.6, 3),
    ("b3", B, "[proudly] Easy! Six minus nine... I'll just do nine minus six. One point seven!", 3),
    ("d10", D, "[laughing] You can't flip it around, Biscuit! Six tenths minus nine tenths needs regrouping.", 3),
    ("d11", D, "Trade one whole for ten tenths. Now there's one whole and sixteen tenths. Sixteen minus nine is seven tenths. One minus one is zero. Zero point seven meters.", 3),
    ("pause", 1.2, 3),
    ("d12", D, "Different lengths? Use zeros. One point eight minus one point three six becomes one point eight zero minus one point three six. Regroup a tenth: ten minus six is four, and seven minus three is four. Zero point four four.", 3),
    ("pause", 0.6, 3),
    ("d13", D, "Check by adding back: zero point four four plus one point three six is one point eight zero!", 3),
    ("pause", 1.4, 3),

    # 4: Counting money
    ("d14", D, "Big idea number three: counting money. Start with the biggest bills and coins, then count down to the smallest.", 4),
    ("d15", D, "Three five-dollar bills make fifteen dollars. Three quarters make seventy-five cents. Two dimes: eighty-five, ninety-five. Four pennies: ninety-six, ninety-seven, ninety-eight, ninety-nine. Fifteen dollars and ninety-nine cents!", 4),
    ("pause", 1.2, 4),
    ("b4", B, "[smugly] Ha! I have eight coins, and Theo only has three. So I have more money!", 4),
    ("d16", D, "Let's count. Biscuit's coins make forty-seven cents. Theo's two quarters and a nickel make fifty-five cents.", 4),
    ("b5", B, "[surprised] Theo wins with fewer coins?", 4),
    ("d17", D, "Yes! More coins doesn't always mean more money. Add up what the coins are worth.", 4),
    ("pause", 1.4, 4),

    # 5: Making change
    ("d18", D, "Big idea number four: making change. A customer buys a cake for sixteen dollars and eighty-seven cents. She pays with a twenty-dollar bill.", 5),
    ("pause", 0.4, 5),
    ("b6", B, "[excited] Twenty minus sixteen is four. Here's four dollars change!", 5),
    ("d19", D, "[gently] Wait! You forgot the cents. The cake costs sixteen eighty-seven, not sixteen.", 5),
    ("d20", D, "Write twenty as twenty point zero zero, and regroup. The zeros become nines, and the last place gets ten. Ten minus seven is three. Nine minus eight is one. Nine minus six is three. Three dollars and thirteen cents.", 5),
    ("pause", 1.0, 5),
    ("d21", D, "Check by counting up from sixteen eighty-seven. Three pennies make sixteen ninety. A dime makes seventeen. Three dollar bills make twenty!", 5),
    ("pause", 1.4, 5),

    # 6: Two-step problems
    ("d22", D, "Big idea number five: two-step problems. Biscuit buys flour for twelve eighty-nine and two jars of sprinkles for three forty-seven each.", 6),
    ("d23", D, "Step one: each jar costs three forty-seven, so add it two times. That's six ninety-four.", 6),
    ("pause", 0.4, 6),
    ("b7", B, "[thoughtfully] So twelve eighty-nine plus three forty-seven? Sixteen thirty-six?", 6),
    ("d24", D, "That's only one jar! Step two uses both jars: twelve eighty-nine plus six ninety-four is nineteen eighty-three.", 6),
    ("pause", 1.2, 6),
    ("d25", D, "Missing parts take two steps too. Three pitchers hold two liters in all. Two hold zero point four five and zero point seven. Add those: one point one five. Subtract from two. The big pitcher holds zero point eight five liters.", 6),
    ("pause", 1.4, 6),

    # 7: Comparing and models
    ("d26", D, "Big idea number six: comparing. Line up the points and compare from left to right. The first place that's different decides.", 7),
    ("d27", D, "Ivy raised eighty-four seventeen. Rosa raised eighty-four oh nine. Same tens, same ones. Now the tenths: one tenth beats zero tenths, so Ivy raised more.", 7),
    ("pause", 1.0, 7),
    ("d28", D, "Models work the same way. A flat is one whole, a rod is one tenth, and a little cube is one hundredth.", 7),
    ("b8", B, "[confidently] My model has two flats and nine cubes. That's tons of cubes, so it's more than two point six!", 7),
    ("d29", D, "Count them! Two flats and nine cubes is only two point zero nine. Two flats and seven rods is two point seven. Rods are tenths, so they're worth more.", 7),
    ("pause", 1.4, 7),

    # 8: Pop quiz
    ("d30", D, "[excited] Pop quiz time! Say your answer out loud before I do.", 8),
    ("pause", 0.8, 8),
    ("d31", D, "One. What is three point two plus zero point five eight?", 8),
    ("pause", 3.5, 8),
    ("d32", D, "Three point seven eight. Three point two is the same as three point two zero.", 8),
    ("pause", 1.0, 8),
    ("d33", D, "Two. A muffin costs three sixty-five. You pay with five dollars. What is your change?", 8),
    ("pause", 3.5, 8),
    ("d34", D, "One dollar and thirty-five cents.", 8),
    ("pause", 1.0, 8),
    ("d35", D, "Three. Which is more money: two quarters, or four dimes?", 8),
    ("pause", 3.5, 8),
    ("d36", D, "Two quarters! Fifty cents is more than forty cents.", 8),
    ("pause", 1.0, 8),
    ("d37", D, "Four. Which is greater, two point zero nine or two point one?", 8),
    ("pause", 3.5, 8),
    ("d38", D, "Two point one! It has one tenth, and two point zero nine has zero tenths.", 8),
    ("pause", 1.2, 8),

    # 9: Goodbye
    ("d39", D, "[cheerful] You're a bake sale superstar! Now try the quiz on my bake sale page to earn some stars.", 9),
    ("b9", B, "[excited] And remember: line up the points, not the digits!", 9),
    ("d40", D, "[surprised] Biscuit... you were listening again!", 9),
    ("pause", 3.6, 9),
]

# Same cast and voices as Dottie's Decimal Bakery: Laura (an ElevenLabs default
# voice) for Dottie, and Moxy, the cartoon-mouse voice Bianca picked, for Biscuit.
VOICES = {D: "FGY2WhTYpPnrIDTdsKH5", B: "mdzEgLpu0FjTwYs5oot0"}

# Second at which `make.sh <dir> install` grabs the poster frame.
POSTER_AT = 8
