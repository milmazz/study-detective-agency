/*
  Biscuit's Bake Sale Stand: what she has earned and owns, kept between visits.
  Pure functions over a plain save object; the engine reads and writes it to
  localStorage under one key. Every function returns a new save and leaves the
  old one alone. Money is in whole cents.

  save = {
    v: 1,
    tips,            // cents in the tip jar, never below 0
    owned: [id],     // shop items bought (the chef hat is free and not listed)
    worn: { slot: id },
    days,            // sale days finished
    missed: [job],   // job types missed, oldest first (see planDay)
    owed: [job],     // job types the last day never got to (see planDay and comeback)
    receipts: [],    // the last few days, newest first
    today,           // the day in progress, or null
    muted,           // the Sound button
  }
*/
import TUNING from './bake-sale-stand-tuning.js';
import { JOB_IDS } from './bake-sale-stand-problems.js';

export const SLOTS = {
  outfit: ['hat', 'neckwear', 'glasses', 'apron'],
  stall: ['awning', 'bunting', 'lights', 'tablecloth', 'sign'],
};

const item = (id, shelf, slot, name) => ({ id, shelf, slot, name, price: TUNING.prices[id] || 0 });

export const CATALOG = [
  item('chef-hat', 'outfit', 'hat', 'Chef’s hat'),
  item('beret', 'outfit', 'hat', 'Strawberry beret'),
  item('bowtie', 'outfit', 'neckwear', 'Polka-dot bow tie'),
  item('stars', 'outfit', 'glasses', 'Star sunglasses'),
  item('rainbow-apron', 'outfit', 'apron', 'Rainbow apron'),
  item('hearts', 'stall', 'bunting', 'Heart bunting'),
  item('twinkle', 'stall', 'lights', 'Twinkle lights'),
  item('mint-awning', 'stall', 'awning', 'Mint striped awning'),
  item('glitter-sign', 'stall', 'sign', 'Glitter sign'),
];

const byId = (id) => CATALOG.find((c) => c.id === id);
const HOWS = ['first', 'second', 'shown'];

export const newSave = () => ({
  v: 1, tips: 0, owned: [], worn: { hat: 'chef-hat' }, days: 0, missed: [], owed: [], receipts: [], today: null, muted: false,
});

export const tipFor = (how) => (HOWS.includes(how) ? TUNING.tips[how] : 0);

/** Buy one item: the tips pay for it and a register tape shows the sum. `{ need }` says how much is missing (or that it can't be bought). */
export function buy(save, id){
  const it = byId(id);
  if (!it || !it.price || save.owned.includes(id)) return { need: it ? 0 : -1, reason: it ? 'owned' : 'unknown' };
  if (save.tips < it.price) return { need: it.price - save.tips, reason: 'short' };
  const after = save.tips - it.price;
  return { save: { ...save, tips: after, owned: [...save.owned, id] }, tape: { before: save.tips, price: it.price, after } };
}

/** Put on (or hang up) an item she has. One per slot. */
export function wear(save, id){
  const it = byId(id);
  if (!it || (it.price && !save.owned.includes(id))) return save;
  return { ...save, worn: { ...save.worn, [it.slot]: id } };
}

export function takeOff(save, slot){
  const worn = { ...save.worn };
  delete worn[slot];
  return { ...save, worn };
}

/** The day is done: the thank-you bonus, the receipt on top, the day in progress cleared. Jobs no customer brought today are owed tomorrow. */
export function finishDay(save, receipt){
  const bonus = TUNING.dayBonus;
  return {
    ...save,
    tips: save.tips + bonus,
    days: save.days + 1,
    owed: JOB_IDS.filter((j) => !receipt.rows.some((r) => r.job === j)),
    receipts: [{ ...receipt, bonus }, ...save.receipts].slice(0, TUNING.receiptsKept),
    today: null,
  };
}

/* ---------- reading a save safely ---------- */

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const cents = (x) => (Number.isInteger(x) && x >= 0 ? x : 0);

function readToday(t){
  if (!isObj(t) || !Array.isArray(t.plan) || t.plan.length !== TUNING.customersPerDay || !Array.isArray(t.log)) return null;
  if (!t.plan.every((s) => isObj(s) && JOB_IDS.includes(s.job))) return null;
  if (t.log.length > t.plan.length || !t.log.every((l) => isObj(l) && JOB_IDS.includes(l.job) && HOWS.includes(l.how))) return null;
  return { ...t, tips: cents(t.tips), sold: cents(t.sold) };
}

/* A kept receipt, newest first: only rows the page can draw, and a day number it can print. */
const readRow = (r) => (isObj(r) && JOB_IDS.includes(r.job) && HOWS.includes(r.how) ? { ...r, who: typeof r.who === 'string' ? r.who : 'A customer' } : null);
const readReceipt = (x, day) => ({ ...x, day: Number.isInteger(x.day) && x.day >= 1 ? x.day : Math.max(1, day), rows: x.rows.map(readRow).filter(Boolean), tips: cents(x.tips), bonus: cents(x.bonus) });

/** Never throws: anything it can't read falls back to a fresh start for that part. */
export function loadSave(raw){
  let s;
  try { s = JSON.parse(raw); } catch { s = null; }
  if (!isObj(s)) return newSave();
  const owned = Array.isArray(s.owned) ? [...new Set(s.owned.filter((id) => byId(id)?.price))] : [];
  const worn = {};
  if (isObj(s.worn)) {
    for (const [slot, id] of Object.entries(s.worn)) {
      const it = byId(id);
      if (it && it.slot === slot && (!it.price || owned.includes(id))) worn[slot] = id;
    }
  } else worn.hat = 'chef-hat';
  return {
    v: 1,
    tips: cents(s.tips),
    owned,
    worn,
    days: cents(s.days),
    missed: Array.isArray(s.missed) ? [...new Set(s.missed.filter((j) => JOB_IDS.includes(j)))] : [],
    owed: Array.isArray(s.owed) ? [...new Set(s.owed.filter((j) => JOB_IDS.includes(j)))] : [],
    receipts: Array.isArray(s.receipts) ? s.receipts.filter((x) => isObj(x) && Array.isArray(x.rows)).slice(0, TUNING.receiptsKept).map((x, k) => readReceipt(x, cents(s.days) - k)) : [],
    today: readToday(s.today),
    muted: s.muted === true,
  };
}
