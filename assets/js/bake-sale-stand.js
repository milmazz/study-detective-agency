/*
  The game engine for Biscuit's Bake Sale Stand (games/math/bake-sale-stand.html).

  A sale day is eight customers at the stall, each with one decimal job. A
  first wrong answer gets Biscuit's hint and a second try; a second wrong
  answer shows the worked answer, and the day goes on. Every customer tips
  (most for a first try), the fundraiser jar fills as the day goes, and the
  day ends with a receipt. Between days the tips buy outfits for Biscuit and
  decorations for the stall. No timer, no lives, no game over.

  The jobs, the day planner, the shop and the save come from the content
  module the page passes to start(). Every wait comes from the tuning file,
  multiplied by opts.timeScale (the page tests set it to 0).

  Audio is extra, as in Nova's Night Flight: nothing plays before the first tap
  or key press, nothing plays when muted, every line is on screen as text, and
  one line ends (then a short quiet) before the next begins.

  Importing this module has no side effects; the page calls start(content).
*/
import { biscuitSVG, dottieSVG, stallSVG, customerSVG, CUSTOMER_KINDS, jarSVG, itemSVG, pieceSVG, giftBoxSVG } from './bake-sale-stand-art.js';
import { VOICE, SFX } from './bake-sale-stand-voice.js';

const SFX_GAIN = { bell: 0.45, register: 0.6, coins: 0.6, cheer: 0.6 };
const HOW = { first: 'First try ✔', second: 'Second try', shown: 'Answer shown' };
const HOW_PILL = { first: 'ok', second: 'mid', shown: 'low' };
const LETTER = 'ABCDEFGH';

export function start(C, opts = {}){
  const T = C.TUNING, N = T.customersPerDay;
  const scale = Number.isFinite(opts.timeScale) ? opts.timeScale : 1;
  const later = (ms, fn) => setTimeout(fn, ms * scale);
  const pause = (ms) => new Promise((r) => later(ms, r));
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const money = C.money;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = motion.matches;
  motion.addEventListener?.('change', (e) => { reduce = e.matches; });

  /* ---------- saved progress ---------- */
  let S;
  try { S = C.loadSave(localStorage.getItem(C.key)); } catch (e) { S = C.newSave(); }
  const save = () => { try { localStorage.setItem(C.key, JSON.stringify(S)); } catch (e) {} };

  /* ---------- elements ---------- */
  const counter = $('#counter'), stallEl = $('#stallArt'), jarEl = $('#jar'), tipsEl = $('#tips');
  const sideEl = $('#stallSide'), mainEl = $('main');
  const sayEl = $('#say'), capEl = $('#pupSay');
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
      const load = fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((res, rej) => { const p = AC.decodeAudioData(b, res, rej); if (p && p.catch) p.catch(() => {}); }));
      // A download that never settles gives up, so the lines queued behind it still play.
      const giveUp = new Promise((res, rej) => setTimeout(() => rej(new Error('slow')), T.waits.voiceLoad));
      buffers.set(url, Promise.race([load, giveUp]).catch(() => { buffers.delete(url); return null; }));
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
  let voiceEnd = null;
  function stopVoice(){
    voiceToken++;
    if (voiceSrc) { try { voiceSrc.onended = null; voiceSrc.stop(); } catch (e) {} voiceSrc = null; }
    // A line cut off still counts as ended, or every line queued after it would wait forever.
    if (voiceEnd) { const end = voiceEnd; voiceEnd = null; end(false); }
  }
  /* Play one line. Resolves when it ends, and at once when there is no sound. */
  function speak(id){
    const v = VOICE[id];
    if (!v || !v.url || !canPlay()) return Promise.resolve(false);
    const token = voiceToken;
    return buffer(v.url).then((b) => new Promise((res) => {
      if (!b || token !== voiceToken || !canPlay()) { res(false); return; }
      const src = AC.createBufferSource();
      let done = false;
      const end = (played) => { if (done) return; done = true; if (voiceSrc === src) voiceSrc = null; if (voiceEnd === end) voiceEnd = null; res(played); };
      src.buffer = b; src.connect(AC.destination);
      src.start(AC.currentTime + 0.02);
      voiceSrc = src; voiceEnd = end;
      src.onended = () => end(true);
      // If the iPad pauses the sound mid-line (a call, another app), onended may
      // never come: give up waiting a second after the line should have ended.
      // Stop the line too, or it would finish over the next one when the sound comes back.
      if (Number.isFinite(b.duration)) setTimeout(() => { if (!done) { try { src.onended = null; src.stop(); } catch (e) {} } end(true); }, (b.duration + 1) * 1000);
    }));
  }
  /*
    Dottie or Biscuit says a line (or two in a row). It goes on screen at once
    (the caption under the stall) and out loud when sound is on. Lines never
    overlap: a new one waits for the one playing to end, then a short quiet. A
    line still waiting is dropped for a newer one, so the voice never falls far
    behind the game. The caption stays up while its lines play, and at least
    waits.say a line with the sound off.
  */
  let talking = Promise.resolve(), talkToken = 0, capToken = 0;
  function talk(...ids){
    const vs = ids.map((id) => VOICE[id]).filter(Boolean);
    if (!vs.length) return;
    const cap = ++capToken, mine = ++talkToken;
    capEl.innerHTML = vs.map((v) => `<span><b>${v.who === 'dottie' ? 'Dottie' : 'Biscuit'}:</b> ${v.text}</span>`).join(' ');
    capEl.hidden = false;
    let left = 2;
    const hide = () => { if (--left === 0 && cap === capToken) capEl.hidden = true; };
    later(T.waits.say * vs.length, hide);
    talking = talking.then(async () => {
      for (const id of ids) {
        if (mine !== talkToken) break;
        if (await speak(id)) await pause(T.waits.lineGap);
      }
    }).catch(() => {}).finally(hide);   // a line that fails must not stop the ones after it
  }
  function hush(){ talkToken++; stopVoice(); }

  const muteBtn = $('#mute');
  function drawMute(){ muteBtn.classList.toggle('off', S.muted); muteBtn.textContent = S.muted ? '🔇 Sound off' : '🔊 Sound on'; muteBtn.setAttribute('aria-pressed', String(!S.muted)); }
  muteBtn.addEventListener('click', () => {
    S.muted = !S.muted; save(); drawMute();
    if (S.muted) { hush(); if (AC) AC.suspend().catch(() => {}); } else unlock();
  });
  drawMute();
  // The first tap or key press anywhere is what lets sound start.
  const firstGesture = () => { if (!gestured) unlock(); };
  document.addEventListener('pointerdown', firstGesture, true);
  document.addEventListener('keydown', firstGesture, true);
  // Safari on an iPad lets sound start only from a gesture that ends (a lifted
  // finger, a click) or a key, so try again on each of those until it runs.
  const wake = () => {
    if (S.muted || document.hidden) return;
    if (!AC) unlock();
    // 'suspended', or Safari's 'interrupted' after a call or a switch to another app.
    else if (AC.state !== 'running' && AC.state !== 'closed') AC.resume().catch(() => {});
  };
  for (const t of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(t, wake, true);

  /* ---------- the stall, the jar and the tips ---------- */
  let mode = 'start', customer = null, job = null;
  /* The screen the counter shows. The page's layout reads it (a tablet held upright pins a small stall during a day). */
  const setMode = (m) => { mode = m; if (mainEl) mainEl.dataset.mode = m; };
  const itemName = (id) => (C.CATALOG.find((c) => c.id === id) || {}).name;
  function drawStall(mood = 'idle', arriving = false){
    stallEl.innerHTML = stallSVG(S.worn, { mood, customer: customer && customer.kind, arriving });
    const worn = Object.values(S.worn).map(itemName).filter(Boolean);
    stallEl.setAttribute('aria-label', `The bake sale stall. ${worn.length ? `Out today: ${worn.join(', ')}.` : ''}${customer ? ` ${customer.who} is at the counter.` : ''}`);
  }
  function drawJar(served = S.today ? S.today.log.length : 0){
    jarEl.innerHTML = jarSVG(served, N) + `<span class="jarcount" aria-hidden="true">${served}/${N}</span>`;
    jarEl.setAttribute('aria-valuenow', String(served));
    jarEl.setAttribute('aria-valuetext', `${served} of ${N} customers served`);
  }
  function drawTips(){ tipsEl.textContent = money(S.tips); }
  const drawAll = () => { drawStall(); drawJar(); drawTips(); };
  /*
    A new screen on the counter: bring the counter's top into view (below the
    sticky top bar, which html's scroll-padding-top leaves room for) when it
    is above the screen or far down it, so the next customer's order is never
    left out of sight above a phone's screen. Then focus its heading.
  */
  const barBottom = () => ($('.topbar') ? $('.topbar').getBoundingClientRect().bottom : 0);
  /* How much of the screen a pinned stall keeps above the counter: its height when it is pinned over the counter's column, 0 when it scrolls away or sits beside the counter. */
  function pinned(){
    if (!sideEl || getComputedStyle(sideEl).position !== 'sticky') return 0;
    const s = sideEl.getBoundingClientRect(), c = counter.getBoundingClientRect();
    return s.right <= c.left + 1 ? 0 : s.height;
  }
  function bringUp(){
    const r = counter.getBoundingClientRect(), bar = barBottom(), over = pinned(), behavior = reduce ? 'auto' : 'smooth';
    if (!(r.top < bar + over || r.top > window.innerHeight * 0.6)) return;
    if (over) window.scrollTo({ top: window.scrollY + r.top - bar - over - 6, behavior });
    else counter.scrollIntoView({ block: 'start', behavior });
  }
  /* The stall back in view when it has mostly scrolled away: after a purchase she sees Biscuit in the new outfit. */
  function seeStall(){
    if (!sideEl) return;
    const r = stallEl.getBoundingClientRect();
    if (r.bottom - barBottom() < r.height * 0.6) sideEl.scrollIntoView?.({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }
  const focusTop = (el) => { bringUp(); if (el) el.focus({ preventScroll: true }); };

  /* ---------- the start screen ---------- */
  let toldGift = false;
  function showStart(fromButton){
    setMode('start'); customer = null; job = null; drawAll();
    const going = S.today, started = S.days || S.tips || S.owned.length || going || S.receipts.length;
    counter.innerHTML = `<div class="screenbox" id="startBox">
      <div class="duo">${dottieSVG('happy')}${biscuitSVG(S.worn, 'happy')}</div>
      <h2 id="startTitle" tabindex="-1">Biscuit’s Bake Sale Stand</h2>
      <p>${VOICE.d_welcome.text}</p>
      <p class="small">Every customer brings one decimal job: ring up an order, make change, stock the shelf and more. Tips go in your jar, and the shop turns them into outfits for Biscuit and decorations for the stall.</p>
      ${S.days ? `<p class="startstats">Days done: <b>${S.days}</b> · Tips: <b>${money(S.tips)}</b></p>` : ''}
      <div class="screenbtns">
        <button type="button" class="btn primary" id="openBtn">${!going ? `🧁 Open the stall: day ${S.days + 1}` : going.log.length >= N ? `🧾 Close up day ${S.days + 1}` : `▶ Keep going: customer ${going.log.length + 1} of ${N}`}</button>
        <button type="button" class="btn" id="shopBtn">🛍️ Shop</button>
        ${S.receipts.length ? '<button type="button" class="btn" id="pastBtn">🧾 Past days</button>' : ''}
      </div>
      ${giftWaiting() ? `<div class="giftbox" id="giftBox">${giftBoxSVG()}<p><b>🎁 A mystery customer left you a gift box!</b></p><button type="button" class="btn primary" id="openGift">Open it 🎁</button></div>` : ''}
      ${started ? '<div class="overrow" id="overRow"><button type="button" class="btn small-btn" id="overBtn">Start over</button></div>' : ''}
    </div>`;
    $('#openBtn').addEventListener('click', openDay);
    $('#shopBtn').addEventListener('click', showShop);
    $('#openGift')?.addEventListener('click', openGift);
    $('#pastBtn')?.addEventListener('click', showPast);
    $('#overBtn')?.addEventListener('click', askStartOver);
    // Told once a visit, not each time she comes back from the shop.
    if (giftWaiting() && !toldGift) { toldGift = true; say('A mystery customer left you a gift box. Open it with the Open it button.'); }
    if (fromButton) focusTop($('#startTitle'));
  }

  /* "Start over" asks with a second button on the page, never on one tap. */
  function askStartOver(){
    const row = $('#overRow');
    row.innerHTML = `<p><b>Start over?</b> This empties the tip jar and the shop bag, and clears the receipts.</p>
      <div class="screenbtns"><button type="button" class="btn" id="overNo">Keep my stall</button><button type="button" class="btn danger" id="overYes">Yes, start over</button></div>`;
    $('#overNo').addEventListener('click', () => { showStart(); $('#overBtn')?.focus(); });
    $('#overYes').addEventListener('click', () => { hush(); S = { ...C.newSave(), muted: S.muted }; save(); showStart(); $('#startTitle').focus(); });
    $('#overNo').focus();
  }

  /* ---------- a sale day ---------- */
  /*
    The day's seed fixes its menu prices, and each customer's name and numbers,
    so a reload brings back the same customer with the same job (and the same
    try), not a fresh one.
  */
  const newSeed = () => Math.floor(Math.random() * 4294967296);
  /* Each name is always the same animal. */
  const kindOf = (who) => CUSTOMER_KINDS[Math.max(0, C.NAMES.indexOf(who)) % CUSTOMER_KINDS.length];
  function openDay(){
    if (!S.today) {
      const gift = opts.rollGift ? opts.rollGift(S) : C.rollGift(S, Math.random);
      S.today = { plan: C.planDay(S.missed, S.days + 1, Math.random, S.owed), log: [], tips: 0, sold: 0, seed: newSeed(), gift: gift ? { at: gift.at, id: gift.id, opened: false } : null };
      save();
      talk('b_open');
    } else {
      if (!Number.isInteger(S.today.seed)) { S.today.seed = newSeed(); save(); }
      talk('d_back');
    }
    setMode('day');
    nextCustomer();
  }

  function nextCustomer(){
    const t = S.today, i = t.log.length;
    if (i >= N) { endDay(); return; }
    const slot = t.plan[i], day = S.days + 1;
    const r = C.rng((t.seed + (i + 1) * 0x9E3779B1) >>> 0);
    const used = new Set(t.log.map((l) => l.who)), lastKind = i > 0 ? kindOf(t.log[i - 1].who) : null;
    const free = C.NAMES.filter((n) => !used.has(n)), fresh = free.filter((n) => kindOf(n) !== lastKind);
    const names = fresh.length ? fresh : free.length ? free : C.NAMES;
    const who = names[Math.floor(r() * names.length)];
    customer = { who, kind: kindOf(who) };
    // One menu a day: a slice of pie costs the same for every customer.
    const menu = C.makeMenu(C.rng(t.seed), day >= 2 ? 2 : 1);
    const p = C.makeProblem(slot.job, r, { lvl: C.levelFor(day, i), menu, who });
    // A reload after a first miss comes back to the second try, not a new first one.
    const cur = t.cur && t.cur.i === i && t.cur.tries === 1 && typeof t.cur.miss === 'string' ? t.cur : null;
    job = { p, i, slot, tries: cur ? 1 : 0, miss: cur ? cur.miss : null, back: !!cur, sel: new Set(), entry: '', fresh: false, hand: [], order: [], done: false };
    if (opts.onProblem) opts.onProblem(p);
    drawStall('idle', !reduce); drawJar(); sfx('bell');
    counter.innerHTML = `<p class="waiting" id="waiting">🛎️ ${customer.who} is walking up to the stall…</p>`;
    bringUp();
    say(`${customer.who} is at the counter.`);
    later(T.waits.arrive, () => { if (job && job.p === p) renderJob(); });
  }

  function renderJob(){
    const { p } = job, back = job.slot.why === 'comeback' || job.slot.why === 'missed';
    counter.innerHTML = `<article class="job" aria-labelledby="jobTitle">
      <div class="qhead"><span class="chip">${C.JOBS[p.job].name}</span><span class="qnum">Customer ${job.i + 1} of ${N}</span></div>
      <div class="bubble">${customerSVG(customer.kind)}<p><b>${customer.who}:</b> ${p.say}</p></div>
      ${back ? `<p class="again">🔁 ${VOICE.b_again.text}</p>` : ''}
      <h2 class="qtext" id="jobTitle" tabindex="-1">${p.q}</h2>
      ${p.fig ? `<div class="fig">${p.fig}</div>` : ''}
      <div class="answer" id="answer">${widget(p)}</div>
      <div class="fb" id="fb" aria-live="polite"></div>
      <p class="fb info" id="note" role="status"></p>
      <div class="explain" id="worked" hidden></div>
      <div class="qact" id="qact"></div>
    </article>`;
    wire(p);
    if (job.back) {
      // Back after a reload, one try down: the hint is up again, and a crossed-out choice stays crossed out.
      if (p.kind === 'mc' && Number(job.miss) !== p.answer) crossOut(Number(job.miss));
      hintBox('Welcome back! This is your second try.');
    } else if (back) talk('b_again');
    focusTop($('#jobTitle'));
  }

  /* ---------- the answer widgets ---------- */
  const optsHTML = (p) => `<div class="opts">${p.opts.map((o, i) => `<div class="opt" data-i="${i}"><button type="button" class="pick" aria-pressed="false"><span class="let">${LETTER[i]}</span><span class="otext">${o}</span></button></div>`).join('')}</div>`;
  const checkBtn = (label = 'Check ✔') => `<div class="qact"><button type="button" class="btn primary" id="checkBtn">${label}</button></div>`;
  function widget(p){
    if (p.kind === 'typed') {
      const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '⌫'];
      return `<div class="register">
        <output class="regshow" id="regShow" aria-live="polite"><span class="cur">${p.unit === '$' ? '$' : ''}</span><span id="regVal" class="regval empty">type the amount</span></output>
        <div class="keypad" role="group" aria-label="Register keys">${keys.map((k) => `<button type="button" class="key" data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k === '.' ? 'Decimal point' : k}">${k}</button>`).join('')}</div>
        <button type="button" class="btn primary ring" id="checkBtn">Ring it up ✔</button>
        <p class="howto">Tap the keys or type on a keyboard, then press Enter.</p>
      </div>`;
    }
    if (p.kind === 'mc') return optsHTML(p);
    if (p.kind === 'multi') return optsHTML(p) + checkBtn();
    if (p.kind === 'change') {
      return `<div class="drawer">
        <p class="handlabel">In your hand for ${customer.who}: <b id="handWords">nothing yet</b></p>
        <div class="pile hand" id="hand"><span class="empty">Tap money in the drawer to add it.</span></div>
        <div class="coinbtns" role="group" aria-label="The cash drawer">${Object.keys(C.PIECES).map((k) => `<button type="button" class="coinbtn piece" data-k="${k}" aria-label="Add a ${C.PIECE_NAME[k][0]}">${pieceSVG(k)}<span>${C.PIECE_NAME[k][0]}</span></button>`).join('')}</div>
        <div class="qact"><button type="button" class="btn primary" id="checkBtn">Hand it over ✔</button><button type="button" class="btn" id="emptyBtn">Empty my hand</button></div>
      </div>`;
    }
    // order
    return `<ol class="slots" id="slots">${p.items.map((x, k) => `<li class="slot empty"><span class="sn">${k + 1}</span><span>${k === 0 ? (p.dir === 'up' ? 'least' : 'greatest') : k === p.items.length - 1 ? (p.dir === 'up' ? 'greatest' : 'least') : '…'}</span></li>`).join('')}</ol>
      <div class="pool" id="pool">${p.items.map((t, i) => `<button type="button" class="card-chip" data-i="${i}">${t}</button>`).join('')}</div>${checkBtn()}`;
  }

  function wire(p){
    const box = $('#answer');
    $('#checkBtn', box)?.addEventListener('click', check);
    if (p.kind === 'typed') $$('.key', box).forEach((b) => b.addEventListener('click', () => typeKey(b.dataset.k)));
    if (p.kind === 'mc') $$('.opt', box).forEach((o) => $('.pick', o).addEventListener('click', () => { if (job.done) return; job.sel = new Set([+o.dataset.i]); mark(); check(); }));
    if (p.kind === 'multi') $$('.opt', box).forEach((o) => $('.pick', o).addEventListener('click', () => {
      if (job.done) return;
      const i = +o.dataset.i;
      if (job.sel.has(i)) job.sel.delete(i); else job.sel.add(i);
      mark(); note('');
    }));
    if (p.kind === 'change') {
      $$('.piece', box).forEach((b) => b.addEventListener('click', () => {
        if (job.done) return;
        if (job.hand.length >= T.handMax) { note('Your hand is full. Take some back, or empty it.'); return; }
        job.hand.push(b.dataset.k); drawHand(); note('');
      }));
      $('#emptyBtn', box).addEventListener('click', () => { if (job.done) return; job.hand = []; drawHand(); });
    }
    if (p.kind === 'order') $$('.card-chip', box).forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; if (job.done || job.order.includes(i) || job.order.length >= p.items.length) return; job.order.push(i); drawOrder(); note(''); }));
  }
  function mark(){ $$('#answer .opt').forEach((o) => { const on = job.sel.has(+o.dataset.i); o.classList.toggle('on', on); $('.pick', o).setAttribute('aria-pressed', String(on)); }); }

  /* The register: the real keyboard and the on-screen keys both land here. */
  function typeKey(k){
    if (!job || job.done || job.p.kind !== 'typed') return;
    if (job.fresh) { job.fresh = false; if (k !== '⌫') job.entry = ''; $('#answer .register')?.classList.remove('wrongin'); }
    let e = job.entry;
    if (k === '⌫') e = e.slice(0, -1);
    else if (k === '.') { if (!e.includes('.')) e += '.'; }
    else if (/^\d$/.test(k)) {
      const [w, f] = e.split('.');
      if (f !== undefined ? f.length < 2 : w.length < 5) e += k;
    }
    job.entry = e;
    const v = $('#regVal');
    v.textContent = e || 'type the amount';
    v.classList.toggle('empty', !e);
    note('');
  }
  function drawHand(){
    const hand = $('#hand'), counts = {};
    for (const k of job.hand) counts[k] = (counts[k] || 0) + 1;
    $('#handWords').textContent = C.pieceWords(counts);
    hand.innerHTML = job.hand.length ? job.hand.map((k, j) => `<button type="button" class="inhand" data-j="${j}" aria-label="Take back a ${C.PIECE_NAME[k][0]}">${pieceSVG(k)}</button>`).join('') : '<span class="empty">Tap money in the drawer to add it.</span>';
    $$('.inhand', hand).forEach((b) => b.addEventListener('click', () => { if (job.done) return; job.hand.splice(+b.dataset.j, 1); drawHand(); $('#hand .inhand')?.focus(); }));
  }
  function drawOrder(){
    const p = job.p;
    $$('#slots .slot').forEach((li, k) => {
      const i = job.order[k];
      if (i === undefined) { li.className = 'slot empty'; li.innerHTML = `<span class="sn">${k + 1}</span><span>…</span>`; return; }
      li.className = 'slot';
      li.innerHTML = `<button type="button" class="placed" aria-label="${p.items[i]}, spot ${k + 1}. Tap to take it back."><span class="sn">${k + 1}</span>${p.items[i]}</button>`;
      $('.placed', li).addEventListener('click', () => { if (job.done) return; job.order.splice(k, 1); drawOrder(); });
    });
    $$('#pool .card-chip').forEach((b) => { b.hidden = job.order.includes(+b.dataset.i); });
  }

  /* A short note under the answer ("pick two first"). Typing clears it; Biscuit's hint in #fb stays up for the whole second try. */
  function note(text){ const el = $('#note'); if (el) el.textContent = text; }
  function fb(html, kind){ const el = $('#fb'); if (!el) return; el.className = 'fb' + (kind ? ' ' + kind : ''); el.innerHTML = html; }

  /* ---------- checking an answer ---------- */
  function grade(){
    const p = job.p;
    if (p.kind === 'typed') {
      const r = C.readCents(job.entry);
      if (r.need) return { need: 'Type the amount on the register first.' };
      if (r.cents === null) return { need: 'Money stops at two places after the point: dimes, then pennies.' };
      return { ok: r.cents === p.answer, note: `You rang up ${money(r.cents)}.` };
    }
    if (p.kind === 'mc') return { ok: job.sel.has(p.answer) };
    if (p.kind === 'multi') {
      const n = p.answers.length;
      if (job.sel.size !== n) return { need: `Pick ${n} answers before you check.` };
      const right = p.answers.filter((a) => job.sel.has(a)).length;
      return { ok: right === n, note: right ? `${right} of your ${n} picks ${right === 1 ? 'is' : 'are'} right.` : 'Neither pick is right yet.' };
    }
    if (p.kind === 'change') {
      if (!job.hand.length) return { need: 'Tap bills and coins into your hand first.' };
      const g = C.gradeChange(p, job.hand);
      return { ok: g.ok, note: g.diff > 0 ? 'That’s more change than the customer should get.' : 'That’s not enough change yet.' };
    }
    if (job.order.length < p.items.length) return { need: 'Put every one in a spot first.' };
    const g = C.gradeOrder(p, job.order);
    return { ok: g.ok, note: `${g.inPlace} of ${p.items.length} are in the right spot.` };
  }

  /* Her answer as one string, by what it is worth: 3.8 and 3.80 are the same answer, and so are a dime and two nickels. */
  function answerKey(){
    const p = job.p;
    if (p.kind === 'typed') return String(C.readCents(job.entry).cents);
    if (p.kind === 'change') return String(job.hand.reduce((sum, k) => sum + (C.PIECES[k] || 0), 0));
    if (p.kind === 'order') return job.order.join(',');
    return [...job.sel].sort((x, y) => x - y).join(',');
  }
  function crossOut(i){
    const o = $$('#answer .opt').find((x) => +x.dataset.i === i);
    if (o) { o.classList.add('wrong', 'crossed'); $('.pick', o).disabled = true; }
  }
  function hintBox(lead, extra = ''){
    fb(`<div class="fbrow">${biscuitSVG(S.worn, 'think')}<div><strong>${lead}</strong> ${extra}<p class="hint"><b>Hint:</b> ${job.p.hint}</p></div></div>`, 'oops');
  }
  function check(){
    if (!job || job.done) return;
    const p = job.p, g = grade();
    if (g.need) { note(g.need); return; }
    // The same answer as the miss, checked again (a second Enter, a double tap,
    // the same amount typed another way), is not her second try.
    const key = answerKey();
    if (job.tries === 1 && key === job.miss) { note(`That’s the same ${p.kind === 'typed' || p.kind === 'change' ? 'amount' : 'answer'} as before. Change your answer, then check it again.`); if (p.kind === 'typed') job.fresh = true; $('#note').scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); return; }
    job.tries++;
    if (g.ok) { finish(true); return; }
    if (job.tries >= 2) { finish(false); return; }
    // The first miss: Biscuit's hint and another go. Her answer stays up (all but
    // a crossed-out choice), so she can see what the hint is about and change it.
    note('');
    job.miss = key;
    S.today.cur = { i: job.i, tries: 1, miss: key }; save();
    if (p.kind === 'mc') { for (const i of job.sel) crossOut(i); job.sel.clear(); mark(); }
    if (p.kind === 'typed') { job.fresh = true; $('#answer .register').classList.add('wrongin'); }
    const id = pick(['b_try1', 'b_try2', 'b_try3']);
    hintBox(VOICE[id].text, g.note || '');
    talk(id);
    drawStall('think');
    if (p.kind === 'mc') { const open = $$('#answer .opt .pick').find((b) => !b.disabled); if (open) open.focus({ preventScroll: true }); }
    $('#fb').scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }

  function finish(right){
    job.done = true;
    note('');
    const p = job.p, t = S.today;
    const how = right ? (job.tries === 1 ? 'first' : 'second') : 'shown';
    lockAnswer(right);
    const tip = C.tipFor(how);
    S.tips += tip; t.tips += tip; t.sold += p.sale || 0;
    t.log.push({ job: p.job, how, who: customer.who });
    S.missed = C.noteJob(S.missed, p.job, how);
    t.plan = C.comeback(t.plan, t.log, job.i, S.owed);
    delete t.cur;
    save(); drawTips(); drawJar(); drawStall(how === 'shown' ? 'idle' : 'happy'); sfx('coins');
    const id = how === 'first' ? pick(['b_right1', 'b_right2', 'b_right3', 'b_right4']) : how === 'second' ? pick(['b_second1', 'b_second2']) : pick(['b_shown1', 'b_shown2']);
    const tipPop = `<span class="tippop">+${tip}¢ tip in the jar</span>`;
    fb(`<div class="fbrow">${biscuitSVG(S.worn, how === 'shown' ? 'idle' : 'happy')}<div><strong>${VOICE[id].text}</strong> ${tipPop}${how === 'first' ? '' : '<br>This kind of order will come back, so you can go for the first-try tip.'}</div></div>`, how === 'shown' ? 'oops' : 'good');
    // A mystery customer: Dottie spots the gift box right after Biscuit's line.
    talk(id, ...(t.gift && t.gift.at === job.i && !t.gift.opened ? ['d_gift'] : []));
    const ex = $('#worked');
    if (how === 'shown') { ex.innerHTML = `<h3 id="workedTitle" tabindex="-1">Biscuit’s worked answer</h3>${p.worked}`; ex.hidden = false; }
    const last = t.log.length >= N;
    const box = t.gift && t.gift.at === job.i && !t.gift.opened
      ? `<div class="giftbox" id="giftBox">${giftBoxSVG()}<p><b>🎁 ${customer.who} left a gift box!</b> It was a mystery customer. Busy? It’ll wait for you at closing time.</p><button type="button" class="btn" id="openGift">Open it 🎁</button></div>` : '';
    $('#qact').innerHTML = `${box}<button type="button" class="btn primary" id="nextBtn" disabled>${last ? 'Close up for the day 🧾' : 'Next customer 🛎️'}</button>`;
    $('#openGift')?.addEventListener('click', openGift);
    if (box) say(`${customer.who} left a gift box! It was a mystery customer.`);
    const go = $('#nextBtn');
    go.addEventListener('click', () => { if (!last) talk(pick(['b_next1', 'b_next2'])); nextCustomer(); });
    // A shown answer takes focus to its heading, so a held key can't skip it.
    if (how === 'shown') $('#workedTitle').focus({ preventScroll: true });
    if (how === 'first') confetti($('#fb'));
    // The tip drops into the jar before the next customer can be called.
    later(T.waits.cheer, () => {
      if (!go.isConnected) return;
      go.disabled = false;
      // An opened gift box keeps the focus on its own "Put it on"; once that is pressed, Next takes it.
      if (go.dataset.takeFocus || (how !== 'shown' && !$('#giftBox')?.contains(document.activeElement))) go.focus({ preventScroll: true });
      go.scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  function lockAnswer(right){
    const p = job.p;
    $$('#answer button').forEach((b) => { b.disabled = true; });
    if (p.kind === 'mc' || p.kind === 'multi') {
      const ans = p.kind === 'mc' ? [p.answer] : p.answers;
      $$('#answer .opt').forEach((o) => { const i = +o.dataset.i; o.classList.add('locked'); if (ans.includes(i)) o.classList.add('correct'); else if (job.sel.has(i)) o.classList.add('wrong'); });
    } else if (p.kind === 'typed') {
      const v = $('#regVal');
      // Right or shown, the register prints the amount the way a register does: $3.20, not $3.2.
      v.textContent = C.dec(p.answer, 2); v.classList.remove('empty');
      $('#answer .register').classList.remove('wrongin');
      $('#answer .register').classList.add(right ? 'rightin' : 'shownin');
    } else if (p.kind === 'order' && !right) {
      job.order = p.answer.slice(); drawOrder();
      $$('#slots .placed').forEach((b) => { b.disabled = true; });
    }
  }

  /* ---------- a mystery customer's gift box ---------- */
  function giftWaiting(){ const t = S.today; return !!(t && t.gift && !t.gift.opened && t.log.length > t.gift.at); }
  function openGift(){
    const t = S.today, g = t && t.gift;
    if (!g || g.opened) return;
    S = C.takeGift(S, g.id); g.opened = true;
    save(); sfx('cheer');
    $('#giftBox').innerHTML = revealHTML(g.id);
    say(giftSaid(g.id));
    talk('b_gift');
    wireWear(g.id).focus({ preventScroll: true });
  }
  const giftSaid = (id) => `In the gift box: ${itemName(id)}! It’s on the Gifts shelf now.`;
  /* What was in the box: the gift, and a button to put it on there and then. */
  function revealHTML(id, lead = ''){
    const it = C.CATALOG.find((c) => c.id === id);
    return `<div class="itemart">${itemSVG(id)}</div><p>${lead}<b>🎁 ${it.name}!</b> The shop doesn’t sell this one. It’s on the Gifts shelf now.</p><button type="button" class="btn primary" id="wearGift">${it.shelf === 'outfit' ? 'Put it on' : 'Hang it up'}</button>`;
  }
  function wireWear(id){
    const it = C.CATALOG.find((c) => c.id === id), wearBtn = $('#wearGift');
    wearBtn.addEventListener('click', () => {
      S = C.wear(S, id); save(); drawStall('happy'); seeStall();
      if (it.shelf === 'outfit') talk('b_wear');
      wearBtn.disabled = true; wearBtn.textContent = it.shelf === 'outfit' ? 'Wearing ✔' : 'Up ✔';
      // The Biscuits already on this screen put it on too.
      $$('.biscuit-svg', counter).forEach((el) => { el.outerHTML = biscuitSVG(S.worn, el.dataset.mood); });
      // The button just turned off, so the focus goes on to what comes next: Next in a job (if its tip
      // hasn't dropped yet, it takes the focus when it wakes up), else the screen's main button.
      const next = $('#nextBtn');
      if (next) { if (next.disabled) next.dataset.takeFocus = '1'; else next.focus({ preventScroll: true }); } else $('.screenbtns .btn.primary', counter)?.focus({ preventScroll: true });
    });
    return wearBtn;
  }

  /* ---------- end of day: the receipt ---------- */
  function endDay(){
    const t = S.today, day = S.days + 1;
    const rows = t.log.map((l) => ({ who: l.who, job: l.job, how: l.how }));
    const surprise = t.gift && !t.gift.opened ? t.gift.id : null;
    if (surprise) { S = C.takeGift(S, surprise); t.gift.opened = true; }
    S = C.finishDay(S, { day, rows, tips: t.tips, sold: t.sold, ...(t.gift ? { gift: t.gift.id } : {}) });
    save();
    customer = null; job = null; setMode('receipt');
    // The jar stays full on the receipt: it is today's jar until the next day opens.
    drawStall(); drawJar(N); drawTips();
    say(`The stall is closed for today.${surprise ? ` ${giftSaid(surprise)}` : ''}`);
    const rc = S.receipts[0];
    showReceipt(rc, surprise);
    talk('b_closed', rc.rows.every((r) => r.how === 'first') ? 'd_allfirst' : 'd_dayend', ...(surprise ? ['b_gift'] : []));
    sfx('cheer');
  }

  function receiptHTML(rc, headingTag = 'h2', id = ''){
    const firsts = rc.rows.filter((r) => r.how === 'first').length, all = firsts === rc.rows.length && rc.rows.length > 0;
    const job = (r) => C.JOBS[r.job] || { name: r.job, skill: '' };
    return `<div class="receipt"${id ? ` id="${id}"` : ''}>
      <${headingTag} ${id ? 'id="receiptTitle" tabindex="-1"' : ''}>🧾 Day ${rc.day} receipt</${headingTag}>
      <div class="tablewrap"><table class="daytable"><thead><tr><th scope="col">Customer</th><th scope="col">Job</th><th scope="col">Skill</th><th scope="col">How it went</th></tr></thead>
      <tbody>${rc.rows.map((r) => `<tr><th scope="row">${r.who}</th><td>${job(r).name}</td><td>${C.SKILLS[job(r).skill] || ''}</td><td><span class="pill ${HOW_PILL[r.how]}">${HOW[r.how]}</span></td></tr>`).join('')}</tbody></table></div>
      <p class="rtotals">First try: <b>${firsts} of ${rc.rows.length}</b> · Tips: <b>${money(rc.tips || 0)}</b> · Thank-you bonus: <b>${money(rc.bonus || 0)}</b></p>
      ${all ? '<p class="allfirst">🌟 Every one first try!</p>' : ''}
      ${rc.gift && itemName(rc.gift) ? `<p class="rgift">🎁 A mystery customer left a gift box: <b>${itemName(rc.gift)}</b>.</p>` : ''}
    </div>`;
  }

  function showReceipt(rc, surprise = null){
    counter.innerHTML = `<div class="screenbox">${receiptHTML(rc, 'h2', 'receipt')}
      ${surprise ? `<div class="giftbox" id="giftBox">${revealHTML(surprise, 'The mystery customer’s gift box, opened at closing time: ')}</div>` : ''}
      <div class="screenbtns"><button type="button" class="btn primary" id="shopBtn">🛍️ Shop</button><button type="button" class="btn" id="openBtn">🧁 Open the stall: day ${S.days + 1}</button><button type="button" class="btn" id="homeBtn">🏠 Stall door</button></div></div>`;
    $('#shopBtn').addEventListener('click', showShop);
    $('#openBtn').addEventListener('click', openDay);
    $('#homeBtn').addEventListener('click', showStart);
    if (surprise) wireWear(surprise);
    if (!reduce && rc.rows.every((r) => r.how === 'first')) confetti($('#receiptTitle'), 50);
    focusTop($('#receiptTitle'));
  }

  function showPast(){
    setMode('past');
    counter.innerHTML = `<div class="screenbox"><h2 id="pastTitle" tabindex="-1">🧾 Past days</h2>
      <p class="small">The last ${T.receiptsKept} days, newest first.</p>
      ${S.receipts.map((rc, k) => `<details class="pastday"${k === 0 ? ' open' : ''}><summary>Day ${rc.day}: ${rc.rows.filter((r) => r.how === 'first').length} of ${rc.rows.length} first try</summary>${receiptHTML(rc, 'h3')}</details>`).join('')}
      <div class="screenbtns"><button type="button" class="btn primary" id="homeBtn">Back to the stall</button></div></div>`;
    $('#homeBtn').addEventListener('click', showStart);
    focusTop($('#pastTitle'));
  }

  /* ---------- the shop ---------- */
  let tapeHTML = '';
  function showShop(){
    setMode('shop'); customer = null; job = null; drawStall('happy');
    const fresh = !counter.querySelector('#shop');
    if (fresh) { tapeHTML = ''; talk('d_shop'); }
    const card = (c) => {
      const owned = c.free || S.owned.includes(c.id), on = S.worn[c.slot] === c.id;
      if (c.gift && !owned) return `<li class="item gift mystery" data-id="${c.id}"><div class="itemart">${giftBoxSVG()}</div><b class="iname" aria-hidden="true">?</b><span class="vh">A mystery gift. </span><span class="price">Found on a gift day</span></li>`;
      const btn = !owned
        ? `<button type="button" class="btn buy" data-id="${c.id}" aria-label="Buy the ${c.name} for ${money(c.price)}">Buy · ${money(c.price)}</button>`
        : `<button type="button" class="btn wear${on ? ' on' : ''}" data-id="${c.id}" aria-pressed="${on}">${on ? (c.shelf === 'outfit' ? 'Wearing ✔' : 'Up ✔') : (c.shelf === 'outfit' ? 'Put it on' : 'Hang it up')}</button>`;
      return `<li class="item${owned ? ' owned' : ''}${c.gift ? ' gift' : ''}" data-id="${c.id}"><div class="itemart">${itemSVG(c.id)}</div><b class="iname">${c.name}</b><span class="price">${c.gift ? 'A gift' : c.price ? money(c.price) : 'Free'}</span>${btn}</li>`;
    };
    const shelf = (s) => C.CATALOG.filter((c) => c.shelf === s && !c.gift).map(card).join('');
    counter.innerHTML = `<div class="screenbox shop" id="shop">
      <div class="shophead">${dottieSVG('happy')}<div><h2 id="shopTitle" tabindex="-1">🛍️ The shop</h2><p>Your tips: <b class="shoptips">${money(S.tips)}</b></p></div></div>
      <div class="tape" id="tape" aria-live="polite"${tapeHTML ? '' : ' hidden'}>${tapeHTML}</div>
      <h3>For Biscuit</h3><ul class="items">${shelf('outfit')}</ul>
      <h3>For the stall</h3><ul class="items">${shelf('stall')}</ul>
      <h3>Gifts</h3><p class="small">Mystery customers leave these. The shop never sells them.</p><ul class="items">${C.CATALOG.filter((c) => c.gift).map(card).join('')}</ul>
      <div class="screenbtns"><button type="button" class="btn primary" id="homeBtn">Back to the stall</button></div></div>`;
    $$('#shop .buy').forEach((b) => b.addEventListener('click', () => buyItem(b.dataset.id)));
    $$('#shop .wear').forEach((b) => b.addEventListener('click', () => toggleItem(b.dataset.id)));
    $('#homeBtn').addEventListener('click', showStart);
    if (fresh) focusTop($('#shopTitle'));
  }
  function refocus(id, cls){ const b = $(`#shop .item[data-id="${id}"] .${cls}`) || $(`#shop .item[data-id="${id}"] .btn`); if (b) b.focus({ preventScroll: true }); }

  function buyItem(id){
    const r = C.buy(S, id), it = C.CATALOG.find((c) => c.id === id);
    if (!r.save) {
      if (r.reason === 'short') {
        tapeHTML = `<p class="tapeline">${money(S.tips)} − ${money(it.price)}: not enough yet. You need <b>${money(r.need)} more</b>.</p>`;
        talk('d_short');
      }
      showShop(); refocus(id, 'buy');
      // The "not enough yet" line sits above the shelves: bring it into view.
      if (tapeHTML) $('#tape')?.scrollIntoView?.({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      return;
    }
    S = C.wear(r.save, id);
    save(); drawTips(); sfx('register');
    const { before, price, after } = r.tape;
    // A register tape she doesn't have to solve: tips − price = what's left.
    tapeHTML = `<p class="tapehead">🧾 ${it.name}</p><table class="tapesum" aria-label="${money(before)} minus ${money(price)} equals ${money(after)}"><tbody><tr><td></td><td>${money(before)}</td></tr><tr><td>−</td><td>${money(price)}</td></tr><tr class="tbar"><td>=</td><td>${money(after)}</td></tr></tbody></table><p class="vh">${money(before)} − ${money(price)} = ${money(after)} left</p>`;
    talk(it.shelf === 'outfit' ? 'b_wear' : 'd_bought');
    // "Wearing ✔" appears under the same finger: a double tap must not take it straight off again.
    held = { id, until: Date.now() + T.waits.buyHold * scale };
    showShop(); refocus(id, 'wear'); seeStall();
  }
  let held = { id: null, until: 0 };
  function toggleItem(id){
    if (held.id === id && Date.now() < held.until) return;
    const it = C.CATALOG.find((c) => c.id === id);
    S = S.worn[it.slot] === id ? C.takeOff(S, it.slot) : C.wear(S, id);
    save();
    if (S.worn[it.slot] === id && it.shelf === 'outfit') talk('b_wear');
    showShop(); refocus(id, 'wear'); seeStall();
  }

  /* ---------- keys ---------- */
  const pressable = (el) => !!(el && el.closest && el.closest('button, a[href], summary, input, select, textarea'));
  const isSpace = (e) => e.key === ' ' || e.key === 'Spacebar';
  document.addEventListener('keydown', (e) => {
    // A held Enter or Space must not press the button that appears under it,
    // skip a hint or a worked answer, or flip a shop item on and off.
    if (e.repeat && (e.key === 'Enter' || isSpace(e))) { e.preventDefault(); return; }
    if (mode !== 'day') return;
    // Space never scrolls the page during a day; on a button it still presses it.
    if (isSpace(e)) { if (!pressable(e.target)) e.preventDefault(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!job || job.done || job.p.kind !== 'typed' || !$('#regShow')) return;
    // The register reads the real keyboard anywhere on the page, so no text
    // box pulls up an iPad's keyboard over the job.
    // Enter on a register key (it has focus after a click) rings up; it doesn't type that key again.
    if (e.key === 'Enter') { if (pressable(e.target) && !e.target.closest('.keypad')) return; e.preventDefault(); check(); return; }
    const k = /^\d$/.test(e.key) ? e.key : e.key === '.' || e.key === ',' ? '.' : e.key === 'Backspace' || e.key === 'Delete' ? '⌫' : null;
    if (k) { e.preventDefault(); typeKey(k); }
  });

  /* ---------- confetti ---------- */
  function confetti(el, n = 26){
    if (reduce || !el) return;
    const r = el.getBoundingClientRect(), cols = ['#D63F86', '#FFC531', '#8ED1DC', '#4FCB9F', '#FFB3C7'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span');
      c.className = 'conf';
      if (i % 4 === 0) { c.textContent = '🧁'; c.style.background = 'none'; } else c.style.background = cols[i % cols.length];
      c.style.left = `${r.left + r.width / 2}px`; c.style.top = `${r.top + r.height / 2}px`;
      c.style.setProperty('--dx', `${(Math.random() - 0.5) * 320}px`);
      c.style.setProperty('--dy', `${-Math.random() * 220 - 30}px`);
      c.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
      document.body.append(c);
      setTimeout(() => c.remove(), 1100);
    }
  }

  showStart();
}

export default { start };
