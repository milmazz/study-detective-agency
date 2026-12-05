/*
  Every number that sets how Nova's Night Flight feels, in one place
  (games/science/night-flight.html). Change these to tune the game; nothing
  else in the code hard-codes a speed, a cost or a score.

  The world is measured in SVG units: the sky is 450 tall, and as wide as the
  screen's shape allows (see night-flight.js). Times are in seconds.
*/
const TUNING = {
  /* A run: one leg per Moon phase, New Moon back round to New Moon. */
  legs: 8,

  /* Moonlight is Nova's energy: 100 when she takes off, and it drains so a leg
     lasts about legSeconds however well she flies. */
  legSeconds: 60,
  bumpCost: 8,             // moonlight a cloud bump costs (about 5 seconds' worth)
  bumpGrace: 1.4,          // seconds after a bump when clouds can't bump her again
  bumpKnock: 140,          // how fast a bump sends her down (units per second)
  lowMoonlight: 25,        // below this the bar blinks and a screen reader hears "Moonlight low"

  /* Score. */
  starValue: 1,
  goldStarValue: 5,
  goldChance: 0.08,        // share of stars that are gold
  bonusValue: 10,          // a right answer on the first try

  /* Flying: hold to rise, let go to glide. Units per second (per second squared for the forces). */
  lift: 1150,
  gravity: 560,
  maxRise: 260,
  maxSink: 150,            // a glide sinks gently, never a plunge
  scrollSpeed: 190,        // how fast the sky slides past
  farHills: 0.2,           // the far hills slide at this share of scrollSpeed...
  nearHills: 0.35,         // ...and the near ones at this (both at nearHills under reduced motion)

  /* What comes at her. Seconds between new things on the first leg; clouds come
     a little more often each leg, never more often than cloudEveryMin. */
  starEvery: 0.65,
  cloudEvery: 2.8,
  cloudRamp: 0.16,
  cloudEveryMin: 1.5,
  cloudJitter: 0.2,        // each gap between clouds is its time give or take this share
  cloudSpeed: 1.05,        // clouds drift a little faster than the sky: cloudSpeed times scrollSpeed,
  cloudSpeedSpread: 0.2,   // plus up to this much more
  laneWander: 110,         // stars come in a lane that wanders up or down by up to this much
  cloudLaneGap: 70,        // and clouds keep at least this far from it, so a star is always reachable
  starReach: 24,           // how near counts as catching a star (added to the star's size)
  cloudReach: 20,          // how near counts as a bump (added to the cloud's size)

  /* Landing and taking off. */
  landSeconds: 3,          // the glide down to the perch: long enough for Nova's landing line (about 3 seconds)
  cardPause: 0.9,          // quiet after Nova's landing line ends, before Gus speaks on the fact card
  takeoffSeconds: 1.2,     // a calm start before stars and clouds arrive
  takeoffKick: 120,        // how fast she leaves the perch, upward
  firstStarDelay: 0.6,     // seconds after the calm start before the first star
  firstCloudDelay: 2.2,    // and before the first cloud

  /* prefers-reduced-motion: everything moves this much slower, and nothing shakes. */
  reducedMotionSpeed: 0.65,
};

export default TUNING;
