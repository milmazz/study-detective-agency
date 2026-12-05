/*
  The sky behind Nova's Sky Watch (games/science/sky-watch.html): the Moon's
  phases and how to draw them, and a year of seasons. The page, its quiz
  figures and its widgets all read from here, and test/sky-watch.test.js holds
  it to the teacher's study guide.

  Everything is drawn the way the guide shows it, from the Northern
  Hemisphere: a waxing Moon is lit on the RIGHT and grows; a waning Moon is lit
  on the LEFT and shrinks.

  Pure functions and data only; importing this module has no side effects.
*/

/* ---------- the Moon ---------- */

/** Days in one lunar cycle (the guide says "about 29–30 days"). */
export const CYCLE = 29.5;

/** The eight phases in order. waxing: true (growing), false (shrinking), null (neither). */
export const PHASES = [
  { name: 'New Moon', short: 'New', waxing: null, look: 'Dark. We can’t see the lit part.' },
  { name: 'Waxing Crescent', short: 'Waxing crescent', waxing: true, look: 'A small sliver on the right.' },
  { name: 'First Quarter', short: 'First quarter', waxing: true, look: 'The right half is lit.' },
  { name: 'Waxing Gibbous', short: 'Waxing gibbous', waxing: true, look: 'Mostly lit, and still growing.' },
  { name: 'Full Moon', short: 'Full', waxing: null, look: 'The whole face is lit.' },
  { name: 'Waning Gibbous', short: 'Waning gibbous', waxing: false, look: 'Mostly lit, but shrinking.' },
  { name: 'Last Quarter', short: 'Last quarter', waxing: false, look: 'The left half is lit. Also called the third quarter.' },
  { name: 'Waning Crescent', short: 'Waning crescent', waxing: false, look: 'A small sliver on the left.' },
];

/** Where a day of the cycle sits, 0 (new) .. 0.5 (full) .. 1 (new again). */
const cyc = (day) => (((day % CYCLE) + CYCLE) % CYCLE) / CYCLE;

/** How much of the Moon's face we see lit on a day of the cycle, 0..1. */
export function litFraction(day){
  return Math.round((1 - Math.cos(2 * Math.PI * cyc(day))) / 2 * 1e9) / 1e9;
}

/*
  The phase a day's shape shows. Named by how much is lit, so the label always
  matches the drawing: nearly dark is new, nearly round is full, about half is
  a quarter, less than half a crescent, more than half a gibbous.
*/
export function phaseIndex(day){
  const k = litFraction(day), waxing = cyc(day) < 0.5;
  if (k < 0.04) return 0;
  if (k > 0.96) return 4;
  if (k >= 0.4 && k <= 0.6) return waxing ? 2 : 6;
  if (k < 0.4) return waxing ? 1 : 7;
  return waxing ? 3 : 5;
}

/*
  A moon in words, read by a screen reader in place of its drawing: how much
  is lit and on which side, the way the page teaches a kid to read the shape.
  It goes by phaseIndex, so the words always fit the phase's name.
*/
export function describeMoon(day){
  const i = phaseIndex(day), side = cyc(day) < 0.5 ? 'right' : 'left', name = PHASES[i].name;
  if (i === 0) return 'Dark: no lit part showing';
  if (i === 4) return 'Fully lit: the whole round face';
  const amount = /Crescent/.test(name) ? 'A sliver' : /Quarter/.test(name) ? 'Half of it' : 'More than half';
  return `${amount}, lit on the ${side}`;
}

/** A day near the middle of each phase, for drawing "the" crescent or gibbous. */
export const PHASE_DAY = [0, 3.7, 7.4, 11.1, 14.75, 18.4, 22.1, 25.8];

/*
  The lit part of the Moon as an SVG path, for a disc of radius r at (cx, cy).
  It runs from the top of the disc round the lit edge to the bottom (the right
  edge while waxing, the left while waning), then back up along the
  terminator, the line between day and night on the Moon, which is half an
  ellipse. A crescent's terminator bulges toward the lit edge; a gibbous's
  bulges away from it.
*/
export function moonPath(cx, cy, r, day){
  const p = cyc(day), k = litFraction(day);
  if (k <= 0) return '';
  const waxing = p < 0.5, rx = +(r * Math.abs(Math.cos(2 * Math.PI * p))).toFixed(2), gibbous = k > 0.5;
  const top = `${cx} ${cy - r}`, bottom = `${cx} ${cy + r}`;
  // In SVG's y-down coordinates sweep-flag 1 is clockwise on screen.
  const edge = waxing ? 1 : 0;
  const term = waxing ? (gibbous ? 1 : 0) : (gibbous ? 0 : 1);
  return `M${top}A${r} ${r} 0 0 ${edge} ${bottom}A${rx} ${r} 0 0 ${term} ${top}Z`;
}

/*
  A whole Moon as an <svg> (viewBox 0 0 100 100): the dark disc, its lit part,
  and a few craters. o.label makes it an image with a name; without one it is
  hidden from screen readers (the page says the phase in words).
*/
export function moonSVG(day, o = {}){
  const lit = o.lit || 'var(--moon-lit, #FFF4C8)', dark = o.dark || 'var(--moon-dark, #3B3D5C)', stroke = o.stroke || 'var(--moon-line, #23243B)';
  const a11y = o.label ? `role="img" aria-label="${o.label}"` : 'aria-hidden="true"';
  const size = o.size ? ` width="${o.size}" height="${o.size}"` : '';
  const craters = [[36, 34, 7], [62, 58, 9], [40, 68, 5], [66, 30, 4]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000" opacity=".08"/>`).join('');
  return `<svg viewBox="0 0 100 100"${size} ${a11y} class="moon">` +
    `<circle cx="50" cy="50" r="44" fill="${dark}"/>` +
    `<path d="${moonPath(50, 50, 44, day)}" fill="${lit}"/>` +
    craters +
    `<circle cx="50" cy="50" r="44" fill="none" stroke="${stroke}" stroke-width="3"/></svg>`;
}

/* ---------- the year ---------- */

/*
  The Year Wheel shows each line under the month's own number, so each must be
  true of every month in its season. Spring and fall lines are about the
  month: every spring month is warmer than the one before. Summer and winter
  lines are about the whole season, because single months break them: May has
  longer days than August, and February is warmer than December.
*/
export const SEASONS = [
  { id: 'spring', name: 'Spring', emoji: '🌷', temp: 'Getting warmer', day: 'Days getting longer', sun: 'Climbing higher' },
  { id: 'summer', name: 'Summer', emoji: '☀️', temp: 'Hottest season', day: 'Longest days of any season', sun: 'Highest Sun of any season' },
  { id: 'fall', name: 'Fall', emoji: '🍂', temp: 'Getting cooler', day: 'Days getting shorter', sun: 'Sinking lower' },
  { id: 'winter', name: 'Winter', emoji: '❄️', temp: 'Coldest season', day: 'Shortest days of any season', sun: 'Lowest Sun of any season' },
];

/** Spring Mar–May, summer Jun–Aug, fall Sep–Nov, winter Dec–Feb. */
export function seasonOf(month){
  return ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'fall', 'fall', 'fall', 'winter'][((month % 12) + 12) % 12];
}

/*
  A made-up backyard weather journal for central Texas, about 30°N.
  temp: average high, °F (hand-set, close to real central Texas averages).
  daylight: hours from sunrise to sunset on the 15th, worked out from the
  latitude and Earth's tilt, rounded to a tenth of an hour.
  sun: how high the Sun gets at noon, in degrees above the horizon.
*/
const LAT = 30, TILT = 23.44;
const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TEMPS = [62, 66, 73, 80, 87, 92, 96, 97, 91, 82, 71, 63];
const MID = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
const rad = (d) => d * Math.PI / 180;
export const MONTHS = NAMES.map((name, i) => {
  const dec = TILT * Math.sin(2 * Math.PI * (284 + MID[i]) / 365);
  // Sunrise and sunset are when the Sun's top edge crosses the horizon (-0.833°).
  const cosH = (Math.sin(rad(-0.833)) - Math.sin(rad(LAT)) * Math.sin(rad(dec))) / (Math.cos(rad(LAT)) * Math.cos(rad(dec)));
  const daylight = Math.round(2 * Math.acos(cosH) * 180 / Math.PI / 15 * 10) / 10;
  return { m: name.slice(0, 3), name, season: seasonOf(i), temp: TEMPS[i], daylight, sun: Math.round(90 - LAT + dec) };
});

/** "10.2" hours as "10 hours 12 minutes". */
export function hoursText(h){
  const whole = Math.floor(h), min = Math.round((h - whole) * 60);
  return `${whole} hours${min ? ` ${min} minutes` : ''}`;
}
