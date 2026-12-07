/*
  The game engine for Nova's Night Flight (games/science/night-flight.html).

  A run is eight legs, one per Moon phase from New Moon round to New Moon.
  On each leg Nova flies (hold to rise, let go to glide), collects stars and
  bumps into the odd sleepy cloud, while her moonlight drains. Each leg is
  harder than the one before (night-flight-ramp.js): the sky slides faster,
  shooting stars arrive from the third leg and a grumpy storm cloud that
  steals stars from the fifth, each with a warning first. Stars caught in a
  row, with no hit, count double, then triple. A hit costs moonlight or stars,
  never the run. When the moonlight runs out, or the kid taps Land now, she
  lands and the stop opens: a fact card (Gus's mix-up, then Nova's fact, read
  aloud with each word lit up), then one question. However the question goes,
  the moonlight refills, the Moon moves to its next phase and she takes off
  again; a first-try answer earns a bonus.

  The scene is one inline SVG; the HUD, the stop and the celebration are
  plain HTML. Every speed, cost and score comes from night-flight-tuning.js.
  The facts, questions and the picking of each stop's fact come from the
  content module the page passes to start().

  The Full screen button lays the sky over the whole screen (one class on
  <html>, bigsky), and asks for the browser's real full screen where it has one.

  Audio is extra: nothing plays before the first tap or key press, nothing
  plays when muted, and every line is on screen as text. Sounds are fetched
  and decoded with Web Audio the first time they're needed.

  Importing this module has no side effects; the page calls start(content).
*/
import TUNING from './night-flight-tuning.js';
import { VOICE, SFX } from './night-flight-voice.js';
import { flyingOwlSVG, cloudSVG, starSVG, perchSVG, skylineSVG, cometSVG, cometWarnSVG, stormCloudSVG } from './night-flight-art.js';
import { legPlan, streakMult, stolen } from './night-flight-ramp.js';
import { PHASES, PHASE_DAY, moonSVG } from './sky-math.js';
import { owlSVG, gusSVG } from './sky-watch-art.js';

const H = 450;
/* Nova's highest and lowest spots: the top stays clear of the moonlight bar and the tracker. */
const TOP = 100, BOTTOM = H - 62;
/* How far Nova's drawing reaches right of and below her center: the room she needs. */
const NOVA_REACH = 75, NOVA_BELOW = 50, NOVA_ABOVE = 46;
const SFX_GAIN = { star: 0.45, gold: 0.6, bump: 0.35, land: 0.7, refill: 0.7, takeoff: 0.35, cheer: 0.7, comet: 0.5, storm: 0.5 };

export function start(C){
  const T = TUNING;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = motion.matches;
  motion.addEventListener?.('change', (e) => { reduce = e.matches; });

  /* ---------- saved progress ---------- */
  const fresh = () => ({ v: 1, best: 0, runs: 0, muted: false, progress: C.newProgress(), lastQ: {}, run: null });
  let S = fresh();
  try {
    const o = JSON.parse(localStorage.getItem(C.key) || 'null');
    if (o && o.v === 1 && o.progress && Array.isArray(o.progress.missed)) S = { ...fresh(), ...o };
  } catch (e) {}
  // Saved data from an older version, or naming a fact since renamed, must never break a landing.
  const known = (id) => !!C.factById(id);
  const num = (n) => (Number.isFinite(Number(n)) ? Number(n) : 0);
  {
    const P = S.progress, seen = P.lastSeen && typeof P.lastSeen === 'object' ? P.lastSeen : {};
    S.progress = { ...C.newProgress(), ...P, missed: P.missed.filter(known),
      lastSeen: Object.fromEntries(Object.entries(seen).filter(([id, n]) => known(id) && Number.isFinite(n))),
      tick: num(P.tick) };
    if (!S.lastQ || typeof S.lastQ !== 'object') S.lastQ = {};
    S.best = num(S.best); S.runs = num(S.runs); S.muted = S.muted === true;
  }
  if (S.run && !(S.run.leg >= 0 && S.run.leg < T.legs && Array.isArray(S.run.log))) S.run = null;
  if (S.run) S.run = { ...S.run, score: num(S.run.score), firsts: num(S.run.firsts), log: S.run.log.filter((s) => s && known(s.id)) };
  const save = () => { try { localStorage.setItem(C.key, JSON.stringify(S)); } catch (e) {} };

  /* ---------- elements ---------- */
  const stage = $('#stage'), sky = $('#sky'), sayEl = $('#say');
  const stopEl = $('#stop'), celEl = $('#celebrate');
  const say = (text) => { sayEl.textContent = ''; setTimeout(() => { sayEl.textContent = text; }, 30); };

  /* ---------- audio ---------- */
  let AC = null, gestured = false, voiceSrc = null, voiceToken = 0;
  const buffers = new Map();
  const canPlay = () => gestured && !S.muted && AC && AC.state !== 'closed';
  function unlock(){
    gestured = true;
    if (S.muted) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      // On an iPad, play through the silent switch, the way a video does: the Sound button is the control here.
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      if (AC.state !== 'running') AC.resume().catch(() => {});
    } catch (e) { AC = null; }
  }
  function buffer(url){
    if (!AC || !url) return Promise.resolve(null);
    if (!buffers.has(url)) {
      buffers.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((res, rej) => { const p = AC.decodeAudioData(b, res, rej); if (p && p.catch) p.catch(() => {}); }))
        .catch(() => { buffers.delete(url); return null; }));
    }
    return buffers.get(url);
  }
  function sfx(name){
    if (!canPlay()) return;
    buffer(SFX[name]).then((b) => {
      if (!b || !canPlay()) return;
      const src = AC.createBufferSource(), g = AC.createGain();
      src.buffer = b; g.gain.value = SFX_GAIN[name] ?? 0.6;
      src.connect(g).connect(AC.destination); src.start();
    });
  }
  function stopVoice(){
    voiceToken++;
    if (voiceSrc) { try { voiceSrc.onended = null; voiceSrc.stop(); } catch (e) {} voiceSrc = null; }
  }
  /* Speak one line. Resolves when it ends, at once when muted, and with false if cut off. */
  function speak(id, onTime){
    const v = VOICE[id];
    if (!v || !canPlay()) return Promise.resolve(true);
    stopVoice();
    const token = voiceToken;
    return buffer(v.url).then((b) => new Promise((res) => {
      if (!b || token !== voiceToken || !canPlay()) { res(token === voiceToken); return; }
      const src = AC.createBufferSource();
      src.buffer = b; src.connect(AC.destination);
      const t0 = AC.currentTime + 0.02;
      src.start(t0);
      voiceSrc = src;
      let raf = 0;
      if (onTime) { const tick = () => { if (token !== voiceToken) return; onTime(AC.currentTime - t0); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
      src.onended = () => { cancelAnimationFrame(raf); if (voiceSrc === src) voiceSrc = null; if (onTime) onTime(null); res(token === voiceToken); };
    }));
  }
  const prefetch = (...ids) => { if (AC && !S.muted) ids.forEach((id) => buffer(VOICE[id] ? VOICE[id].url : SFX[id])); };

  const muteBtn = $('#mute');
  function drawMute(){ muteBtn.classList.toggle('off', S.muted); muteBtn.textContent = S.muted ? '🔇 Sound off' : '🔊 Sound on'; }
  muteBtn.addEventListener('click', (e) => {
    S.muted = !S.muted; save(); drawMute();
    if (S.muted) { stopVoice(); clearHighlight(); if (AC) AC.suspend().catch(() => {}); }
    else unlock();
    // Clicked with a mouse mid-flight: give Space back to the sky, or the next Space presses Sound again.
    if (e.detail > 0 && flying()) stage.focus({ preventScroll: true });
  });
  drawMute();
  // "How to play" is open until her first finished flight; after that it's in the way, one tap to open.
  $('#howto').open = !(S.runs > 0 || S.run);
  // The first tap or key press anywhere is what lets sound start.
  const firstGesture = () => { if (!gestured) unlock(); };
  document.addEventListener('pointerdown', firstGesture, true);
  document.addEventListener('keydown', firstGesture, true);
  // Safari on an iPad lets sound start only from a gesture that ends (a lifted
  // finger, a click) or a key, not from the touch that starts it: so try again
  // on each of those until it's running. (Pause and a hidden tab suspend it on purpose.)
  const wake = () => {
    if (S.muted || paused || document.hidden) return;
    if (!AC) unlock();
    // 'suspended', or Safari's 'interrupted' after a call or a switch to another app.
    else if (AC.state !== 'running' && AC.state !== 'closed') AC.resume().catch(() => {});
  };
  for (const t of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(t, wake, true);

  /* ---------- the scene ---------- */
  let W = 800, nx = 200, top = TOP, bottom = BOTTOM;
  const ctrlsEl = $('.ctrls'), hudLeftEl = $('.hudleft');
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs = {}, html = '') => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); if (html) el.innerHTML = html; return el; };
  const bgStars = mk('g'), farHills = mk('g', { fill: '#1A2456' }), nearHills = mk('g', { fill: '#111938' });
  const itemsG = mk('g'), perchG = mk('g', { visibility: 'hidden' }), novaG = mk('g'), popsG = mk('g');
  sky.append(bgStars, farHills, nearHills, perchG, itemsG, novaG, popsG);
  perchG.innerHTML = perchSVG();

  function layout(){
    const r = stage.getBoundingClientRect();
    const aspect = r.width && r.height ? r.width / r.height : 16 / 9;
    W = Math.round(H * Math.max(1, Math.min(2.6, aspect)));
    nx = Math.round(W * 0.24);
    sky.setAttribute('viewBox', `0 0 ${W} ${H}`);
    sky.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    // On a narrow stage the Pause and Land now buttons reach in under Nova: keep her above them.
    // And where the moonlight bar and the tracker reach over her, keep her below them.
    top = TOP; bottom = BOTTOM;
    if (r.width && r.height) {
      const s = Math.max(r.width / W, r.height / H), offX = (r.width - W * s) / 2, offY = (r.height - H * s) / 2;
      const h = hudLeftEl && hudLeftEl.getBoundingClientRect();
      if (h && h.height && (h.right - r.left - offX) / s > nx - NOVA_REACH) top = Math.min(H * 0.4, Math.max(TOP, (h.bottom - r.top - offY) / s + NOVA_ABOVE));
      const c = ctrlsEl && ctrlsEl.getBoundingClientRect();
      if (c && c.height) {
        const cTop = (c.top - r.top - offY) / s, cLeft = (c.left - r.left - offX) / s;
        if (cLeft < nx + NOVA_REACH) bottom = Math.max(top + 140, Math.min(BOTTOM, cTop - NOVA_BELOW));
      }
    }
    let stars = '';
    for (let i = 0; i < Math.round(W / 14); i++) {
      const x = (i * 97.3) % W, y = (i * 53.7) % (H - 120) + 6, r2 = i % 5 ? 1.1 : 1.9;
      stars += `<circle class="bgstar ${i % 3 === 0 ? 'tw' : i % 3 === 1 ? 'tw2' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r2}" opacity=".7"/>`;
    }
    bgStars.innerHTML = stars;
    farHills.innerHTML = skylineSVG(W, H, 1);
    nearHills.innerHTML = skylineSVG(W, H, 0);
  }
  layout();
  if (window.ResizeObserver) new ResizeObserver(() => { layout(); drawNova(true); }).observe(stage);

  /* ---------- game state ---------- */
  let state = 'start';            // start | takeoff | fly | landing | stop | celebrate
  let paused = false, holding = false;
  let run = null;                 // { leg, score, firsts, log } — saved at the start of each leg
  let score = 0, moonlight = 100, lowSaid = false;
  let ny = H * 0.45, vy = 0, tilt = 0, flapT = 0, mood = 'idle', moodT = 0, grace = 0;
  let items = [], starT = 0, cloudT = 1.5, lane = H * 0.42, hillFar = 0, hillNear = 0;
  let phaseT = 0, landFrom = { y: 0 }, perchX = 0;
  // This leg's plan (how fast, and which dangers how often), the danger timers, and the star streak.
  let plan = legPlan(0), cometT = 0, stormT = 0, streak = 0;

  // Reduced motion slows the whole world; the plan speeds up the sky leg by leg.
  const motionK = () => (reduce ? T.reducedMotionSpeed : 1);
  const speedK = () => motionK() * plan.speed;
  // Seconds to the next cloud or shooting star: its gap, give or take cloudJitter.
  const jitter = (secs) => secs / motionK() * (1 - T.cloudJitter + Math.random() * 2 * T.cloudJitter);

  /* Nova's drawing changes only when her mood or wing position does. */
  let novaKey = '';
  function drawNova(force){
    const flap = state === 'stop' || state === 'start' ? 0.5 : holding ? (Math.sin(flapT * 18) + 1) / 2 : 0.42 + Math.sin(flapT * 3) * 0.08;
    const key = `${mood}${Math.round(flap * 6)}`;
    if (force || key !== novaKey) { novaKey = key; novaG.innerHTML = flyingOwlSVG(mood, Math.round(flap * 6) / 6); }
    novaG.setAttribute('transform', `translate(${nx} ${ny.toFixed(1)}) rotate(${tilt.toFixed(1)})`);
  }
  const setMood = (m, secs) => { mood = m; moodT = secs || 0; };

  /* ---------- HUD ---------- */
  const mfill = $('#mfill'), mlight = $('#mlight');
  let shownML = -1;
  function drawMoonlight(){
    const v = Math.max(0, Math.min(100, moonlight));
    mfill.style.transform = `scaleX(${(v / 100).toFixed(3)})`;
    const tens = Math.ceil(v / 10) * 10;
    if (tens !== shownML) { shownML = tens; mlight.setAttribute('aria-valuenow', tens); }
    mlight.classList.toggle('low', v > 0 && v <= T.lowMoonlight && state === 'fly');
  }
  const multEl = $('#mult');
  function drawScore(){
    $('#score').textContent = score;
    const m = streakMult(streak);
    multEl.hidden = m < 2; multEl.textContent = m > 1 ? `×${m}` : '';
  }
  /* The heads-up about a new danger, at takeoff on the leg it arrives. */
  const hintEl = $('#dangerHint');
  let hintTimer = 0;
  function hideHint(){ clearTimeout(hintTimer); hintEl.hidden = true; }
  /* The Moon in the sky shows the phase of the current leg; legs before it are done. */
  function drawMoon(phase, done){
    $('#skyMoon').innerHTML = moonSVG(PHASE_DAY[phase], { label: `The Moon tonight: ${PHASES[phase].name}` });
    $('#phaseName').textContent = PHASES[phase].name;
    const tr = $('#tracker');
    tr.innerHTML = PHASES.map((p, i) => `<span class="tcell ${i < done ? 'done' : ''} ${i === done && done < 8 ? 'cur' : ''}">${moonSVG(PHASE_DAY[i])}</span>`).join('');
    tr.setAttribute('aria-label', `Moon phase tracker: ${done} of 8 phases done.${done < 8 ? ` Now: ${PHASES[phase].name}.` : ''}`);
  }
  function setCtrls(on){ $('#landBtn').disabled = !on; $('#pauseBtn').disabled = !on; }

  /* ---------- the loop ---------- */
  let last = 0;
  function frame(t){
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0);
    last = t;
    if (!paused && !document.hidden) step(dt);
    requestAnimationFrame(frame);
  }

  function step(dt){
    if (state === 'start' || state === 'stop' || state === 'celebrate') { flapT += dt; drawNova(); return; }
    const k = speedK(), scroll = T.scrollSpeed * k;
    flapT += dt;
    if (moodT > 0 && (moodT -= dt) <= 0) mood = 'idle';
    if (grace > 0) grace -= dt;

    // The hills drift; under reduced motion they move together, with no parallax.
    hillFar = (hillFar + scroll * (reduce ? T.nearHills : T.farHills) * dt) % W;
    hillNear = (hillNear + scroll * T.nearHills * dt) % W;
    farHills.setAttribute('transform', `translate(${-hillFar.toFixed(1)} 0)`);
    nearHills.setAttribute('transform', `translate(${-hillNear.toFixed(1)} 0)`);

    if (state === 'landing') {
      phaseT += dt;
      const p = Math.min(1, phaseT / (T.landSeconds / Math.max(k, 0.8))), e = 1 - (1 - p) ** 3;
      perchX = W + 120 + (nx - 2 - (W + 120)) * e;
      perchG.setAttribute('transform', `translate(${perchX.toFixed(1)} ${(H * 0.64).toFixed(1)})`);
      ny = landFrom.y + (H * 0.64 - 34 - landFrom.y) * e;
      tilt *= 0.9;
      moveItems(dt, scroll, false);
      drawNova();
      if (p >= 1) openStop();
      return;
    }

    // Flying (and the calm takeoff).
    if (holding) vy -= T.lift * dt; else vy += T.gravity * dt;
    vy = Math.max(-T.maxRise, Math.min(T.maxSink, vy));
    ny += vy * dt;
    if (ny < top) { ny = top; vy = Math.max(vy, 0); }
    if (ny > bottom) { ny = bottom; vy = Math.min(vy, 0); }
    tilt += (Math.max(-16, Math.min(16, vy * 0.06)) - tilt) * Math.min(1, dt * 8);

    // The branch she rested on slides away behind her, however long that takes.
    if (perchG.getAttribute('visibility') === 'visible') {
      perchX -= scroll * dt;
      perchG.setAttribute('transform', `translate(${perchX.toFixed(1)} ${(H * 0.64).toFixed(1)})`);
      if (perchX < -200) perchG.setAttribute('visibility', 'hidden');
    }
    if (state === 'takeoff') {
      phaseT += dt;
      if (phaseT >= T.takeoffSeconds) { state = 'fly'; setCtrls(true); }
    } else {
      moonlight -= 100 / T.legSeconds * dt;
      if (!lowSaid && moonlight <= T.lowMoonlight) { lowSaid = true; say('Moonlight low. Nova will land soon.'); }
      starT -= dt; cloudT -= dt;
      if (starT <= 0) { spawnStar(); starT = T.starEvery / k; }
      if (cloudT <= 0) { spawnCloud(); cloudT = jitter(plan.cloudEvery); }
      // The dangers of the later legs, each only once its leg has come.
      if (plan.cometEvery !== null && (cometT -= dt) <= 0) { spawnWarn(); cometT = jitter(plan.cometEvery); }
      if (plan.stormEvery !== null && (stormT -= dt) <= 0) { spawnStorm(); stormT = plan.stormEvery / motionK(); }
      if (moonlight <= 0) { moonlight = 0; beginLanding('empty'); }
    }
    moveItems(dt, scroll, state === 'fly');
    drawMoonlight();
    drawNova();
  }

  function spawnStar(){
    lane = Math.max(top + 8, Math.min(bottom - 20, lane + (Math.random() - 0.5) * T.laneWander));
    const gold = Math.random() < T.goldChance;
    const el = mk('g', {}, starSVG(gold));
    itemsG.append(el);
    items.push({ kind: 'star', gold, el, x: W + 30, y: lane, r: gold ? 20 : 15, vx: 1, bob: Math.random() * 6 });
  }
  function spawnCloud(){
    let y;
    for (let tries = 0; tries < 6; tries++) { y = top + Math.random() * (bottom - top - 30); if (Math.abs(y - lane) > T.cloudLaneGap) break; }
    const s = 0.75 + Math.random() * 0.4;
    const el = mk('g', {}, `<g transform="scale(${s.toFixed(2)})">${cloudSVG(Math.floor(Math.random() * 3))}</g>`);
    itemsG.prepend(el);
    items.push({ kind: 'cloud', el, x: W + 90, y, r: 34 * s, rx: 52 * s, vx: T.cloudSpeed + Math.random() * T.cloudSpeedSpread });
  }

  /* A shooting star starts as a glow at the right edge, at Nova's height; it doesn't move. */
  function spawnWarn(){
    const el = mk('g', {}, cometWarnSVG());
    itemsG.append(el);
    items.push({ kind: 'warn', el, x: W - 34, y: ny, vx: 0, t: reduce ? T.cometWarnReduced : T.cometWarn });
  }
  function launchComet(y){
    const el = mk('g', {}, cometSVG());
    itemsG.append(el);
    items.push({ kind: 'comet', el, x: W + 60, y, r: 14, vx: T.cometSpeed });
    sfx('comet');
  }
  /* One storm cloud at a time. It comes in at a random height and drifts toward Nova's. */
  function spawnStorm(){
    if (items.some((it) => it.kind === 'storm')) return;
    const el = mk('g', {}, stormCloudSVG());
    itemsG.append(el);
    items.push({ kind: 'storm', el, x: W + 80, y: top + Math.random() * (bottom - top), r: 26, rx: 44, vx: T.stormSpeed });
  }
  /* A hit from anything: the streak is over, she can't be hit again for a moment, and the sky shakes. */
  function hit(){
    grace = T.bumpGrace; streak = 0; drawScore();
    setMood('oops', 0.9);
    if (!reduce) { stage.classList.remove('bumped'); void stage.offsetWidth; stage.classList.add('bumped'); }
  }
  /* A cloud or a shooting star costs moonlight and knocks her down. */
  function bump(){
    hit();
    moonlight = Math.max(0, moonlight - T.bumpCost);
    vy = T.bumpKnock; sfx('bump');
    popText(`−${T.bumpCost} 🌙`, nx, ny - 50);
  }

  function moveItems(dt, scroll, collide){
    const launch = [];
    for (const it of items) {
      // A warning glows where it is until its time is up; then the shooting star flies, only while she's flying.
      if (it.kind === 'warn') {
        it.el.setAttribute('transform', `translate(${it.x.toFixed(1)} ${it.y.toFixed(1)})`);
        if ((it.t -= dt) <= 0) { it.gone = true; if (collide) launch.push(it.y); }
        continue;
      }
      it.x -= scroll * it.vx * dt;
      // The storm cloud turns toward her height, more slowly than she can climb or sink.
      if (it.kind === 'storm' && collide) it.y += Math.max(-T.stormTurn * dt, Math.min(T.stormTurn * dt, ny - it.y));
      const y = it.kind === 'star' && !reduce ? it.y + Math.sin(flapT * 3 + it.bob) * 4 : it.y;
      it.el.setAttribute('transform', `translate(${it.x.toFixed(1)} ${y.toFixed(1)})`);
      if (!collide || it.hit) continue;
      const dx = it.x - nx, dy = y - (ny + 2);
      if (it.kind === 'star' && dx * dx + dy * dy < (it.r + T.starReach) ** 2) {
        it.hit = true; it.el.remove();
        const before = streakMult(streak), v = (it.gold ? T.goldStarValue : T.starValue) * before;
        score += v; streak++; drawScore(); popText(`+${v}`, it.x, y);
        sfx(it.gold ? 'gold' : 'star');
        if (it.gold) setMood('happy', 1);
        const m = streakMult(streak);
        if (m > before) say(`Star streak! Stars count ${m === 2 ? 'double' : 'triple'}.`);
      } else if (it.kind === 'cloud' && grace <= 0 && (dx / (it.rx + T.cloudReach)) ** 2 + (dy / (it.r + T.cloudReach)) ** 2 < 1) {
        it.hit = true; bump();
      } else if (it.kind === 'comet' && grace <= 0 && dx * dx + dy * dy < (it.r + T.cometReach) ** 2) {
        it.hit = true; bump();
      } else if (it.kind === 'storm' && grace <= 0 && (dx / (it.rx + T.stormReach)) ** 2 + (dy / (it.r + T.stormReach)) ** 2 < 1) {
        // It grabs once, as many stars as she has up to stormSteal. While she's in her grace time
        // it isn't marked, so it grabs as soon as that ends if it still has her.
        it.hit = true; hit();
        const n = stolen(score);
        score -= n; drawScore();
        if (n > 0) { popText(`−${n} ⭐`, nx, ny - 50); sfx('storm'); }
      }
    }
    items = items.filter((it) => { if (it.gone || it.x < -120 || (it.hit && it.kind === 'star')) { it.el.remove(); return false; } return true; });
    launch.forEach(launchComet);
  }

  function popText(text, x, y){
    const el = mk('text', { x: x.toFixed(0), y: (y - 18).toFixed(0), class: 'pop', 'text-anchor': 'middle' });
    el.textContent = text;
    popsG.append(el);
    if (reduce) { setTimeout(() => el.remove(), 700); return; }
    const t0 = performance.now();
    const rise = (t) => { const p = (t - t0) / 700; if (p >= 1) { el.remove(); return; } el.setAttribute('y', (y - 18 - p * 30).toFixed(1)); el.setAttribute('opacity', (1 - p).toFixed(2)); requestAnimationFrame(rise); };
    requestAnimationFrame(rise);
  }

  function clearItems(){ items.forEach((it) => it.el.remove()); items = []; }

  /* ---------- input: hold to rise ---------- */
  const flying = () => (state === 'fly' || state === 'takeoff') && !paused;
  const FLY_KEYS = new Set([' ', 'Spacebar', 'ArrowUp', 'w', 'W']);
  const pressable = (el) => !!(el && el.closest && el.closest('button, a[href], summary, input, select, textarea'));
  const isSpace = (e) => e.key === ' ' || e.key === 'Spacebar';
  document.addEventListener('keydown', (e) => {
    if (!stopEl.hidden || !celEl.hidden) {
      trapTab(e);
      // A Space still held from the flight must not scroll the page under the card,
      // and a held Enter must not press the next button the moment it appears.
      if (isSpace(e) && !pressable(e.target)) e.preventDefault();
      if (e.repeat && e.key === 'Enter' && pressable(e.target)) e.preventDefault();
      return;
    }
    if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && (flying() || state === 'landing')) { e.preventDefault(); setPaused(!paused); return; }
    if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && paused) { e.preventDefault(); setPaused(false); return; }
    if (!FLY_KEYS.has(e.key)) return;
    // Space on a button presses that button; anywhere else it flies.
    if (pressable(e.target)) return;
    // Once a flight is on, the fly keys never scroll the page: not in the glide
    // down to a landing and not while paused, when she may still be holding one.
    if (state !== 'start') e.preventDefault();
    if (flying()) holding = true;
  });
  document.addEventListener('keyup', (e) => { if (FLY_KEYS.has(e.key)) holding = false; });
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, .screen')) return;
    if (!flying()) return;
    e.preventDefault();
    holding = true;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    if (document.activeElement !== stage) stage.focus({ preventScroll: true });
  });
  const release = () => { holding = false; };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('lostpointercapture', release);
  window.addEventListener('blur', release);
  stage.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------- pause ---------- */
  const pauseScreen = $('#pauseScreen');
  function setPaused(on){
    if (on && !(flying() || state === 'landing')) return;
    paused = on; holding = false;
    pauseScreen.hidden = !on;
    if (on) { $('#pauseTitle').focus(); if (AC && !S.muted) AC.suspend().catch(() => {}); }
    else { last = 0; stage.focus({ preventScroll: true }); if (AC && !S.muted) AC.resume().catch(() => {}); }
  }
  $('#pauseBtn').addEventListener('click', () => setPaused(true));
  $('#resumeBtn').addEventListener('click', () => setPaused(false));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (flying() || state === 'landing') setPaused(true); else if (AC) AC.suspend().catch(() => {}); }
    else if (!paused && AC && !S.muted) AC.resume().catch(() => {});
  });
  $('#landBtn').addEventListener('click', () => { if (state === 'fly' || state === 'takeoff') beginLanding('button'); });

  /* ---------- full screen ---------- */
  // The class bigsky on <html> lays the sky over the whole screen (the CSS does it all; the
  // ResizeObserver above re-lays the sky out). Where the browser offers real full screen, the
  // whole page asks for it too, so the browser's bars go away: the whole page, not the sky,
  // because the stop and the celebration sit outside the sky. Where it doesn't (Safari on an
  // iPhone) or says no, the class alone does the job.
  const root = document.documentElement, fsBtn = $('#fsBtn');
  const CORNERS = { out: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', in: 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5' };
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const quietly = (fn, el) => { try { const p = fn.call(el); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  function drawFull(on){
    root.classList.toggle('bigsky', on);
    fsBtn.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
    fsBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${CORNERS[on ? 'in' : 'out']}"/></svg>`;
  }
  function toggleFull(){
    if (!root.classList.contains('bigsky')) {
      drawFull(true);
      const ask = root.requestFullscreen || root.webkitRequestFullscreen;
      if (ask) quietly(ask, root);
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (fsEl() && exit) quietly(exit, document);
      drawFull(false);
    }
  }
  fsBtn.addEventListener('click', (e) => {
    toggleFull();
    // Clicked with a mouse mid-flight: give Space back to the sky, as Sound does.
    if (e.detail > 0 && flying()) stage.focus({ preventScroll: true });
  });
  // Esc or a swipe leaves the browser's full screen without the button: leave the big sky too.
  const fsLeft = () => { if (!fsEl() && root.classList.contains('bigsky')) drawFull(false); };
  document.addEventListener('fullscreenchange', fsLeft);
  document.addEventListener('webkitfullscreenchange', fsLeft);

  /* Nova's line on screen while she says it, and just as long when the sound is off. */
  const capEl = $('#novaSay');
  let capTimer = 0;
  function line(id){
    const v = VOICE[id];
    if (v && capEl) {
      capEl.textContent = v.text; capEl.hidden = false;
      clearTimeout(capTimer);
      const end = v.words.length ? v.words[v.words.length - 1][2] : 2;
      capTimer = setTimeout(() => { capEl.hidden = true; }, (end + 1.5) * 1000);
    }
    return speak(id);
  }
  function hideLine(){ clearTimeout(capTimer); if (capEl) capEl.hidden = true; }

  /* ---------- a leg: take off, fly, land ---------- */
  function takeOff(first){
    state = 'takeoff'; phaseT = 0; moonlight = 100; lowSaid = false; grace = 0; vy = -T.takeoffKick;
    starT = T.firstStarDelay; cloudT = T.firstCloudDelay; lane = H * 0.42;
    plan = legPlan(run.leg); cometT = T.firstCometDelay; stormT = T.firstStormDelay;
    setMood('idle'); setCtrls(true);
    drawMoonlight(); drawScore();
    stage.focus({ preventScroll: true });
    // Bring the whole sky into view (scroll-padding keeps it clear of the top bar):
    // the page may have moved while the card was open.
    stage.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    sfx('takeoff');
    if (first && S.runs === 0 && run.leg === 0) { line('n_welcome'); const h = $('#holdHint'); h.hidden = false; setTimeout(() => { h.hidden = true; }, 7000); }
    else line(pick(['n_takeoff1', 'n_takeoff2', 'n_takeoff3']));
    // The leg a new danger arrives, a heads-up on screen and for a screen reader.
    const heads = run.leg === T.cometFromLeg ? 'Watch out: shooting stars! Dodge the glow.'
      : run.leg === T.stormFromLeg ? 'Watch out: a storm cloud! Shake it off or it grabs your stars.' : '';
    hideHint();
    if (heads) {
      hintEl.textContent = heads; hintEl.hidden = false; hintTimer = setTimeout(hideHint, T.dangerHint * 1000);
      // No danger comes while the heads-up is still up: on a phone it covers part of the sky.
      cometT = Math.max(cometT, T.dangerHint); stormT = Math.max(stormT, T.dangerHint);
    }
    say(`Leg ${run.leg + 1} of 8. The Moon is a ${PHASES[run.leg].name}. Hold Space to fly up.${heads ? ' ' + heads : ''}`);
    prefetch('star', 'gold', 'bump', 'land', ...(plan.cometEvery !== null ? ['comet'] : []), ...(plan.stormEvery !== null ? ['storm'] : []));
  }

  function beginLanding(by){
    if (state !== 'fly' && state !== 'takeoff') return;
    state = 'landing'; phaseT = 0; holding = false;
    landFrom = { y: ny };
    // A shooting star is never launched at a landing owl; what's already flying drifts off.
    items = items.filter((it) => { if (it.kind === 'warn') { it.el.remove(); return false; } return true; });
    hideHint();
    setCtrls(false); setMood('think');
    perchG.setAttribute('visibility', 'visible');
    drawMoonlight();
    const landId = by === 'button' ? 'n_land2' : 'n_land1', lw = VOICE[landId] ? VOICE[landId].words : [];
    landLineSecs = lw.length ? lw[lw.length - 1][2] : 0;
    landVoice = line(landId);
    say('Nova is landing on a branch.');
    // Get the next card's voices ready while she glides down.
    const id = C.pickFact(S.progress, run.log), f = C.factById(id);
    prefetch(f.gus, f.nova, 'refill');
  }

  /* ---------- the stop: fact card, then one question ---------- */
  let stop = null;
  // Nova's landing line: the card's voices wait for it to end, so Gus never talks over her.
  let landVoice = Promise.resolve(true), landLineSecs = 0;
  const words = (id) => {
    const v = VOICE[id];
    return v ? v.words.map((w, i) => `<span class="w" data-i="${i}">${w[0]}</span>`).join(' ') : '';
  };
  function clearHighlight(){ $$('.line.speaking').forEach((l) => l.classList.remove('speaking')); $$('.line .w.on').forEach((w) => w.classList.remove('on')); }
  function playCard(){
    if (!stop) return;
    const token = ++stop.cardToken, f = stop.fact;
    const seq = [f.gus, f.nova];
    const next = (i) => {
      if (!stop || stop.cardToken !== token || i >= seq.length) return;
      const id = seq[i], line = $(`.line[data-line="${id}"]`, stopEl);
      if (!line) return;
      const spans = $$('.w', line), timing = VOICE[id] ? VOICE[id].words : [];
      let on = -1;
      line.classList.add('speaking');
      speak(id, (t) => {
        if (t === null) { line.classList.remove('speaking'); spans.forEach((s) => s.classList.remove('on')); return; }
        let k = -1;
        for (let j = 0; j < timing.length; j++) if (timing[j][1] <= t) k = j;
        if (k !== on) { if (spans[on]) spans[on].classList.remove('on'); if (spans[k]) spans[k].classList.add('on'); on = k; }
      }).then((done) => { line.classList.remove('speaking'); if (done) setTimeout(() => next(i + 1), 250); });
    };
    next(0);
  }

  function openStop(){
    state = 'stop';
    hideLine();
    sfx('land');
    const id = C.pickFact(S.progress, run.log), fact = C.factById(id);
    const q = C.questionFor(fact, Math.random, S.lastQ[id] || null);
    const isBack = run.log.some((s) => s.id === id) || S.progress.missed.includes(id);
    stop = { fact, q, tries: 0, done: false, ok: false, cardToken: 0, sel: new Set(), sort: [] };
    stage.inert = true;
    stopEl.innerHTML = `<div class="stopbox">
      <p class="stopkicker">${moonSVG(PHASE_DAY[run.leg])} Landing ${run.leg + 1} of 8 · ${PHASES[run.leg].name}${isBack ? ' · 🔁 Back for another try' : ''}</p>
      <h2 id="stopTitle" tabindex="-1">${fact.title}</h2>
      <div class="cardpic">${fact.pic()}</div>
      <div class="bubble gus">${gusSVG('idle')}<p class="line" data-line="${fact.gus}"><span class="who">Gus:</span> ${words(fact.gus)}</p></div>
      <p class="gusnote">Gus mixes things up. Listen to Nova!</p>
      <div class="bubble nova">${owlSVG('happy')}<p class="line" data-line="${fact.nova}"><span class="who">Nova:</span> ${words(fact.nova)}</p></div>
      <div class="stopact">
        <button type="button" class="btn" id="listen">🔊 Listen again</button>
        <button type="button" class="btn primary" id="toQ">I’m ready for the question →</button>
      </div></div>`;
    stopEl.hidden = false;
    $('#stopTitle', stopEl).focus();
    $('#listen', stopEl).addEventListener('click', () => { if (!gestured) unlock(); if (S.muted) { say('Sound is off. Turn it on with the Sound button at the top.'); return; } playCard(); });
    $('#toQ', stopEl).addEventListener('click', showQuestion);
    // Let Nova finish her landing line, leave a beat of quiet, then Gus speaks. A cut-off
    // line never settles, so stop waiting once it could not still be playing. Skip it if
    // she has already pressed Listen again or moved on to the question.
    const mine = stop;
    Promise.race([landVoice, new Promise((res) => setTimeout(res, landLineSecs * 1000))])
      .then(() => setTimeout(() => { if (stop === mine && mine.cardToken === 0) playCard(); }, T.cardPause * 1000));
  }

  const LET = 'ABCDEFGH';
  const strip = (s) => String(s).replace(/<[^>]*>/g, '');
  function showQuestion(){
    stopVoice(); clearHighlight();
    stop.cardToken++;
    const { q, fact } = stop;
    let body = '';
    if (q.type === 'mc' || q.type === 'multi') {
      const n = q.type === 'multi' ? q.answers.length : 1;
      body = `<p class="howto">${n > 1 ? `Pick ${n} answers, then check.` : 'Pick 1 answer.'}</p><div class="opts">` + q.opts.map((o, i) =>
        `<div class="opt" data-i="${i}"><button class="pick" type="button" aria-pressed="false"><span class="let">${LET[i]}</span><span class="otext">${o}</span></button></div>`).join('') + '</div>';
    } else if (q.type === 'sort') {
      body = `<p class="howto">${q.howto || 'Choose an answer for every row, then check.'}</p><div class="sort">` + q.items.map((it, i) => `<div class="srow" data-i="${i}">
        <span class="stext">${it.t}</span><span class="sbtns" role="group" aria-label="${strip(it.aria || it.t).replace(/"/g, '')}">` +
        (it.labels || q.labels).map((l, j) => `<button type="button" class="sbtn" data-j="${j}" aria-pressed="false">${l}</button>`).join('') + '</span></div>').join('') + '</div>';
    }
    const box = $('.stopbox', stopEl);
    box.innerHTML = `<p class="stopkicker">${moonSVG(PHASE_DAY[run.leg])} Landing ${run.leg + 1} of 8 · Nova’s question</p>
      <details class="factback"><summary>Read Nova’s fact again</summary><p><b>Nova:</b> ${VOICE[fact.nova] ? VOICE[fact.nova].text : ''}</p></details>
      ${q.scene ? `<div class="scene">${q.scene}</div>` : ''}
      <h2 id="stopTitle" class="qtext" tabindex="-1">${q.q}</h2>${q.fig ? `<div class="fig">${q.fig}</div>` : ''}${body}
      <div class="fb" id="fb" aria-live="polite"></div>
      <div class="explain" id="explain" hidden></div>
      <div class="stopact" id="qact">${q.type === 'mc' ? '' : '<button type="button" class="btn primary" id="check">Check my answer</button>'}</div>`;
    wireQuestion(box);
    $('#stopTitle', box).focus();
  }

  function wireQuestion(box){
    const q = stop.q;
    if (q.type === 'mc' || q.type === 'multi') {
      $$('.opt', box).forEach((op) => {
        const i = +op.dataset.i, pb = $('.pick', op);
        pb.addEventListener('click', () => {
          if (stop.done || pb.disabled) return;
          if (q.type === 'mc') { stop.sel = new Set([i]); mark(box); check(); return; }
          if (stop.sel.has(i)) stop.sel.delete(i);
          else if (stop.sel.size < q.answers.length) stop.sel.add(i);
          else { fb(`You already picked ${q.answers.length}. Tap one of your picks to unpick it first.`, 'info'); return; }
          mark(box); fb('', '');
        });
      });
    } else if (q.type === 'sort') {
      $$('.srow', box).forEach((row) => {
        const i = +row.dataset.i;
        $$('.sbtn', row).forEach((b) => b.addEventListener('click', () => {
          if (stop.done) return;
          stop.sort[i] = +b.dataset.j;
          $$('.sbtn', row).forEach((x) => x.setAttribute('aria-pressed', x === b));
          fb('', '');
        }));
      });
    }
    const c = $('#check', box);
    if (c) c.addEventListener('click', check);
  }
  function mark(box){ $$('.opt', box).forEach((o) => { const on = stop.sel.has(+o.dataset.i); o.classList.toggle('on', on); $('.pick', o).setAttribute('aria-pressed', on); }); }
  function fb(html, kind){ const el = $('#fb', stopEl); if (!el) return; el.className = 'fb' + (kind ? ' ' + kind : ''); el.innerHTML = html; showActions(); }
  /* On a phone the card is taller than the screen: bring the feedback, the
     explanation and the button under them into view. 'nearest' does nothing
     when they already show. */
  function showActions(){ const a = $('#qact', stopEl); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }

  function grade(){
    const q = stop.q;
    if (q.type === 'mc') return { ok: stop.sel.has(q.answer) };
    if (q.type === 'multi') {
      const n = q.answers.length;
      if (stop.sel.size !== n) return { need: `Pick ${n} answers before you check.` };
      const right = q.answers.filter((a) => stop.sel.has(a)).length;
      return { ok: right === n, note: right ? `${right} of your ${n} picks ${right === 1 ? 'is' : 'are'} right.` : 'Neither pick is right yet.' };
    }
    for (let i = 0; i < q.items.length; i++) if (stop.sort[i] === undefined) return { need: 'Choose an answer for every row first.' };
    const wrong = q.items.filter((it, i) => stop.sort[i] !== it.a).length;
    return { ok: !wrong, note: `${wrong} ${wrong === 1 ? 'row needs' : 'rows need'} another look.` };
  }

  function check(){
    if (stop.done) return;
    const g = grade();
    if (g.need) { fb(g.need, 'info'); return; }
    stop.tries++;
    const box = $('.stopbox', stopEl), q = stop.q;
    if (g.ok) { finishQuestion(true); return; }
    if (stop.tries >= 2) { finishQuestion(false); return; }
    // First miss: a hint and another go. A wrong pick in a one-answer question is set aside.
    if (q.type === 'mc') { $$('.opt', box).forEach((o) => { if (stop.sel.has(+o.dataset.i)) { o.classList.add('wrong', 'crossed'); $('.pick', o).disabled = true; } }); stop.sel.clear(); mark(box); }
    // The headline is the line Nova says.
    const id = pick(['n_tryagain1', 'n_tryagain2', 'n_tryagain3']);
    fb(`<div class="fbrow">${owlSVG('think')}<div><strong>${VOICE[id].text}</strong> ${g.note || ''}${q.hint ? `<br>Hint: ${q.hint}` : ''}</div></div>`, 'oops');
    speak(id);
    // The picked answer is now crossed out and disabled: keep focus on one still open.
    if (q.type === 'mc') { const open = $$('.opt .pick', box).find((b) => !b.disabled); if (open) open.focus({ preventScroll: true }); }
  }

  function finishQuestion(right){
    stop.done = true;
    const first = right && stop.tries === 1;
    stop.ok = first;
    const box = $('.stopbox', stopEl), q = stop.q;
    if (q.type === 'mc' || q.type === 'multi') {
      const ans = q.type === 'mc' ? [q.answer] : q.answers;
      $$('.opt', box).forEach((op) => { const i = +op.dataset.i; op.classList.add('locked'); $('.pick', op).disabled = true; if (ans.includes(i)) op.classList.add('correct'); else if (stop.sel.has(i)) op.classList.add('wrong'); });
    } else {
      $$('.srow', box).forEach((row, i) => { const a = q.items[i].a; $$('.sbtn', row).forEach((b) => { b.disabled = true; const j = +b.dataset.j; b.setAttribute('aria-pressed', j === a); b.classList.toggle('right', j === a); }); if (stop.sort[i] !== undefined && stop.sort[i] !== a) row.classList.add('was-wrong'); });
    }
    if (first) { score += T.bonusValue; drawScore(); }
    // The headline is the line Nova says.
    const id = right ? (first ? pick(['n_bonus1', 'n_bonus2']) : pick(['n_right1', 'n_right2', 'n_right3', 'n_right4'])) : pick(['n_explain1', 'n_explain2']);
    const said = `<strong>${VOICE[id].text}</strong>`;
    const msg = right
      ? `<div class="fbrow">${owlSVG('happy')}<div>${said} ${first ? `⭐ <span class="bonuspop">+${T.bonusValue} bonus stars</span>` : 'You got it on try two. Nova will bring this fact back later, so you can go for the first-try bonus.'}</div></div>`
      : `<div class="fbrow">${owlSVG('think')}<div>${said} Read the why below. Nova will bring this one back later, so you’ll get another go.</div></div>`;
    fb(msg, right ? 'good' : 'oops');
    speak(id);
    const ex = $('#explain', box);
    ex.innerHTML = `<h3>Why?</h3>${q.explain}`; ex.hidden = false;
    const act = $('#qact', box);
    act.innerHTML = `<button type="button" class="btn primary" id="takeoffBtn">${run.leg === T.legs - 1 ? 'Finish the Moon’s cycle 🌑' : 'Take off! 🦉'}</button>`;
    const go = $('#takeoffBtn', act);
    go.addEventListener('click', closeStop);
    if (first) confetti(go);
    go.focus({ preventScroll: true });
    showActions();
  }

  function closeStop(){
    const { fact, q, ok } = stop;
    stopVoice(); clearHighlight();
    S.progress = C.recordStop(S.progress, fact.id, ok);
    S.lastQ[fact.id] = q.qid;
    run.log.push({ id: fact.id, ok });
    if (ok) run.firsts++;
    run.leg++;
    run.score = score;
    stop = null;
    stopEl.hidden = true; stopEl.innerHTML = '';
    stage.inert = false;
    clearItems();
    // The moonlight refills and the Moon moves on, however the question went.
    sfx('refill');
    const nextPhase = run.leg % 8;
    const moonEl = $('#skyMoon');
    moonEl.classList.add(reduce ? 'fading' : 'turning');
    setTimeout(() => { drawMoon(nextPhase, run.leg); moonEl.classList.remove('fading'); }, reduce ? 450 : 400);
    setTimeout(() => moonEl.classList.remove('turning'), 900);
    say(`Moonlight refilled. The Moon is now a ${PHASES[nextPhase].name}.`);
    if (run.leg >= T.legs) { celebrate(); return; }
    S.run = run; save();
    setMood(ok ? 'happy' : 'idle', 1.5);
    takeOff(false);
  }

  /* ---------- the end of a run ---------- */
  function celebrate(){
    state = 'celebrate'; setCtrls(false); stage.inert = true; hideLine();
    const best = score > S.best;
    S.best = Math.max(S.best, score); S.runs++; S.run = null; save();
    const learned = Object.keys(S.progress.lastSeen).length;
    const again = S.progress.missed.map((id) => C.factById(id).title);
    celEl.innerHTML = `<div class="stopbox">
      <h2 id="celebrateTitle" tabindex="-1">🌑 The Moon is new again!</h2>
      <p>You flew Nova through a whole lunar cycle: all eight phases, from New Moon back to New Moon.</p>
      <div class="cmoons" role="img" aria-label="All eight phases, done">${PHASES.map((p, i) => moonSVG(PHASE_DAY[i])).join('')}${moonSVG(0)}</div>
      <div class="bubble nova">${owlSVG('happy')}<p class="line" data-line="n_celebrate"><span class="who">Nova:</span> ${words('n_celebrate')}</p></div>
      <div class="bubble gus">${gusSVG('happy')}<p class="line" data-line="g_celebrate"><span class="who">Gus:</span> ${words('g_celebrate')}</p></div>
      <div class="cstats">
        <div class="cstat"><b>★ ${score}</b>stars this flight${best ? '<br><span class="newbest">New best!</span>' : ''}</div>
        <div class="cstat"><b>${run.firsts} of 8</b>right on the first try</div>
        <div class="cstat"><b>${learned} of ${C.FACTS.length}</b>sky facts seen</div>
        <div class="cstat"><b>★ ${S.best}</b>best flight</div>
      </div>
      ${again.length ? `<p>Nova will bring these back next time: <b>${again.join(', ')}</b>.</p>` : run.firsts >= T.legs ? '<p>Every fact on this flight was right on the first try. Owl-standing!</p>' : '<p>You fixed every fact you missed. Owl-standing!</p>'}
      <div class="stopact" style="justify-content:center">
        <a class="btn" href="./sky-watch">Back to Sky Watch</a>
        <button type="button" class="btn primary" id="again">Fly again 🦉</button>
      </div></div>`;
    celEl.hidden = false;
    $('#celebrateTitle', celEl).focus();
    $('#again', celEl).addEventListener('click', () => { celEl.hidden = true; celEl.innerHTML = ''; stage.inert = false; newRun(); });
    sfx('cheer');
    confetti($('#celebrateTitle', celEl), 60);
    const lines = ['n_celebrate', 'g_celebrate'];
    const play = (i) => {
      if (i >= lines.length || celEl.hidden) return;
      const line = $(`.line[data-line="${lines[i]}"]`, celEl), spans = $$('.w', line), timing = VOICE[lines[i]].words;
      speak(lines[i], (t) => { spans.forEach((s, j) => s.classList.toggle('on', t !== null && timing[j][1] <= t && (j === timing.length - 1 || timing[j + 1][1] > t))); })
        .then((done) => { if (done) setTimeout(() => play(i + 1), 250); });
    };
    setTimeout(() => play(0), 1200);
  }

  function confetti(el, n = 26){
    if (reduce || !el) return;
    const r = el.getBoundingClientRect(), cols = ['#3F55D9', '#FFC531', '#FF8FB1', '#4FCB9F', '#8FD3FF'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span');
      c.className = 'conf';
      if (i % 4 === 0) { c.textContent = '⭐'; c.style.background = 'none'; } else c.style.background = cols[i % cols.length];
      c.style.left = `${r.left + r.width / 2}px`; c.style.top = `${r.top + r.height / 2}px`;
      c.style.setProperty('--dx', `${(Math.random() - 0.5) * 320}px`);
      c.style.setProperty('--dy', `${-Math.random() * 220 - 30}px`);
      c.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
      document.body.append(c);
      setTimeout(() => c.remove(), 1100);
    }
  }

  /* Keep Tab inside an open dialog. */
  function trapTab(e){
    if (e.key !== 'Tab') return;
    const dlg = !stopEl.hidden ? stopEl : celEl;
    // The Sound button in the top bar stays in the loop: it's above the dialog, always in reach.
    const f = [muteBtn, ...$$('button:not([disabled]), a[href], summary, [tabindex="-1"]', dlg).filter((x) => x.offsetParent !== null || x === document.activeElement)];
    if (!f.length) return;
    const firstEl = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
  }

  /* ---------- start screen ---------- */
  function newRun(){
    run = { leg: 0, score: 0, firsts: 0, log: [] };
    score = 0; S.run = run; save();
    beginRun(true);
  }
  function beginRun(first){
    $('#startScreen').hidden = true;
    ny = H * 0.5; perchG.setAttribute('visibility', 'hidden'); clearItems();
    streak = 0;
    drawMoon(run.leg, run.leg);
    takeOff(first);
  }
  function showStart(){
    state = 'start'; setCtrls(false);
    $('#startArt').innerHTML = owlSVG('happy') + gusSVG('idle');
    const learned = Object.keys(S.progress.lastSeen).length;
    $('#startStats').textContent = S.runs || learned ? `Best flight: ★ ${S.best} · Sky facts seen: ${learned} of ${C.FACTS.length}` : '';
    const btns = $('#startBtns');
    if (S.run) {
      btns.innerHTML = `<button type="button" class="btn primary" id="cont">▶ Keep going: landing ${S.run.leg + 1} of 8</button><button type="button" class="btn" id="over">Start a new flight</button>`;
      $('#cont').addEventListener('click', () => { run = S.run; score = run.score; beginRun(false); });
      $('#over').addEventListener('click', newRun);
    } else {
      btns.innerHTML = '<button type="button" class="btn primary" id="go">🦉 Start flying</button>';
      $('#go').addEventListener('click', newRun);
    }
    const phase = S.run ? S.run.leg : 0;
    drawMoon(phase, phase);
    score = S.run ? S.run.score : 0; drawScore();
    moonlight = 100; drawMoonlight();
    drawNova(true);
  }

  showStart();
  requestAnimationFrame(frame);
}

export default { start };
