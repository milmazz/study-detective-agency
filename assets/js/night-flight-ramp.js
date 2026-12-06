/*
  How each leg of Nova's Night Flight gets harder (games/science/night-flight.html).

  legPlan(leg) says, for a leg from 0 to 7, how fast the sky slides and how
  many seconds pass between clouds, shooting stars and storm clouds (null when
  that danger hasn't arrived yet). The first leg is the game as it always was.
  streakMult and stolen are the arithmetic of star streaks and of the storm
  cloud's grab. Every number comes from night-flight-tuning.js.

  Pure functions, no side effects: the tests check them without a page.
*/
import TUNING from './night-flight-tuning.js';

const T = TUNING;

/* Seconds between one danger, from its first leg on: a little less each leg, never under its minimum. */
const every = (leg, from, start, ramp, min) => (leg < from ? null : Math.max(min, start - ramp * (leg - from)));

export function legPlan(leg){
  const l = Math.max(0, Math.min(T.legs - 1, Math.floor(Number(leg)) || 0));
  return {
    speed: 1 + T.speedRamp * l,
    cloudEvery: every(l, 0, T.cloudEvery, T.cloudRamp, T.cloudEveryMin),
    cometEvery: every(l, T.cometFromLeg, T.cometEvery, T.cometRamp, T.cometEveryMin),
    stormEvery: every(l, T.stormFromLeg, T.stormEvery, T.stormRamp, T.stormEveryMin),
  };
}

/* Every streakStep stars in a row raise the multiplier by one, up to streakMax. */
export const streakMult = (streak) => Math.min(T.streakMax, 1 + Math.floor(Math.max(0, streak) / T.streakStep));

/* The storm cloud takes up to stormSteal stars, never more than she has. */
export const stolen = (score) => Math.min(Math.max(0, score), T.stormSteal);

export default { legPlan, streakMult, stolen };
