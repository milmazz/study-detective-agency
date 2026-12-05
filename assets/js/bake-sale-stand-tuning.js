/*
  Every number that sets how Biscuit's Bake Sale Stand feels, in one place
  (games/math/bake-sale-stand.html). Change these to tune the game; nothing
  else in the code hard-codes a tip, a price or a wait.

  Money is in whole cents. Waits are in milliseconds; the engine multiplies
  each by its timeScale (1 on the page, 0 in the page tests).
*/
const TUNING = {
  /* A sale day. */
  customersPerDay: 8,

  /* What a customer leaves in the tip jar. Tips are never taken away. */
  tips: {
    first: 85,     // right on the first try
    second: 45,    // right on the second try
    shown: 20,     // Biscuit showed the worked answer
  },
  dayBonus: 100,   // the stall's thank-you at the end of every day
  // The worst first day is 8 x 20 + 100 = $2.60, and the cheapest item costs less than that.

  /* Shop prices: one per item in bake-sale-stand-progress.js. */
  prices: {
    beret: 235,            // strawberry beret
    bowtie: 315,           // polka-dot bow tie
    stars: 470,            // star sunglasses
    'rainbow-apron': 680,  // rainbow apron
    hearts: 280,           // heart bunting
    twinkle: 395,          // twinkle lights
    'mint-awning': 545,    // mint striped awning
    'glitter-sign': 725,   // glitter sign
    'cupcake-hat': 590,    // cupcake hat
    scarf: 360,            // striped scarf
    'round-specs': 295,    // round specs
    'cherry-apron': 410,   // cherry apron
    'gingham-cloth': 480,  // gingham tablecloth
    'flag-bunting': 330,   // rainbow flag bunting
    lanterns: 615,         // paper lanterns
    'lemon-awning': 570,   // lemon striped awning
  },

  /* Make change: the most bills and coins her hand holds. Plenty for any change, and it stops a hundred pennies. */
  handMax: 30,

  /* Gift boxes: a mystery customer leaves an item the shop doesn't sell.
     Each day rolls this chance, but never the day after a gift day, so gift
     days come out about one day in four (25.4% over a million days). */
  gift: { chance: 0.34 },

  /* The parent's report: how many days' receipts are kept. */
  receiptsKept: 5,

  /* Pacing, in milliseconds. */
  waits: {
    arrive: 700,          // a customer walks up to the counter
    lineGap: 350,         // quiet between two voice lines, so they never overlap
    cheer: 900,           // the tip drops into the jar before the next customer can be called
    buyHold: 700,         // after a purchase, a second tap on that item waits this long, so a double tap can't take it straight off
    voiceLoad: 8000,      // a voice line that hasn't loaded by now is skipped, so one stuck download can't silence the rest
    say: 4500,            // a line shown on screen with the sound off stays up this long
  },
};

export default TUNING;
