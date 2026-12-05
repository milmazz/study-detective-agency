/*
  Drawings for Nova's Sky Watch (games/science/sky-watch.html): the two
  characters, the Year Wheel's orbit and gauges, the Moon Lab's view from
  above, and the bar graphs the quiz and the predictor read.

  Every function returns an SVG string and touches nothing else, so the
  content module (and the tests) can import this with no side effects.
  Colors come from the page's CSS variables, with fallbacks for the few
  drawings that are always a night sky.
*/
import { MONTHS, CYCLE, moonPath } from './sky-math.js';

const LINE = 'var(--charline)';

/* Nova, the owl astronomer. mood: 'idle' | 'happy' | 'think'. */
export function owlSVG(mood){
  const eyes = mood === 'happy'
    ? `<path d="M35 52q8-9 16 0M69 52q8-9 16 0" stroke="${LINE}" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : mood === 'think'
    ? `<circle cx="48" cy="46" r="7.5" fill="${LINE}"/><circle cx="82" cy="46" r="7.5" fill="${LINE}"/><circle cx="50" cy="44" r="2.4" fill="#fff"/><circle cx="84" cy="44" r="2.4" fill="#fff"/><path d="M108 18l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="var(--pop)"/>`
    : `<circle cx="44" cy="51" r="8" fill="${LINE}"/><circle cx="78" cy="51" r="8" fill="${LINE}"/><circle cx="46.5" cy="48.5" r="2.6" fill="#fff"/><circle cx="80.5" cy="48.5" r="2.6" fill="#fff"/>`;
  return `<svg class="mascot" viewBox="0 0 120 110" aria-hidden="true">
  <ellipse cx="60" cy="105" rx="34" ry="4" fill="${LINE}" opacity=".12"/>
  <path d="M27 40L22 7L49 25Z" fill="var(--owl)" stroke="${LINE}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M93 40L98 7L71 25Z" fill="var(--owl)" stroke="${LINE}" stroke-width="3.5" stroke-linejoin="round"/>
  <ellipse cx="60" cy="62" rx="44" ry="42" fill="var(--owl)" stroke="${LINE}" stroke-width="3.5"/>
  <path d="M18 60q-9 24 11 36q-3-19 3-31z" fill="var(--owlwing)" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M102 60q9 24-11 36q3-19-3-31z" fill="var(--owlwing)" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="60" cy="82" rx="24" ry="19" fill="var(--owlbelly)"/>
  <path d="M49 77q4 4 8 0M63 77q4 4 8 0M56 88q4 4 8 0" stroke="var(--owlwing)" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <circle cx="43" cy="50" r="17" fill="#fff" stroke="${LINE}" stroke-width="3"/><circle cx="77" cy="50" r="17" fill="#fff" stroke="${LINE}" stroke-width="3"/>
  ${eyes}
  <path d="M53.5 60h13l-6.5 11z" fill="var(--beak)" stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M64 21a8 8 0 1 1-7.5-10a6.2 6.2 0 1 0 7.5 10z" fill="var(--pop)" stroke="${LINE}" stroke-width="2"/>
  <g fill="var(--beak)" stroke="${LINE}" stroke-width="2"><ellipse cx="47" cy="103" rx="7" ry="3.5"/><ellipse cx="73" cy="103" rx="7" ry="3.5"/></g>
</svg>`;
}

/* Gus, the groundhog who keeps mixing things up. mood: 'idle' | 'oops' | 'happy'. */
export function gusSVG(mood){
  const eyes = mood === 'happy'
    ? `<path d="M40 47q6-7 12 0M68 47q6-7 12 0" stroke="${LINE}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
    : `<circle cx="46" cy="46" r="5.5" fill="${LINE}"/><circle cx="74" cy="46" r="5.5" fill="${LINE}"/><circle cx="47.5" cy="44.5" r="1.8" fill="#fff"/><circle cx="75.5" cy="44.5" r="1.8" fill="#fff"/>`;
  const extra = mood === 'oops'
    ? `<path d="M38 38l14-5M82 38l-14-5" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/><path d="M98 30q5 8 0 12q-5-4 0-12z" fill="#8FD3FF" stroke="${LINE}" stroke-width="1.5"/>`
    : '';
  return `<svg class="mascot gus" viewBox="0 0 120 110" aria-hidden="true">
  <ellipse cx="60" cy="105" rx="36" ry="4" fill="${LINE}" opacity=".12"/>
  <ellipse cx="60" cy="80" rx="40" ry="26" fill="var(--gus)" stroke="${LINE}" stroke-width="3.5"/>
  <ellipse cx="60" cy="86" rx="22" ry="16" fill="var(--gusbelly)"/>
  <circle cx="30" cy="27" r="9" fill="var(--gus)" stroke="${LINE}" stroke-width="3"/><circle cx="90" cy="27" r="9" fill="var(--gus)" stroke="${LINE}" stroke-width="3"/>
  <circle cx="30" cy="27" r="4" fill="var(--gusbelly)"/><circle cx="90" cy="27" r="4" fill="var(--gusbelly)"/>
  <ellipse cx="60" cy="50" rx="36" ry="31" fill="var(--gus)" stroke="${LINE}" stroke-width="3.5"/>
  <ellipse cx="60" cy="63" rx="19" ry="13" fill="var(--gusbelly)" stroke="${LINE}" stroke-width="2.5"/>
  ${eyes}${extra}
  <ellipse cx="60" cy="56" rx="7" ry="5" fill="${LINE}"/>
  <path d="M60 61v5" stroke="${LINE}" stroke-width="2.5" stroke-linecap="round"/>
  <rect x="54" y="68" width="6" height="9" rx="1.5" fill="#fff" stroke="${LINE}" stroke-width="2"/><rect x="60" y="68" width="6" height="9" rx="1.5" fill="#fff" stroke="${LINE}" stroke-width="2"/>
  <g fill="var(--gus)" stroke="${LINE}" stroke-width="2.5"><ellipse cx="40" cy="98" rx="10" ry="6"/><ellipse cx="80" cy="98" rx="10" ry="6"/></g>
</svg>`;
}

/* ---------- the Year Wheel ---------- */

const D2R = Math.PI / 180;
/* Where Earth is on its orbit in the middle of a month, as an angle around the
   Sun seen from above the North Pole: 180° (left of the Sun) on June 21, when
   the North Pole leans toward it; 0° (right) in December, leaning away. */
const MID = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
export const orbitAngle = (month) => 180 + (MID[month] - 172) / 365.25 * 360;

/*
  A side view of Earth's orbit, seen from a little above: the Sun in the
  middle, Earth at its spot for the month. The real orbit is almost a circle,
  so it is drawn only as flat as the slant needs: a flatter oval puts Earth
  much nearer the Sun in March and September, which is the distance mix-up
  the page is there to undo. The page says so under the drawing. Earth's axis always leans the same
  way (to the right, 23.5°), so in June the North Pole leans toward the Sun
  and in December away from it. A star marks central Texas.
*/
export function orbitSVG(month, label){
  const cx = 200, cy = 125, R = 146, r = 84;
  const th = orbitAngle(month) * D2R;
  const ex = cx + R * Math.cos(th), ey = cy - r * Math.sin(th);
  const behind = Math.sin(th) > 0.05;
  const er = 19 - 4 * Math.sin(th);
  const away = Math.atan2(ey - cy, ex - cx) / D2R;     // pointing away from the Sun
  const tilt = 23.5 * D2R, ax = Math.sin(tilt), ay = -Math.cos(tilt);
  const pole = er + 9;
  const stars = [[30, 30], [70, 200], [120, 20], [340, 26], [372, 196], [300, 210], [24, 120], [380, 100], [250, 14], [160, 214]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.3 : 2}" fill="#fff" opacity=".8"/>`).join('');
  const marks = [['Mar', 2], ['Jun', 5], ['Sep', 8], ['Dec', 11]].map(([m, i]) => {
    const a = orbitAngle(i) * D2R, x = cx + (R + 0) * Math.cos(a), y = cy - r * Math.sin(a);
    const lx = cx + (R + (Math.abs(Math.cos(a)) > .5 ? 34 : 0)) * Math.cos(a), ly = cy - (r + (Math.abs(Math.sin(a)) > .5 ? 18 : 0)) * Math.sin(a) + 4;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#9FB2FF"/><text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#C9D4FF">${m}</text>`;
  }).join('');
  const sun = `<circle cx="${cx}" cy="${cy}" r="46" fill="#FFC531" opacity=".18"/><circle cx="${cx}" cy="${cy}" r="34" fill="#FFC531" opacity=".3"/>
    <circle cx="${cx}" cy="${cy}" r="25" fill="#FFD45C" stroke="#E8A200" stroke-width="3"/>
    <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#7A4D00">Sun</text>`;
  const earth = `<g transform="translate(${ex.toFixed(1)} ${ey.toFixed(1)})">
    <line x1="${(-ax * pole).toFixed(1)}" y1="${(-ay * pole).toFixed(1)}" x2="${(ax * pole).toFixed(1)}" y2="${(ay * pole).toFixed(1)}" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 3"/>
    <circle r="${er.toFixed(1)}" fill="#3C8DDE" stroke="#0E1A3C" stroke-width="2"/>
    <path d="M${(-er * .5).toFixed(1)} ${(-er * .45).toFixed(1)}q${(er * .4).toFixed(1)} -${(er * .3).toFixed(1)} ${(er * .7).toFixed(1)} ${(er * .1).toFixed(1)}q-${(er * .1).toFixed(1)} ${(er * .5).toFixed(1)} -${(er * .5).toFixed(1)} ${(er * .6).toFixed(1)}z" fill="#57C27A"/>
    <path d="M0 ${-er.toFixed(1)}A${er.toFixed(1)} ${er.toFixed(1)} 0 0 1 0 ${er.toFixed(1)}Z" fill="#06102E" opacity=".55" transform="rotate(${away.toFixed(1)})"/>
    <path d="M${(ax * er * .5).toFixed(1)} ${(ay * er * .5 - 5).toFixed(1)}l1.6 3.4 3.7.4-2.8 2.5.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.8-2.5 3.7-.4z" fill="#FF5C7A" stroke="#fff" stroke-width=".8"/>
    <text x="${(ax * pole + 4).toFixed(1)}" y="${(ay * pole - 2).toFixed(1)}" font-size="11" font-weight="800" fill="#fff">N</text>
  </g>`;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg viewBox="0 0 400 250" ${a11y} class="orbit"><rect width="400" height="250" rx="18" fill="#101A3F"/>${stars}
    <ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${r}" fill="none" stroke="#5D6FB8" stroke-width="2" stroke-dasharray="5 5"/>${marks}
    ${behind ? earth + sun : sun + earth}</svg>`;
}

/* A thermometer filled to an average high (°F). */
export function thermoSVG(temp){
  const p = Math.max(0, Math.min(1, (temp - 50) / 50));
  const h = 92 * p, col = `hsl(${Math.round(215 - 205 * p)} 85% 55%)`;
  return `<svg viewBox="0 0 86 150" aria-hidden="true" class="gauge">
    <rect x="25" y="10" width="20" height="104" rx="10" fill="var(--surface)" stroke="var(--ink)" stroke-width="3"/>
    <rect x="30" y="${(108 - h).toFixed(1)}" width="10" height="${(h + 8).toFixed(1)}" rx="5" fill="${col}"/>
    <circle cx="35" cy="124" r="16" fill="${col}" stroke="var(--ink)" stroke-width="3"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<line x1="47" y1="${108 - i * 18.4}" x2="54" y2="${108 - i * 18.4}" stroke="var(--muted)" stroke-width="2"/>`).join('')}
    <text x="58" y="20" font-size="10" fill="var(--muted)">100°</text><text x="58" y="112" font-size="10" fill="var(--muted)">50°</text></svg>`;
}

/* A 24-hour bar: daylight in the middle, night at both ends. */
export function daylightSVG(hours){
  const w = 280, x0 = 10, dw = w * hours / 24, ds = x0 + (w - dw) / 2;
  const stars = [24, 46, 252, 274].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 26 : 18}" r="1.6" fill="#fff"/>`).join('');
  return `<svg viewBox="0 0 300 64" aria-hidden="true" class="gauge">
    <rect x="${x0}" y="8" width="${w}" height="30" rx="15" fill="#1C2A5E"/>${stars}
    <rect x="${ds.toFixed(1)}" y="8" width="${dw.toFixed(1)}" height="30" fill="#FFD45C"/>
    <rect x="${x0}" y="8" width="${w}" height="30" rx="15" fill="none" stroke="var(--ink)" stroke-width="2.5"/>
    <circle cx="150" cy="23" r="8" fill="#FFB000" stroke="#C47A00" stroke-width="2"/>
    <text x="${x0}" y="58" font-size="11" fill="var(--muted)">midnight</text><text x="150" y="58" font-size="11" fill="var(--muted)" text-anchor="middle">noon</text><text x="${x0 + w}" y="58" font-size="11" fill="var(--muted)" text-anchor="end">midnight</text></svg>`;
}

/* How high the noon Sun climbs over a little house, and the shadow it casts. */
export function sunHeightSVG(deg){
  const ox = 200, oy = 128, R = 112, a = deg * D2R;
  const sx = ox - R * Math.cos(a), sy = oy - R * Math.sin(a);
  const shadow = Math.min(150, 34 / Math.tan(a));
  return `<svg viewBox="0 0 300 150" aria-hidden="true" class="gauge">
    <path d="M${ox - R} ${oy}A${R} ${R} 0 0 1 ${ox} ${oy - R}" fill="none" stroke="var(--line)" stroke-width="2.5" stroke-dasharray="5 5"/>
    <line x1="${ox}" y1="${oy}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="#FFB000" stroke-width="2" stroke-dasharray="3 4" opacity=".8"/>
    <path d="M${ox + 22} ${oy}L${(ox + 22 + shadow).toFixed(1)} ${oy}L${ox + 22} ${oy - 34}z" fill="var(--ink)" opacity=".18"/>
    <rect x="${ox - 22}" y="${oy - 26}" width="44" height="26" fill="var(--pop-soft)" stroke="var(--ink)" stroke-width="2.5"/>
    <path d="M${ox - 28} ${oy - 24}L${ox} ${oy - 44}L${ox + 28} ${oy - 24}z" fill="var(--oops)" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="${ox - 6}" y="${oy - 14}" width="12" height="14" fill="var(--ink)" opacity=".55"/>
    <line x1="10" y1="${oy}" x2="290" y2="${oy}" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>
    <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="13" fill="#FFD45C" stroke="#E8A200" stroke-width="3"/>
    <text x="${ox - R + 4}" y="${oy + 16}" font-size="11" fill="var(--muted)">horizon</text></svg>`;
}

/* ---------- the Moon Lab ---------- */

/*
  Sun, Earth and Moon from above, with sunlight coming from the right as on
  the study guide's diagram. The Moon travels counterclockwise; its sunny half
  always faces the Sun, and a dot marks the side that always faces Earth.
*/
export function moonLabSVG(day){
  const cx = 170, cy = 150, R = 104;
  const p = ((day % CYCLE) + CYCLE) % CYCLE / CYCLE, a = p * 2 * Math.PI;
  const mx = cx + R * Math.cos(a), my = cy - R * Math.sin(a);
  const rays = [40, 80, 120, 160, 200, 240, 280].map((y) => `<line x1="392" y1="${y}" x2="322" y2="${y}" stroke="#FFD45C" stroke-width="3" stroke-linecap="round" opacity=".55" marker-end="url(#ar)"/>`).join('');
  const ticks = Array.from({ length: 8 }, (_, i) => { const b = i / 8 * 2 * Math.PI; return `<circle cx="${(cx + R * Math.cos(b)).toFixed(1)}" cy="${(cy - R * Math.sin(b)).toFixed(1)}" r="3" fill="#5D6FB8"/>`; }).join('');
  const face = [mx + 9 * Math.cos(a + Math.PI), my - 9 * Math.sin(a + Math.PI)];
  return `<svg viewBox="0 0 400 300" role="img" aria-label="Sun, Earth and Moon seen from above. Sunlight comes from the right. The Moon is on day ${Math.round(day)} of its trip around Earth." class="lab">
    <defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#FFD45C"/></marker></defs>
    <rect width="400" height="300" rx="18" fill="#101A3F"/>
    <circle cx="440" cy="150" r="80" fill="#FFD45C" stroke="#E8A200" stroke-width="4"/>
    <text x="382" y="155" text-anchor="middle" font-size="13" font-weight="800" fill="#7A4D00" transform="rotate(-90 382 150)">SUN</text>
    ${rays}
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#5D6FB8" stroke-width="2" stroke-dasharray="5 5"/>${ticks}
    <line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#C9D4FF" stroke-width="2" stroke-dasharray="2 5"/>
    <circle cx="${cx}" cy="${cy}" r="28" fill="#3C8DDE" stroke="#0E1A3C" stroke-width="2"/>
    <path d="M${cx - 12} ${cy - 14}q10-8 18 2q-3 13-13 15z" fill="#57C27A"/><path d="M${cx + 4} ${cy + 8}q8-2 12 6q-6 8-12 4z" fill="#57C27A"/>
    <path d="M${cx} ${cy - 28}A28 28 0 0 0 ${cx} ${cy + 28}Z" fill="#06102E" opacity=".55"/>
    <text x="${cx}" y="${cy + 46}" text-anchor="middle" font-size="12" font-weight="800" fill="#C9D4FF">EARTH</text>
    <g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)})">
      <circle r="15" fill="#3B3D5C" stroke="#C9D4FF" stroke-width="1.5"/>
      <path d="M0 -15A15 15 0 0 1 0 15Z" fill="#FFF4C8"/>
      <circle r="15" fill="none" stroke="#23243B" stroke-width="2"/>
    </g>
    <circle cx="${face[0].toFixed(1)}" cy="${face[1].toFixed(1)}" r="3.2" fill="#FF5C7A"/>
    <text x="14" y="24" font-size="12" font-weight="700" fill="#C9D4FF">Seen from above</text>
    <text x="14" y="288" font-size="11" fill="#9FB2FF">● pink dot: the side that always faces Earth</text></svg>`;
}

/* ---------- graphs ---------- */

/*
  A bar graph. bars: [{label, value}], o: {unit, title, max, min, color, label}.
  o.label is the text alternative; the quiz requires one on every figure.
*/
export function barGraph(bars, o){
  const W = 320, H = 200, left = 40, bottom = 160, top = 30, n = bars.length;
  const min = o.min ?? 0, max = o.max ?? Math.max(...bars.map((b) => b.value));
  const bw = Math.min(52, (W - left - 16) / n * .62), gap = (W - left - 16) / n;
  const y = (v) => bottom - (v - min) / (max - min) * (bottom - top);
  const grid = (o.ticks || []).map((v) => `<line x1="${left}" y1="${y(v).toFixed(1)}" x2="${W - 8}" y2="${y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1.5"/><text x="${left - 6}" y="${(y(v) + 4).toFixed(1)}" font-size="11" text-anchor="end" fill="var(--muted)">${v}</text>`).join('');
  const body = bars.map((b, i) => {
    const x = left + 8 + i * gap + (gap - bw) / 2, yy = y(b.value);
    return `<rect x="${x.toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${(bottom - yy).toFixed(1)}" rx="5" fill="${b.color || o.color || 'var(--accent)'}"/>
      <text x="${(x + bw / 2).toFixed(1)}" y="${(yy - 6).toFixed(1)}" font-size="13" font-weight="800" text-anchor="middle" fill="var(--ink)">${b.value}${o.unit || ''}</text>
      <text x="${(x + bw / 2).toFixed(1)}" y="${bottom + 17}" font-size="12" font-weight="700" text-anchor="middle" fill="var(--ink)">${b.label}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="${o.label}" class="graph">
    <text x="${W / 2}" y="16" font-size="13" font-weight="800" text-anchor="middle" fill="var(--ink)">${o.title}</text>
    ${grid}<line x1="${left}" y1="${bottom}" x2="${W - 8}" y2="${bottom}" stroke="var(--ink)" stroke-width="2"/>${body}</svg>`;
}

/* A month-by-month graph straight from the journal. key: 'temp' | 'daylight'. */
export function journalGraph(months, key, o = {}){
  const isT = key === 'temp';
  const bars = months.map((i) => ({ label: o.mystery ? `Month ${months.indexOf(i) + 1}` : MONTHS[i].m, value: MONTHS[i][key] }));
  const title = isT ? 'Average high temperature (°F)' : 'Hours of daylight';
  const label = `Bar graph, ${title[0].toLowerCase() + title.slice(1)}: ` + bars.map((b) => `${b.label} ${b.value}${isT ? ' degrees' : ' hours'}`).join(', ') + '.';
  return barGraph(bars, {
    title, label, unit: isT ? '°' : '',
    min: isT ? 40 : 8, max: isT ? 100 : 15, ticks: isT ? [50, 70, 90] : [10, 12, 14],
    color: isT ? 'var(--warm)' : 'var(--daycol)',
  });
}

/* A small Sun-and-Earth drawing for the "tilted toward the Sun" question. */
export function tiltFig(towardSun){
  const lean = towardSun ? -23.5 : 23.5, L = 50;
  const ax = Math.sin(lean * D2R), ay = -Math.cos(lean * D2R);
  return `<svg viewBox="0 0 320 150" width="320" role="img" aria-label="The Sun on the left and Earth on the right. Earth's North Pole is tilted ${towardSun ? 'toward' : 'away from'} the Sun." class="graph">
    <rect width="320" height="150" rx="16" fill="#101A3F"/>
    <circle cx="30" cy="75" r="56" fill="#FFD45C" stroke="#E8A200" stroke-width="4"/>
    ${[45, 75, 105].map((y) => `<line x1="100" y1="${y}" x2="180" y2="${y}" stroke="#FFD45C" stroke-width="3" opacity=".6" stroke-linecap="round"/>`).join('')}
    <g transform="translate(240 75)">
      <circle r="34" fill="#3C8DDE" stroke="#0E1A3C" stroke-width="2"/>
      <path d="M0 -34A34 34 0 0 1 0 34Z" fill="#06102E" opacity=".55"/>
      <line x1="${(-ax * L).toFixed(1)}" y1="${(-ay * L).toFixed(1)}" x2="${(ax * L).toFixed(1)}" y2="${(ay * L).toFixed(1)}" stroke="#fff" stroke-width="3" stroke-dasharray="6 4" stroke-linecap="round"/>
      <path d="M${(ax * 17).toFixed(1)} ${(ay * 17 - 6).toFixed(1)}l2 4.2 4.6.5-3.4 3.1 1 4.5-4.2-2.4-4.2 2.4 1-4.5-3.4-3.1 4.6-.5z" fill="#FF5C7A" stroke="#fff" stroke-width="1"/>
      <text x="${(ax * L + (towardSun ? -14 : 6)).toFixed(1)}" y="${(ay * L - 4).toFixed(1)}" font-size="13" font-weight="800" fill="#fff">N</text>
    </g></svg>`;
}
