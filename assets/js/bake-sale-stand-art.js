/*
  Drawings for Biscuit's Bake Sale Stand (games/math/bake-sale-stand.html):
  Biscuit with his outfit slots, the stall with its decoration slots, the
  customers, the fundraiser jar, shop icons and the cash drawer's money.

  Every function returns an SVG string. Outlines and fills that must read on
  both the light and the dark page are fixed colours on light fills (the way
  the Bake Sale's own Biscuit is drawn); the sky and the ground behind the
  stall come from CSS variables, so the scene follows the page's theme.
  Drawings are decorative (aria-hidden) unless a function says otherwise: the
  engine names what is worn and what is in the jar in words.
*/
import { bunSVG, G } from './decimal-bakery-content.js';
import { H } from './decimal-bake-sale-content.js';

const INK = '#3A2233', FUR = '#F3D3A6', DARK = '#B9773D', MUZZLE = '#FFF1DE', BLUSH = '#FFB3C7';
const WOOD = '#E8B878', WOOD_DARK = '#C98A5A', STRING = '#9C8BAA';

/* ---------- Biscuit: a 120 x 146 box, facing the customer ---------- */

/* Each outfit piece, drawn where it sits on him. */
const OUTFIT = {
  'chef-hat': `<rect x="40" y="29" width="40" height="11" rx="3" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M41 31q-14-4-8-16q6-10 16-6q6-12 23-4q14-2 14 12q6 10-6 14z" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M52 23q2 4 0 8M66 21q2 5 0 10" stroke="#E7DCE3" stroke-width="2" fill="none"/>`,
  beret: `<path d="M30 38q4-20 30-22q30 0 32 16q-2 8-30 10q-28 0-32-4z" fill="#FF5F7E" stroke="${INK}" stroke-width="2.5"/><path d="M58 17q-2-7 3-9" stroke="#2F9E5B" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M60 15q8-6 12 0q-6 3-12 0z" fill="#3DBB6E" stroke="${INK}" stroke-width="1.5"/><g fill="#FFF3C9"><ellipse cx="44" cy="30" rx="1.6" ry="2.4"/><ellipse cx="56" cy="26" rx="1.6" ry="2.4"/><ellipse cx="70" cy="27" rx="1.6" ry="2.4"/><ellipse cx="80" cy="33" rx="1.6" ry="2.4"/><ellipse cx="62" cy="35" rx="1.6" ry="2.4"/></g>`,
  bowtie: `<path d="M60 101l-15-9v18zM60 101l15-9v18z" fill="#4DA3FF" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><g fill="#fff"><circle cx="50" cy="97" r="1.8"/><circle cx="51" cy="105" r="1.8"/><circle cx="70" cy="97" r="1.8"/><circle cx="69" cy="105" r="1.8"/></g><circle cx="60" cy="101" r="4.5" fill="#2F7FD6" stroke="${INK}" stroke-width="2"/>`,
  stars: `<path d="M58 61h4" stroke="${INK}" stroke-width="3"/>${[49, 71].map((x) => `<path d="${star(x, 62, 12, 5.5)}" fill="#2B2440" stroke="#FF5FA2" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 4} ${58}l3 -2" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`).join('')}`,
  'cupcake-hat': `<path d="M40 42l4-14h32l4 14z" fill="#FF8FB1" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 29l-1 13M60 29v13M70 29l1 13" stroke="#D63F86" stroke-width="2"/><path d="M38 29q0-20 22-20q22 0 22 20q-3 4-7 1q-4 4-8 0q-4 4-7 0q-4 4-7 0q-4 4-8 0q-4 3-7-1z" fill="#FFF3C9" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><g stroke-width="2.5" stroke-linecap="round"><path d="M48 18l3 2" stroke="#5DA9FF"/><path d="M66 15l3-1" stroke="#4FCB9F"/><path d="M57 22l-2 2" stroke="#FF5F7E"/><path d="M73 22l2 2" stroke="#A77BF3"/></g><circle cx="60" cy="9" r="4.5" fill="#E0303F" stroke="${INK}" stroke-width="2"/><path d="M60 6q2-5 6-5" stroke="#2F9E5B" stroke-width="2" fill="none"/>`,
  scarf: `<path d="M35 95q25 11 50 0v10q-25 11-50 0z" fill="#5DA9FF" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M43 97.5v9.5M52 99.5v10M68 99.5v10M77 97.5v9.5" stroke="#fff" stroke-width="3"/><path d="M64 104l5 26h-11l-1-24z" fill="#5DA9FF" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M61 113h7M62 121h7" stroke="#fff" stroke-width="3"/><path d="M58 130l-1 4M62 130v4M66 130l1 4" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  'round-specs': `<g fill="#DDF3FF" fill-opacity=".45" stroke="#7A4B9E" stroke-width="3"><circle cx="49" cy="61" r="9.5"/><circle cx="71" cy="61" r="9.5"/></g><path d="M58.5 60q1.5-3 3 0M39.5 59l-8-3M80.5 59l8-3" stroke="#7A4B9E" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M44 57l3-3M66 57l3-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  'cherry-apron': `<path d="M49 102l-6-10M71 102l6-10" stroke="#fff" stroke-width="3"/><path d="M46 102h28l11 46h-50z" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M36.5 142h47" stroke="#FF5F7E" stroke-width="4"/>${[[47, 115.5], [73, 115.5], [49, 124], [76, 124], [60, 124], [54, 137], [67, 137]].map(([x, y]) => `<path d="M${x} ${y - 3.4}q1-5 4-6" stroke="#2F9E5B" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="3.4" fill="#E0303F" stroke="${INK}" stroke-width="1.5"/>`).join('')}`,
  crown: `<path d="M37 40l-3-24l13 10l13-17l13 17l13-10l-3 24z" fill="#FFC531" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="37" y="34" width="46" height="7" fill="#F2A900" stroke="${INK}" stroke-width="2"/><circle cx="60" cy="27" r="4" fill="#FF5F7E" stroke="${INK}" stroke-width="1.5"/><circle cx="46" cy="31" r="2.8" fill="#5DA9FF" stroke="${INK}" stroke-width="1.2"/><circle cx="74" cy="31" r="2.8" fill="#4FCB9F" stroke="${INK}" stroke-width="1.2"/><circle cx="34" cy="16" r="2.5" fill="#FFE066" stroke="${INK}" stroke-width="1.2"/><circle cx="60" cy="9" r="2.5" fill="#FFE066" stroke="${INK}" stroke-width="1.2"/><circle cx="86" cy="16" r="2.5" fill="#FFE066" stroke="${INK}" stroke-width="1.2"/>`,
  medal: `<path d="M47 92l9 8h8l9-8" fill="none" stroke="#D63F86" stroke-width="6" stroke-linejoin="round"/><circle cx="60" cy="106" r="9" fill="#FFC531" stroke="${INK}" stroke-width="2.5"/><path d="${star(60, 106, 6, 2.6)}" fill="#FFF3C9" stroke="#C98A00" stroke-width="1"/>`,
  'rainbow-apron': `<path d="M49 102l-6-10M71 102l6-10" stroke="#fff" stroke-width="3"/>${['#FF6B6B', '#FFB347', '#FFE066', '#6BD47F', '#5DA9FF', '#A77BF3'].map((c, k) => `<path d="M${(46 + (28 / 6) * k).toFixed(2)} 102H${(46 + (28 / 6) * (k + 1)).toFixed(2)}L${(35 + (50 / 6) * (k + 1)).toFixed(2)} 148H${(35 + (50 / 6) * k).toFixed(2)}z" fill="${c}"/>`).join('')}<path d="M46 102h28l11 46h-50z" fill="none" stroke="${INK}" stroke-width="2.5"/><rect x="52" y="111" width="16" height="10" rx="2" fill="none" stroke="#fff" stroke-width="2"/>`,
};

/* A five-pointed star path centred on (cx, cy). */
function star(cx, cy, R, r){
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? r : R;
    d += `${k ? 'L' : 'M'}${(cx + rad * Math.cos(a)).toFixed(1)} ${(cy + rad * Math.sin(a)).toFixed(1)}`;
  }
  return d + 'z';
}

const piece = (id) => (OUTFIT[id] ? `<g data-worn="${id}">${OUTFIT[id]}</g>` : '');

/** Biscuit's drawing without its <svg>: worn = { hat, neckwear, glasses, apron }, mood = idle | happy | think. */
export function biscuitG(worn = {}, mood = 'idle'){
  const eyes = mood === 'happy'
    ? `<path d="M44 63q6-7 12 0M64 63q6-7 12 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
    : mood === 'think'
      ? `<circle cx="51" cy="59" r="4.8" fill="${INK}"/><circle cx="71" cy="59" r="4.8" fill="${INK}"/><circle cx="52.5" cy="57.5" r="1.7" fill="#fff"/><circle cx="72.5" cy="57.5" r="1.7" fill="#fff"/><path d="M64 48q7-4 13 1" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
      : `<circle cx="50" cy="62" r="5.2" fill="${INK}"/><circle cx="70" cy="62" r="5.2" fill="${INK}"/><circle cx="51.6" cy="60.4" r="1.9" fill="#fff"/><circle cx="71.6" cy="60.4" r="1.9" fill="#fff"/>`;
  const mouth = mood === 'happy'
    ? `<path d="M52 80q8 8 16 0" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M57 83q3 8 6 0" fill="#FF7FA3" stroke="${INK}" stroke-width="1.5"/>`
    : mood === 'think' ? `<path d="M56 82h8" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`
      : `<path d="M54 80q6 5 12 0" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  return `<g class="biscuit">
  <path d="M38 46q-18 4-16 34q2 10 12 4q4-16 10-34z" fill="${DARK}" stroke="${INK}" stroke-width="3"/>
  <path d="M82 46q18 4 16 34q-2 10-12 4q-4-16-10-34z" fill="${DARK}" stroke="${INK}" stroke-width="3"/>
  <path d="M24 148q-2-46 36-50q38 4 36 50z" fill="${FUR}" stroke="${INK}" stroke-width="3.5"/>
  ${piece(worn.apron)}${piece(worn.neckwear)}
  <circle cx="60" cy="64" r="30" fill="${FUR}" stroke="${INK}" stroke-width="3.5"/>
  <ellipse cx="72" cy="60" rx="10" ry="9" fill="${DARK}" opacity=".45"/>
  <ellipse cx="41" cy="75" rx="5" ry="3" fill="${BLUSH}"/><ellipse cx="79" cy="75" rx="5" ry="3" fill="${BLUSH}"/>
  ${eyes}
  <ellipse cx="60" cy="77" rx="14" ry="10" fill="${MUZZLE}" stroke="${INK}" stroke-width="2.5"/>
  <ellipse cx="60" cy="72" rx="5.5" ry="4" fill="${INK}"/>
  ${mouth}${piece(worn.glasses)}${piece(worn.hat)}
</g>`;
}

export function biscuitSVG(worn, mood){
  return `<svg class="mascot biscuit-svg" data-mood="${mood || 'idle'}" viewBox="0 0 120 148" aria-hidden="true" focusable="false">${biscuitG(worn, mood)}</svg>`;
}

/* Dottie, the bunny from the Bake Sale page, hosts the start, shop and receipt. */
export const dottieSVG = (mood = 'happy') => bunSVG(mood);

/* ---------- the stall: a 420 x 250 scene ---------- */

/* Decorations, each drawn where it hangs. The plain awning and sign are what the stall has before the shop. */
const STALL = {
  awning(colour, id){
    let s = '';
    for (let k = 0; k < 12; k++) {
      const x = 30 + k * 23.5, c = k % 2 ? '#FFFFFF' : colour;
      s += `<rect x="${x}" y="28" width="23.5" height="34" fill="${c}"/><path d="M${x} 62a11.75 11.75 0 0 0 23.5 0z" fill="${c}" stroke="${INK}" stroke-width="2"/>`;
    }
    return `<g data-part="${id}">${s}<rect x="30" y="28" width="282" height="34" fill="none" stroke="${INK}" stroke-width="2.5"/></g>`;
  },
  sign(id){
    if (id === 'glitter-sign') {
      const sparkle = (x, y, r) => `<path d="M${x} ${y - r}q1.5 ${r - 1.5} ${r} ${r}q${1.5 - r} 1.5 -${r} ${r}q-1.5 ${1.5 - r} -${r} -${r}q${r - 1.5} -1.5 ${r} -${r}z" fill="#FFE066"/>`;
      return `<g data-part="glitter-sign"><rect x="106" y="2" width="130" height="32" rx="8" fill="#8E5BD6" stroke="#FFC531" stroke-width="3"/><text x="171" y="24" text-anchor="middle" font-size="17" font-weight="800" fill="#fff" font-family="var(--display)">BAKE SALE</text><g class="sparkles">${sparkle(116, 10, 5)}${sparkle(228, 26, 5)}${sparkle(226, 9, 3.5)}${sparkle(118, 27, 3.5)}</g></g>`;
    }
    return `<g data-part="plain-sign"><rect x="111" y="4" width="120" height="28" rx="5" fill="${WOOD}" stroke="${INK}" stroke-width="2.5"/><text x="171" y="24" text-anchor="middle" font-size="16" font-weight="800" fill="${INK}" font-family="var(--display)">BAKE SALE</text></g>`;
  },
  lights(){
    const cols = ['#FF5F7E', '#FFC531', '#4FCB9F', '#5DA9FF', '#A77BF3'];
    let b = '';
    for (let k = 0; k < 11; k++) { const x = 44 + k * 25, y = 78 + (k % 2) * 3; b += `<path d="M${x} ${y - 6}v4" stroke="${INK}" stroke-width="2"/><ellipse class="bulb" style="--k:${k}" cx="${x}" cy="${y + 2}" rx="4.5" ry="6" fill="${cols[k % 5]}" stroke="${INK}" stroke-width="1.5"/>`; }
    return `<g data-part="twinkle"><path d="M36 70q68 14 136 2q68-12 136 2" stroke="${INK}" stroke-width="2" fill="none"/>${b}</g>`;
  },
  bunting(){
    const cols = ['#FF5F7E', '#FFB3C7', '#D63F86'];
    let h = '';
    for (let k = 0; k < 9; k++) { const x = 70 + k * 26, y = 197 + 4 * Math.sin((k / 8) * Math.PI); h += `<path d="M${x} ${y + 4}c-6-8-16-2-10 6l10 10l10-10c6-8-4-14-10-6z" fill="${cols[k % 3]}" stroke="${INK}" stroke-width="1.5"/>`; }
    return `<g data-part="hearts"><path d="M40 194q134 12 268 0" stroke="${INK}" stroke-width="2" fill="none"/>${h}</g>`;
  },
  cloth(id = 'plain-cloth'){
    const look = {
      'plain-cloth': { base: '#FFFFFF', hem: '#FFFFFF', edge: '#F4A3C4', over: '' },
      'gingham-cloth': { base: '#FFFFFF', hem: '#FF9AA8', edge: '#E0303F', over: gingham() },
      'sparkle-cloth': { base: '#C9B3F5', hem: '#B79CF2', edge: '#8E5BD6', over: sparkles() },
    }[id];
    let hem = '';
    for (let k = 0; k < 12; k++) hem += `<path d="M${36 + k * 23} 188a11.5 11.5 0 0 0 23 0z" fill="${look.hem}" stroke="${look.edge}" stroke-width="2"/>`;
    return `<g data-part="${id}"><rect x="36" y="160" width="276" height="28" fill="${look.base}"/>${look.over}${hem}<path d="M36 160h276" stroke="${look.edge}" stroke-width="3"/></g>`;
  },
  flags(){
    const cols = ['#FF6B6B', '#FFB347', '#FFE066', '#6BD47F', '#5DA9FF', '#A77BF3'];
    let f = '';
    for (let k = 0; k < 10; k++) { const x = 58 + k * 25.8, t = (x - 40) / 268, y = 194 + 24 * t * (1 - t); f += `<path d="M${x - 9} ${y.toFixed(1)}h18l-9 17z" fill="${cols[k % 6]}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`; }
    return `<g data-part="flag-bunting"><path d="M40 194q134 12 268 0" stroke="${INK}" stroke-width="2" fill="none"/>${f}</g>`;
  },
  balloons(){
    const b = (x, y, c) => `<path d="M${x} ${y + 13}q-3 14 3 30" stroke="${STRING}" stroke-width="1.5" fill="none"/><ellipse cx="${x}" cy="${y}" rx="10" ry="12.5" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M${x - 2} ${y + 12}l2 3l2-3z" fill="${c}" stroke="${INK}" stroke-width="1.2"/><path d="M${x - 5} ${y - 6}q2-4 5-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>`;
    return `<g data-part="balloons">${b(36, 74, '#FF5F7E')}${b(54, 66, '#FFE066')}${b(46, 92, '#5DA9FF')}${b(290, 66, '#4FCB9F')}${b(308, 76, '#A77BF3')}${b(298, 94, '#FF9DC2')}</g>`;
  },
  lanterns(){
    const cols = ['#FF5F7E', '#FFC531', '#4FCB9F', '#5DA9FF', '#A77BF3'];
    let l = '';
    [82, 112, 226, 256].forEach((x, k) => { const y = 84 + (k % 2) * 4, c = cols[k % 5]; l += `<path d="M${x} ${y - 12}v5" stroke="${INK}" stroke-width="2"/><rect x="${x - 5}" y="${y - 8}" width="10" height="3" fill="${INK}"/><ellipse class="bulb" style="--k:${k}" cx="${x}" cy="${y + 5}" rx="11" ry="13" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M${x - 6} ${y - 6}q-3 11 0 22M${x + 6} ${y - 6}q3 11 0 22" stroke="${INK}" stroke-width="1" fill="none" opacity=".5"/><rect x="${x - 5}" y="${y + 17}" width="10" height="3" fill="${INK}"/>`; });
    return `<g data-part="lanterns"><path d="M36 70q68 14 136 2q68-12 136 2" stroke="${INK}" stroke-width="2" fill="none"/>${l}</g>`;
  },
};
function gingham(){
  let g = '';
  for (let k = 0; k < 12; k++) g += `<rect x="${36 + k * 23}" y="160" width="11.5" height="28" fill="#FF9AA8" opacity=".55"/>`;
  return `${g}<rect x="36" y="167" width="276" height="7" fill="#FF9AA8" opacity=".55"/><rect x="36" y="181" width="276" height="7" fill="#FF9AA8" opacity=".55"/>`;
}
function sparkles(){
  let s = '';
  for (let k = 0; k < 10; k++) { const x = 48 + k * 28, y = 168 + (k % 2) * 10; s += `<path d="M${x} ${y - 5}l1.4 3.6l3.6 1.4l-3.6 1.4l-1.4 3.6l-1.4-3.6l-3.6-1.4l3.6-1.4z" fill="#FFF3C9"/>`; }
  return s;
}
/* Each decoration by its item id: what stallSVG hangs and what the shop shows. */
const DECOR = {
  'mint-awning': () => STALL.awning('#8FE3C6', 'mint-awning'),
  'lemon-awning': () => STALL.awning('#FFE066', 'lemon-awning'),
  'glitter-sign': () => STALL.sign('glitter-sign'),
  twinkle: () => STALL.lights(),
  lanterns: () => STALL.lanterns(),
  hearts: () => STALL.bunting(),
  'flag-bunting': () => STALL.flags(),
  balloons: () => STALL.balloons(),
  'gingham-cloth': () => STALL.cloth('gingham-cloth'),
  'sparkle-cloth': () => STALL.cloth('sparkle-cloth'),
};
const hang = (id) => (DECOR[id] ? DECOR[id]() : '');

const treats = `<g aria-hidden="true">
  <path d="M64 158l-6-18h28l-6 18z" fill="#FF8FB1" stroke="${INK}" stroke-width="2"/><path d="M56 141q0-14 16-16q16 2 16 16z" fill="#FFF3C9" stroke="${INK}" stroke-width="2"/><circle cx="72" cy="122" r="4" fill="#E0303F" stroke="${INK}" stroke-width="1.5"/>
  <ellipse cx="270" cy="156" rx="20" ry="5" fill="#D9955B" stroke="${INK}" stroke-width="2"/><ellipse cx="270" cy="150" rx="20" ry="5" fill="#E8A86B" stroke="${INK}" stroke-width="2"/><ellipse cx="270" cy="144" rx="20" ry="5" fill="#D9955B" stroke="${INK}" stroke-width="2"/><g fill="#6B3E26"><circle cx="262" cy="143" r="1.8"/><circle cx="274" cy="145" r="1.8"/><circle cx="280" cy="142" r="1.5"/></g>
</g>`;

/*
  Biscuit at the stall. The gap between the awning's scallops (down to y 74)
  and the counter (y 160) is shorter than he is, so he stands with his face
  just below the scallops and his chest down to his local y 128 above the
  counter: that is where the neckwear and apron patterns are drawn. His hat
  pokes up into the awning, so it is drawn after it; so are the balloons.
*/
const AT = 'translate(112 42) scale(.92)';

/**
 * The whole stall: worn = the save's worn map (outfit and decoration slots),
 * parts = { mood, customer: kind or null, arriving }.
 */
export function stallSVG(worn = {}, { mood = 'idle', customer = null, arriving = false } = {}){
  return `<svg class="stall-svg" viewBox="0 0 420 250" aria-hidden="true" focusable="false">
  <rect width="420" height="250" fill="var(--sky)"/><rect y="222" width="420" height="28" fill="var(--ground)"/>
  <rect x="44" y="40" width="10" height="184" fill="${WOOD_DARK}" stroke="${INK}" stroke-width="2"/><rect x="288" y="40" width="10" height="184" fill="${WOOD_DARK}" stroke="${INK}" stroke-width="2"/>
  ${hang(worn.lights)}
  <g transform="${AT}">${biscuitG({ ...worn, hat: null }, mood)}</g>
  <rect x="36" y="160" width="276" height="64" fill="${WOOD}" stroke="${INK}" stroke-width="2.5"/>
  ${DECOR[worn.tablecloth] ? hang(worn.tablecloth) : STALL.cloth()}${treats}
  ${DECOR[worn.awning] ? hang(worn.awning) : STALL.awning('#FF9DC2', 'plain-awning')}
  ${worn.hat ? `<g transform="${AT}">${piece(worn.hat)}</g>` : ''}${hang(worn.bunting)}${STALL.sign(worn.sign)}
  ${customer ? `<g transform="translate(316 100)"><g class="cust${arriving ? ' arriving' : ''}">${customerG(customer)}</g></g>` : ''}
</svg>`;
}

/* ---------- customers: a 100 x 130 box ---------- */

export const CUSTOMER_KINDS = ['bunny', 'cat', 'bear', 'frog', 'fox'];
const LOOK = {
  bunny: { fur: '#FFFFFF', shirt: '#8ED1DC', ears: `<path d="M38 38q-10-34 2-36q10 2 6 36z" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/><path d="M40 34q-6-22 1-26q4 4 2 26z" fill="#FFC2D8"/><path d="M62 38q10-34-2-36q-10 2-6 36z" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/><path d="M60 34q6-22-1-26q-4 4-2 26z" fill="#FFC2D8"/>` },
  cat: { fur: '#B9B4C7', shirt: '#B79CF2', ears: `<path d="M28 48l2-26l18 14z" fill="#B9B4C7" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M72 48l-2-26l-18 14z" fill="#B9B4C7" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`, extra: `<path d="M30 66h10M30 71h10M60 66h10M60 71h10" stroke="${INK}" stroke-width="1.5"/>` },
  bear: { fur: '#C08A62', shirt: '#FFC531', ears: `<circle cx="30" cy="38" r="10" fill="#C08A62" stroke="${INK}" stroke-width="2.5"/><circle cx="70" cy="38" r="10" fill="#C08A62" stroke="${INK}" stroke-width="2.5"/>`, extra: `<ellipse cx="50" cy="68" rx="10" ry="7" fill="#F1D2B4"/>` },
  frog: { fur: '#7ED38C', shirt: '#FF8FB1', ears: `<circle cx="38" cy="38" r="10" fill="#7ED38C" stroke="${INK}" stroke-width="2.5"/><circle cx="62" cy="38" r="10" fill="#7ED38C" stroke="${INK}" stroke-width="2.5"/>`, eyes: [[38, 38], [62, 38]] },
  fox: { fur: '#F08A4B', shirt: '#4FCB9F', ears: `<path d="M26 50l4-30l18 18z" fill="#F08A4B" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M74 50l-4-30l-18 18z" fill="#F08A4B" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`, extra: `<path d="M28 64q10 14 22 10q12 4 22-10q-4 18-22 18q-18 0-22-18z" fill="#FFFFFF"/>` },
};

export function customerG(kind){
  const L = LOOK[kind] || LOOK.bunny, eyes = L.eyes || [[42, 58], [58, 58]];
  return `<g class="customer">
  <path d="M12 130q0-40 38-42q38 2 38 42z" fill="${L.shirt}" stroke="${INK}" stroke-width="2.5"/>
  ${L.ears}
  <circle cx="50" cy="60" r="26" fill="${L.fur}" stroke="${INK}" stroke-width="2.5"/>
  ${L.extra || ''}
  ${eyes.map(([x, y]) => `${L.eyes ? `<circle cx="${x}" cy="${y}" r="6" fill="#fff"/>` : ''}<circle cx="${x}" cy="${y}" r="3.6" fill="${INK}"/><circle cx="${x + 1.2}" cy="${y - 1.2}" r="1.2" fill="#fff"/>`).join('')}
  <ellipse cx="35" cy="68" rx="4" ry="2.5" fill="${BLUSH}"/><ellipse cx="65" cy="68" rx="4" ry="2.5" fill="${BLUSH}"/>
  <path d="M44 70q6 6 12 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
</g>`;
}

export function customerSVG(kind){
  return `<svg class="cust-svg" viewBox="0 0 100 130" aria-hidden="true" focusable="false">${customerG(kind)}</svg>`;
}

/* ---------- the fundraiser jar ---------- */

/** The jar fills as the day goes; it is labelled in words, never as a number to work out. */
export function jarSVG(filled, total){
  const h = Math.round(66 * Math.min(1, Math.max(0, filled / total)));
  const coins = h ? Array.from({ length: 4 }, (x, k) => `<ellipse cx="${22 + k * 9}" cy="${94 - h + (k % 2) * 2}" rx="6" ry="2.6" fill="#FFD45C" stroke="#8A5A00" stroke-width="1"/>`).join('') : '';
  return `<svg class="jar-svg" viewBox="0 0 70 104" aria-hidden="true" focusable="false">
  <rect x="14" y="4" width="42" height="11" rx="3" fill="#D63F86" stroke="${INK}" stroke-width="2"/>
  <rect x="12" y="${96 - h}" width="46" height="${h}" fill="#FFC531"/>${coins}
  <path d="M12 16h46q4 0 4 6v64q0 12-12 12h-30q-12 0-12-12v-64q0-6 4-6z" fill="rgba(200,235,255,.28)" stroke="var(--ink)" stroke-width="2.5"/>
  <path d="M18 26v44" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  <path d="M35 46c-3-5-11-3-8 3l8 8l8-8c3-6-5-8-8-3z" fill="#FF5F7E" stroke="${INK}" stroke-width="1.5"/>
</svg>`;
}

/* ---------- shop icons ---------- */

/* Outfit items are shown on a close-up of Biscuit's box; decorations as a piece of the stall. */
const ICON_BOX = {
  'chef-hat': '24 2 72 44', beret: '24 6 72 40', bowtie: '36 84 48 34', stars: '30 44 60 36', 'rainbow-apron': '28 92 64 58',
  'cupcake-hat': '30 0 60 46', scarf: '30 86 60 50', 'round-specs': '28 48 64 28', 'cherry-apron': '30 92 60 58', crown: '28 4 64 40', medal: '40 86 40 32',
  'mint-awning': '30 24 120 52', 'glitter-sign': '102 0 138 38', hearts: '56 186 132 38', twinkle: '34 64 130 28',
  'lemon-awning': '30 24 120 52', 'flag-bunting': '44 188 132 36', lanterns: '60 62 76 52', balloons: '20 52 52 58',
  'gingham-cloth': '34 156 140 46', 'sparkle-cloth': '34 156 140 46',
};
export function itemSVG(id){
  const box = ICON_BOX[id];
  if (!box) return '';
  const art = OUTFIT[id] || hang(id);
  return `<svg class="item-svg" viewBox="${box}" aria-hidden="true" focusable="false">${art.replace(/data-part="[^"]*"/g, '')}</svg>`;
}

/** A mystery customer's gift box, wrapped, with a bow. */
export function giftBoxSVG(){
  return `<svg class="giftbox-svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
  <rect x="16" y="44" width="68" height="48" rx="4" fill="#B79CF2" stroke="${INK}" stroke-width="3"/>
  <rect x="10" y="32" width="80" height="16" rx="4" fill="#C9B3F5" stroke="${INK}" stroke-width="3"/>
  <rect x="44" y="32" width="12" height="60" fill="#FFC531" stroke="${INK}" stroke-width="2.5"/>
  <path d="M50 32q-22-22-26-6q-2 8 26 6zM50 32q22-22 26-6q2 8-26 6z" fill="#FFC531" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
</svg>`;
}

/* ---------- the cash drawer ---------- */

/** A bill or a coin: f ($5), b ($1), q, d, n, p. */
export function pieceSVG(k){
  if (k === 'f') return H.bill(5);
  return G.coin(k === 'b' ? 'bill' : k);
}
