// The lines Dottie and Biscuit say in Biscuit's Bake Sale Stand. The sound
// files come later (tools/game-audio/bake-sale-stand); until then every line
// is shown on screen and url is null, so the game plays silently.
/* eslint-disable */
export const VOICE = {
  d_welcome: { who: "dottie", text: "Welcome to the bake sale stand! Biscuit runs the counter, and you’re his helper.", words: [], url: null },
  d_back: { who: "dottie", text: "Welcome back! Biscuit saved your place in line.", words: [], url: null },
  d_dayend: { who: "dottie", text: "That’s the last customer! Let’s read today’s receipt.", words: [], url: null },
  d_allfirst: { who: "dottie", text: "Every customer, first try! What a day!", words: [], url: null },
  d_shop: { who: "dottie", text: "Welcome to the shop! Spend your tips on something fun.", words: [], url: null },
  d_bought: { who: "dottie", text: "Great pick! The register tape shows what’s left.", words: [], url: null },
  d_short: { who: "dottie", text: "Not quite enough tips yet. Keep selling, and you’ll get there!", words: [], url: null },
  b_open: { who: "biscuit", text: "Woof! The stall is open. Here comes our first customer!", words: [], url: null },
  b_next1: { who: "biscuit", text: "Next customer, please!", words: [], url: null },
  b_next2: { who: "biscuit", text: "Who’s next in line?", words: [], url: null },
  b_again: { who: "biscuit", text: "This kind of order is back. Let’s try it again!", words: [], url: null },
  b_try1: { who: "biscuit", text: "Hmm, not quite. Here’s a hint.", words: [], url: null },
  b_try2: { who: "biscuit", text: "Close! Let’s look at it another way.", words: [], url: null },
  b_try3: { who: "biscuit", text: "Oops! Try once more with this hint.", words: [], url: null },
  b_right1: { who: "biscuit", text: "Yes! That’s right!", words: [], url: null },
  b_right2: { who: "biscuit", text: "You got it!", words: [], url: null },
  b_right3: { who: "biscuit", text: "Perfect! The customer is happy!", words: [], url: null },
  b_right4: { who: "biscuit", text: "Woof! Great job!", words: [], url: null },
  b_second1: { who: "biscuit", text: "There it is! You got it on try two.", words: [], url: null },
  b_second2: { who: "biscuit", text: "Nice fix! Second try, and you got it.", words: [], url: null },
  b_shown1: { who: "biscuit", text: "Let’s work it out together. Here’s how.", words: [], url: null },
  b_shown2: { who: "biscuit", text: "No worries! Here’s how I’d do it.", words: [], url: null },
  b_wear: { who: "biscuit", text: "How do I look?", words: [], url: null },
  b_closed: { who: "biscuit", text: "Time to close up the stall. Thanks for helping!", words: [], url: null },
};

// Sound effects: the door bell when a customer walks up, the register, coins in the jar.
export const SFX = { bell: null, register: null, coins: null, cheer: null };
