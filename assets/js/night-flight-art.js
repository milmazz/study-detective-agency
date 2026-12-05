/*
  Drawings for Nova's Night Flight (games/science/night-flight.html): Nova in
  flight, the clouds and stars she meets, the perch she lands on, and the
  rolling hills that slide past underneath. Drawn in the style of
  sky-watch-art.js (thick ink outlines, the same palette variables), so the
  owl in the sky is the owl on the Sky Watch page.

  Each function returns SVG markup as a string, and touches nothing else.
  Most return a <g>'s contents centered on (0, 0), for the scene to move with
  a transform.
*/

const LINE = 'var(--charline)';

/*
  Nova flying to the right. mood: 'idle' | 'happy' | 'think' | 'oops' (just
  bumped a cloud: squeezed-shut eyes, never hurt). flap: 0 (wings up) to 1
  (wings down). About 110 wide and 80 tall.
*/
export function flyingOwlSVG(mood = 'idle', flap = 0){
  const a = Math.round(-38 + 76 * Math.max(0, Math.min(1, flap)));
  const wing = (s) => `<g transform="translate(${s * 20} 0) rotate(${s * a})"><path d="M0 -8C${s * 14} -22 ${s * 40} -21 ${s * 53} -7Q${s * 52} 3 ${s * 45} 4Q${s * 43} 12 ${s * 35} 10Q${s * 31} 18 ${s * 23} 14Q${s * 14} 19 0 10Z" fill="var(--owlwing)" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/><path d="M${s * 10} -10Q${s * 30} -16 ${s * 46} -6" stroke="var(--owl)" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  const eyes = mood === 'happy'
    ? `<path d="M-19 -5q7-8 14 0M5 -5q7-8 14 0" stroke="${LINE}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
    : mood === 'oops'
    ? `<path d="M-18 -10l8 5-8 5M18 -10l-8 5 8 5" stroke="${LINE}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    : mood === 'think'
    ? `<circle cx="-10" cy="-8" r="5" fill="${LINE}"/><circle cx="14" cy="-8" r="5" fill="${LINE}"/><circle cx="-8.5" cy="-9.5" r="1.7" fill="#fff"/><circle cx="15.5" cy="-9.5" r="1.7" fill="#fff"/>`
    : `<circle cx="-9" cy="-4" r="5.5" fill="${LINE}"/><circle cx="15" cy="-4" r="5.5" fill="${LINE}"/><circle cx="-7.3" cy="-5.7" r="1.9" fill="#fff"/><circle cx="16.7" cy="-5.7" r="1.9" fill="#fff"/>`;
  return `<g class="nova-fly">
  <ellipse cx="0" cy="44" rx="20" ry="3" fill="${LINE}" opacity=".18"/>
  ${wing(-1)}${wing(1)}
  <path d="M-22 -16L-27 -40L-8 -26Z" fill="var(--owl)" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M22 -16L27 -40L8 -26Z" fill="var(--owl)" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="0" cy="4" rx="29" ry="29" fill="var(--owl)" stroke="${LINE}" stroke-width="3"/>
  <ellipse cx="2" cy="17" rx="16" ry="12" fill="var(--owlbelly)"/>
  <path d="M-5 14q3 3 6 0M5 14q3 3 6 0M0 21q3 3 6 0" stroke="var(--owlwing)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <circle cx="-10" cy="-5" r="11" fill="#fff" stroke="${LINE}" stroke-width="2.5"/><circle cx="14" cy="-5" r="11" fill="#fff" stroke="${LINE}" stroke-width="2.5"/>
  ${eyes}
  <path d="M-1 3h10l-5 8z" fill="var(--beak)" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M8 -24a5.5 5.5 0 1 1-5-7a4.2 4.2 0 1 0 5 7z" fill="var(--pop)" stroke="${LINE}" stroke-width="1.6"/>
  <g fill="var(--beak)" stroke="${LINE}" stroke-width="1.8"><ellipse cx="-7" cy="33" rx="5" ry="3"/><ellipse cx="9" cy="33" rx="5" ry="3"/></g>
</g>`;
}

/*
  A soft, sleepy cloud, about 130 wide and 70 tall. Its puffs are drawn twice:
  outlines first, then the fill on top, so the outline traces only the outer
  edge. variant picks one of three shapes.
*/
const PUFFS = [
  [[-38, 8, 22], [-14, -6, 28], [16, -10, 30], [42, 6, 22], [0, 12, 26]],
  [[-44, 10, 20], [-20, -2, 26], [8, -14, 28], [36, -2, 26], [54, 12, 16], [10, 12, 24]],
  [[-30, 6, 24], [0, -12, 30], [30, 4, 26], [-6, 14, 22], [22, 16, 18]],
];
export function cloudSVG(variant = 0){
  const p = PUFFS[((variant % 3) + 3) % 3];
  const ring = p.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 3}"/>`).join('');
  const fill = p.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  return `<g class="cloud"><g fill="var(--cloudline)">${ring}</g><g fill="var(--cloud)">${fill}</g>
  <path d="M-12 4q4 4 8 0M8 4q4 4 8 0" stroke="var(--cloudline)" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M-3 13q5 4 10 0" stroke="var(--cloudline)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="-20" cy="11" rx="5" ry="3" fill="#FF8FB1" opacity=".45"/><ellipse cx="26" cy="11" rx="5" ry="3" fill="#FF8FB1" opacity=".45"/></g>`;
}

/*
  A shooting star flying left: a bright head about 14 in radius at (0, 0),
  with a tail that tapers away to the right, about 90 long.
*/
export function cometSVG(){
  return `<g class="comet">
  <path d="M0 -16Q48 -9 94 0Q48 9 0 16Z" fill="#8FD3FF" opacity=".3"/>
  <path d="M0 -9Q40 -4 72 0Q40 4 0 9Z" fill="#FFF4C8" opacity=".75"/>
  <circle r="20" fill="#FFF4C8" opacity=".22"/>
  <circle r="12" fill="#FFF7DA" stroke="#E8C766" stroke-width="2.4"/>
  <path d="M0 -8L2 -2L8 0L2 2L0 8L-2 2L-8 0L-2 -2Z" fill="#fff"/>
</g>`;
}

/* The warning before a shooting star: a soft glow with a "!" in it, about 22 in radius. The page's CSS makes it pulse. */
export function cometWarnSVG(){
  return `<g class="cometwarn">
  <circle r="22" fill="#FF9F7A" opacity=".35"/>
  <circle r="14" fill="#FFE38A" stroke="#0A0F2E" stroke-width="2.4"/>
  <path d="M-2.6 -9H2.6L1.6 2H-1.6Z" fill="#0A0F2E"/><circle cy="6.5" r="2.4" fill="#0A0F2E"/>
</g>`;
}

/*
  The storm cloud: small, dark and grumpy, about 100 wide and 56 tall, with
  one little lightning bolt underneath. Mischievous, not frightening. Drawn
  like cloudSVG: outlines first, then the fill on top.
*/
const STORM_PUFFS = [[-30, 6, 18], [-10, -6, 22], [14, -8, 22], [32, 6, 16], [2, 10, 20]];
export function stormCloudSVG(){
  const ring = STORM_PUFFS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 3}"/>`).join('');
  const fill = STORM_PUFFS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  return `<g class="storm">
  <path d="M2 26L-5 36H0L-3 45L7 32H2L5 26Z" fill="#FFC531" stroke="#8A5A00" stroke-width="1.6" stroke-linejoin="round"/>
  <g fill="#2A2F55">${ring}</g><g fill="#59618F">${fill}</g>
  <path d="M-18 -6L-6 -1M18 -6L6 -1" stroke="#1B1430" stroke-width="3" stroke-linecap="round"/>
  <circle cx="-10" cy="4" r="4" fill="#fff"/><circle cx="10" cy="4" r="4" fill="#fff"/>
  <circle cx="-9" cy="5" r="2" fill="#1B1430"/><circle cx="9" cy="5" r="2" fill="#1B1430"/>
  <path d="M-6 17q6-5 12 0" stroke="#1B1430" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</g>`;
}

/* A five-point star to collect; gold ones are bigger and worth more. */
export function starSVG(gold = false){
  const R = gold ? 17 : 12, r = R * 0.48;
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r : R;
    return `${(d * Math.cos(a)).toFixed(1)},${(d * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  const glow = gold ? `<circle r="${R + 9}" fill="#FFC531" opacity=".22"/>` : `<circle r="${R + 6}" fill="#FFF4C8" opacity=".16"/>`;
  return `<g class="star${gold ? ' gold' : ''}">${glow}<polygon points="${pts}" fill="${gold ? '#FFC531' : '#FFF4C8'}" stroke="${gold ? '#B87400' : '#E8C766'}" stroke-width="2.4" stroke-linejoin="round"/>${gold ? '<circle cx="-4" cy="-4" r="2.4" fill="#fff" opacity=".85"/>' : ''}</g>`;
}

/*
  The perch Nova lands on: an old tree whose branch top is at (0, 0). The trunk
  runs down past the bottom of the sky, so it reaches the ground on any screen.
*/
export function perchSVG(){
  return `<g class="perch">
  <path d="M58 600L52 70Q50 40 66 20L80 -30L92 -24L82 24Q72 50 78 80L86 600Z" fill="#3A2A4F" stroke="#1B1430" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-46 6Q0 -4 60 2L64 14Q4 12 -44 16Z" fill="#4A3763" stroke="#1B1430" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-40 6q-8-10-2-18M-20 4q-4-12 4-16" stroke="#1B1430" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g fill="#2E5A55" stroke="#13302C" stroke-width="3"><circle cx="70" cy="-48" r="38"/><circle cx="112" cy="-24" r="30"/><circle cx="34" cy="-30" r="24"/><circle cx="100" cy="-70" r="26"/></g>
  <g fill="#3F7A70"><circle cx="62" cy="-58" r="12"/><circle cx="106" cy="-34" r="9"/><circle cx="96" cy="-76" r="8"/></g>
  <ellipse cx="-38" cy="-12" rx="7" ry="4" fill="#3F7A70" stroke="#13302C" stroke-width="2" transform="rotate(-30 -38 -12)"/>
</g>`;
}

/*
  Rolling hills with little trees, as a band that repeats every w units, drawn
  2w wide so the scene can slide it by w and start over without a seam. seed
  makes the near and far layers different.
*/
export function skylineSVG(w, h, seed = 0){
  const base = h - (seed ? 70 : 42), amp1 = seed ? 26 : 16, amp2 = seed ? 12 : 8;
  const y = (x) => base - amp1 * Math.sin(2 * Math.PI * x / w * 2 + seed * 1.7) - amp2 * Math.sin(2 * Math.PI * x / w * 5 + seed);
  let d = `M0 ${h + 10}`;
  for (let x = 0; x <= 2 * w; x += w / 40) d += `L${x.toFixed(1)} ${y(x).toFixed(1)}`;
  d += `L${2 * w} ${h + 10}Z`;
  const trees = [];
  for (let k = 0; k < 6; k++) {
    const x0 = (k + 0.3 + 0.4 * Math.abs(Math.sin(k * 7.3 + seed * 3))) * w / 6;
    for (const x of [x0, x0 + w]) {
      const yy = y(x), s = seed ? 0.8 : 1.1;
      trees.push(`<path d="M${(x - 9 * s).toFixed(1)} ${(yy + 4).toFixed(1)}L${x.toFixed(1)} ${(yy - 34 * s).toFixed(1)}L${(x + 9 * s).toFixed(1)} ${(yy + 4).toFixed(1)}Z"/>`);
    }
  }
  return `<path d="${d}"/>${trees.join('')}`;
}
