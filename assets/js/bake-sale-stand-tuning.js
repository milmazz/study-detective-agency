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
    bowtie: 310,           // polka-dot bow tie
    stars: 465,            // star sunglasses
    'rainbow-apron': 680,  // rainbow apron
    hearts: 280,           // heart bunting
    twinkle: 395,          // twinkle lights
    'mint-awning': 545,    // mint striped awning
    'glitter-sign': 725,   // glitter sign
  },

  /* The parent's report: how many days' receipts are kept. */
  receiptsKept: 5,

  /* Pacing, in milliseconds. */
  waits: {
    arrive: 700,          // a customer walks up to the counter
    lineGap: 350,         // quiet between two voice lines, so they never overlap
    cheer: 900,           // the tip drops into the jar before the next customer can be called
    tape: 1400,           // a purchase's register tape stays up at least this long
    say: 4500,            // a line shown on screen with the sound off stays up this long
  },
};

export default TUNING;
